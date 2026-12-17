const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { Attendance, Task, CarryNote, sequelize } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');
const { upload, relPath, uploadDir } = require('../middleware/upload');
const { todayWhere } = require('./tasks');
const { HttpError, todayStr } = require('../utils');

router.use(authenticate, requireRole('staff'));

const getOpenTasks = async (userId) =>
  (await Task.findAll({ where: todayWhere(userId), order: [['id', 'ASC']] })).filter((t) => t.status !== 'done');

// Remove an uploaded file when the request is rejected afterwards
const discard = (file) => {
  if (file) fs.unlink(path.join(uploadDir, file.filename), () => {});
};

router.get('/today', async (req, res) => {
  const att = await Attendance.findOne({ where: { userId: req.user.id, date: todayStr() } });
  res.json(att || null);
});

router.get('/open-tasks', async (req, res) => {
  res.json(await getOpenTasks(req.user.id));
});

router.post('/check-in', upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) throw new HttpError(400, 'A check-in photo is required');
    const date = todayStr();
    if (await Attendance.findOne({ where: { userId: req.user.id, date } })) {
      throw new HttpError(409, 'You have already checked in today');
    }
    const att = await Attendance.create({
      userId: req.user.id,
      date,
      checkInAt: new Date(),
      checkInPhoto: relPath(req.file),
    });
    res.status(201).json(att);
  } catch (e) {
    discard(req.file);
    throw e;
  }
});

router.post('/check-out', upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) throw new HttpError(400, 'A check-out photo is required');
    const att = await Attendance.findOne({ where: { userId: req.user.id, date: todayStr() } });
    if (!att) throw new HttpError(400, 'You have not checked in today');
    if (att.checkOutAt) throw new HttpError(409, 'You have already checked out today');

    let notes = [];
    try {
      notes = JSON.parse(req.body.notes || '[]');
    } catch {
      throw new HttpError(400, 'Invalid notes');
    }
    const noteMap = new Map(
      (Array.isArray(notes) ? notes : []).map((n) => [Number(n.taskId), String(n.note || '').trim().slice(0, 300)])
    );

    const open = await getOpenTasks(req.user.id);
    const missing = open.filter((t) => !noteMap.get(t.id));
    if (missing.length) {
      throw new HttpError(400, `Carry-forward note required for: ${missing.map((t) => t.title).join(', ')}`);
    }

    await sequelize.transaction(async (transaction) => {
      for (const t of open) {
        const note = noteMap.get(t.id);
        await CarryNote.create({ date: att.date, note, taskId: t.id, userId: req.user.id }, { transaction });
        await t.update({ carriedOver: true, carryNote: note }, { transaction });
      }
      await att.update({ checkOutAt: new Date(), checkOutPhoto: relPath(req.file) }, { transaction });
    });
    res.json(att);
  } catch (e) {
    discard(req.file);
    throw e;
  }
});

module.exports = router;
