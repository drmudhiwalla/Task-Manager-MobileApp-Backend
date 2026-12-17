const express = require('express');
const cors = require('cors');
const { uploadDir } = require('./middleware/upload');

const app = express();
app.use(cors());
app.use(express.json());

// Check-in / check-out photos (random filenames; app loads them without auth headers)
app.use('/uploads', express.static(uploadDir));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api', require('./routes/review')); // /review/:staffId/:date, /points

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
});

module.exports = app;
