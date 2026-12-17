const router = require('express').Router();
const { Op } = require('sequelize');
const { Task, User, Attendance } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');
const { HttpError, todayStr, isDateStr } = require('../utils');

router.use(authenticate);

const PRIORITIES = ['low', 'medium', 'high'];
const withAssignee = [{ model: User, as: 'assignee', attributes: ['id', 'name'] }];

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Tasks a staff member should see today: open tasks (not due in the future) + anything completed today
const todayWhere = (userId) => ({
  assignedTo: userId,
  dueDate: { [Op.or]: [null, { [Op.lte]: todayStr() }] },
  [Op.or]: [{ status: { [Op.ne]: 'done' } }, { completedAt: { [Op.gte]: startOfToday() } }],
});

// ---- Staff ----
router.get('/today', requireRole('staff'), async (req, res) => {
  res.json(await Task.findAll({
    where: todayWhere(req.user.id),
    order: [['dueDate', 'ASC'], ['id', 'ASC']],
  }));
});

router.patch('/:id/progress', requireRole('staff'), async (req, res) => {
  const task = await Task.findOne({ where: { id: req.params.id, assignedTo: req.user.id } });
  if (!task) throw new HttpError(404, 'Task not found');

  const att = await Attendance.findOne({ where: { userId: req.user.id, date: todayStr() } });
  if (!att || att.checkOutAt) throw new HttpError(403, 'You must be checked in (and not checked out) to update tasks');

  const progress = Number(req.body?.progress);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) throw new HttpError(400, 'Progress must be 0-100');

  task.progress = progress;
  if (progress === 100) {
    task.status = 'done';
    task.completedAt = new Date();
    task.reviewStatus = 'pending';
  } else {
    task.status = progress === 0 ? 'todo' : 'in_progress';
    task.completedAt = null;
    task.reviewStatus = 'none';
  }
  await task.save();
  res.json(task);
});

// ---- Manager ----
router.get('/', requireRole('manager'), async (req, res) => {
  const where = {};
  if (req.query.staffId) where.assignedTo = Number(req.query.staffId);
  if (req.query.reviewStatus) where.reviewStatus = req.query.reviewStatus;
  res.json(await Task.findAll({ where, include: withAssignee, order: [['createdAt', 'DESC']] }));
});

const assertStaff = async (id) => {
  const staff = await User.findOne({ where: { id, role: 'staff', isActive: true } });
  if (!staff) throw new HttpError(400, 'Assigned staff member not found or inactive');
};

router.post('/', requireRole('manager'), async (req, res) => {
  const { title, description, priority, dueDate, assignedTo } = req.body || {};
  if (!title?.trim()) throw new HttpError(400, 'Title is required');
  if (priority && !PRIORITIES.includes(priority)) throw new HttpError(400, 'Invalid priority');
  if (dueDate && !isDateStr(dueDate)) throw new HttpError(400, 'Due date must be YYYY-MM-DD');
  await assertStaff(assignedTo);
  const task = await Task.create({
    title: title.trim(),
    description: description || null,
    priority: priority || 'medium',
    dueDate: dueDate || null,
    assignedTo,
  });
  res.status(201).json(await Task.findByPk(task.id, { include: withAssignee }));
});

router.patch('/:id/reassign', requireRole('manager'), async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');
  await assertStaff(req.body?.assignedTo);
  task.assignedTo = req.body.assignedTo;
  await task.save();
  res.json(await Task.findByPk(task.id, { include: withAssignee }));
});

router.patch('/:id/review', requireRole('manager'), async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');
  if (task.status !== 'done' || task.reviewStatus !== 'pending') throw new HttpError(400, 'Task is not awaiting review');
  const { decision } = req.body || {};
  if (decision === 'approved') {
    task.reviewStatus = 'approved';
  } else if (decision === 'rework') {
    // Send back to staff: reopen the task
    task.reviewStatus = 'rework';
    task.status = 'in_progress';
    task.progress = 75;
    task.completedAt = null;
  } else {
    throw new HttpError(400, 'Decision must be approved or rework');
  }
  await task.save();
  res.json(task);
});

router.patch('/:id', requireRole('manager'), async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');
  const { title, description, priority, dueDate } = req.body || {};
  if (title !== undefined) {
    if (!String(title).trim()) throw new HttpError(400, 'Title is required');
    task.title = String(title).trim();
  }
  if (description !== undefined) task.description = description || null;
  if (priority !== undefined) {
    if (!PRIORITIES.includes(priority)) throw new HttpError(400, 'Invalid priority');
    task.priority = priority;
  }
  if (dueDate !== undefined) {
    if (dueDate && !isDateStr(dueDate)) throw new HttpError(400, 'Due date must be YYYY-MM-DD');
    task.dueDate = dueDate || null;
  }
  await task.save();
  res.json(await Task.findByPk(task.id, { include: withAssignee }));
});

module.exports = router;
module.exports.todayWhere = todayWhere;
