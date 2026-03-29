const express = require('express');
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authMiddleware, checkRole('admin'));

router.post('/', userController.createUser);
router.get('/', userController.listUsers);
router.patch('/:id/role', userController.updateRole);
router.patch('/:id/manager', userController.updateManager);

module.exports = router;
