const express = require('express');
const approvalController = require('../controllers/approvalController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authMiddleware, checkRole('manager', 'admin'));

router.get('/pending', approvalController.getPending);
router.post('/:id/action', approvalController.takeAction);
router.get('/:id', approvalController.getDetail);

module.exports = router;
