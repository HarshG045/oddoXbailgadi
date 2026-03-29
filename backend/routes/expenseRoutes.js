const express = require('express');
const expenseController = require('../controllers/expenseController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkRole } = require('../middleware/roleMiddleware');
const { conditionalReceiptUpload } = require('../middleware/expenseUpload');

const router = express.Router();

router.get('/', authMiddleware, expenseController.getMyExpenses);
router.get(
  '/:id/receipt',
  authMiddleware,
  expenseController.getReceipt
);
router.get('/:id', authMiddleware, expenseController.getExpenseById);

router.post(
  '/',
  authMiddleware,
  checkRole('employee', 'admin'),
  conditionalReceiptUpload,
  expenseController.submitExpense
);

module.exports = router;
