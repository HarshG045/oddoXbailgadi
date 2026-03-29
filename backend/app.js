require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const approvalRoutes = require('./routes/approvalRoutes');
const ruleRoutes = require('./routes/ruleRoutes');
const currencyRoutes = require('./routes/currencyRoutes');
const ocrRoutes = require('./routes/ocrRoutes');
const currencyController = require('./controllers/currencyController');
const authMiddleware = require('./middleware/authMiddleware');
const { checkRole } = require('./middleware/roleMiddleware');

const app = express();

const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(
  cors({
    origin,
    credentials: true,
  })
);
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/currency', currencyRoutes);
app.use('/api/ocr', ocrRoutes);

app.get(
  '/api/analytics',
  authMiddleware,
  checkRole('admin'),
  currencyController.getAnalytics
);

function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image must be 8MB or smaller' });
  }
  const status = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';
  res.status(status).json({ message });
}

app.use(errorHandler);

module.exports = app;
