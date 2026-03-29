const express = require('express');
const ruleController = require('../controllers/ruleController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', authMiddleware, ruleController.getRules);
router.post('/', authMiddleware, checkRole('admin'), ruleController.createRule);
router.put('/:id', authMiddleware, checkRole('admin'), ruleController.updateRule);
router.delete('/:id', authMiddleware, checkRole('admin'), ruleController.deleteRule);
router.post('/simulate', authMiddleware, checkRole('admin'), ruleController.simulateRule);

module.exports = router;
