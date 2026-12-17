const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const User = sequelize.define('User', {
  name: { type: DataTypes.STRING, allowNull: false },
  username: { type: DataTypes.STRING, allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('manager', 'staff'), allowNull: false, defaultValue: 'staff' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
});

User.prototype.toJSON = function () {
  const { id, name, username, role, isActive } = this.get();
  return { id, name, username, role, isActive };
};

const Task = sequelize.define('Task', {
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  priority: { type: DataTypes.ENUM('low', 'medium', 'high'), allowNull: false, defaultValue: 'medium' },
  dueDate: { type: DataTypes.DATEONLY, allowNull: true },
  status: { type: DataTypes.ENUM('todo', 'in_progress', 'done'), allowNull: false, defaultValue: 'todo' },
  progress: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  completedAt: { type: DataTypes.DATE, allowNull: true },
  reviewStatus: { type: DataTypes.ENUM('none', 'pending', 'approved', 'rework'), allowNull: false, defaultValue: 'none' },
  carriedOver: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  carryNote: { type: DataTypes.STRING(300), allowNull: true },
});

const Attendance = sequelize.define(
  'Attendance',
  {
    date: { type: DataTypes.DATEONLY, allowNull: false },
    checkInAt: { type: DataTypes.DATE, allowNull: false },
    checkInPhoto: { type: DataTypes.STRING, allowNull: false },
    checkOutAt: { type: DataTypes.DATE, allowNull: true },
    checkOutPhoto: { type: DataTypes.STRING, allowNull: true },
  },
  { indexes: [{ unique: true, fields: ['UserId', 'date'] }] }
);

const CarryNote = sequelize.define('CarryNote', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  note: { type: DataTypes.STRING(300), allowNull: false },
});

const PointEntry = sequelize.define('PointEntry', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  points: { type: DataTypes.INTEGER, allowNull: false },
  reason: { type: DataTypes.STRING(300), allowNull: false },
});

// Task -> assignee
User.hasMany(Task, { foreignKey: 'assignedTo' });
Task.belongsTo(User, { as: 'assignee', foreignKey: 'assignedTo' });

// Attendance -> user (FK column "userId")
User.hasMany(Attendance, { foreignKey: 'userId' });
Attendance.belongsTo(User, { as: 'user', foreignKey: 'userId' });

Task.hasMany(CarryNote, { foreignKey: 'taskId' });
CarryNote.belongsTo(Task, { foreignKey: 'taskId' });
User.hasMany(CarryNote, { foreignKey: 'userId' });

User.hasMany(PointEntry, { foreignKey: 'staffId' });
PointEntry.belongsTo(User, { as: 'staff', foreignKey: 'staffId' });
PointEntry.belongsTo(User, { as: 'givenBy', foreignKey: 'givenById' });

module.exports = { sequelize, User, Task, Attendance, CarryNote, PointEntry };
