const router = require('express').Router();
const { Op } = require('sequelize');
const { User, Task, Attendance, CarryNote, PointEntry } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');
const { HttpError, isDateStr, toDateStr } = require('../utils');

router.use(authenticate, requireRole('manager'));

const dayRange = (date) => {
  const start = new Date(`${date}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [start, end];
};

// Daily review for one staff member
router.get('/review/:staffId/:date', async (req, res) => {
  const { staffId, date } = req.params;
  if (!isDateStr(date)) throw new HttpError(400, 'Date must be YYYY-MM-DD');
  const staff = await User.findOne({ where: { id: staffId, role: 'staff' } });
  if (!staff) throw new HttpError(404, 'Staff member not found');

  const [start, end] = dayRange(date);
  const attendance = await Attendance.findOne({ where: { userId: staff.id, date } });
  const carryNotes = await CarryNote.findAll({ where: { userId: staff.id, date }, order: [['id', 'ASC']] });
  const points = await PointEntry.findAll({ where: { staffId: staff.id, date }, order: [['id', 'ASC']] });

  const noteTaskIds = carryNotes.map((n) => n.taskId);
  const isToday = date === toDateStr();
  const tasks = await Task.findAll({
    where: {
      assignedTo: staff.id,
      [Op.or]: [
        { dueDate: date },
        { completedAt: { [Op.gte]: start, [Op.lt]: end } },
        ...(noteTaskIds.length ? [{ id: { [Op.in]: noteTaskIds } }] : []),
        ...(isToday ? [{ status: { [Op.ne]: 'done' } }] : []),
      ],
    },
    order: [['id', 'ASC']],
  });

  res.json({
    attendance,
    tasks,
    carryNotes,
    points,
    pointsTotal: points.reduce((sum, p) => sum + p.points, 0),
  });
});

router.post('/points', async (req, res) => {
  const { staffId, date, points, reason } = req.body || {};
  if (!isDateStr(date)) throw new HttpError(400, 'Date must be YYYY-MM-DD');
  const n = Number(points);
  if (!Number.isInteger(n) || n === 0) throw new HttpError(400, 'Points must be a non-zero whole number');
  if (!reason || String(reason).trim().length < 3) throw new HttpError(400, 'A reason (min 3 characters) is required');
  const staff = await User.findOne({ where: { id: staffId, role: 'staff' } });
  if (!staff) throw new HttpError(404, 'Staff member not found');
  const att = await Attendance.findOne({ where: { userId: staff.id, date } });
  if (!att?.checkOutAt) throw new HttpError(400, 'Points can be added only after the staff member has checked out');

  const entry = await PointEntry.create({
    staffId: staff.id,
    givenById: req.user.id,
    date,
    points: n,
    reason: String(reason).trim().slice(0, 300),
  });
  res.status(201).json(entry);
});

module.exports = router;
