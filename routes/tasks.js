const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const { isAuthenticated } = require('../middleware/auth');

// All task routes require an authenticated student session
router.use(isAuthenticated);

router.get('/', taskController.listTasks);
router.get('/new', taskController.showNewForm);
router.post('/', taskController.createTask);

router.get('/:id', taskController.showTask);
router.get('/:id/edit', taskController.showEditForm);
router.put('/:id', taskController.updateTask);
router.patch('/:id/status', taskController.updateStatus);
router.patch('/:id/progress', taskController.updateProgress);
router.delete('/:id', taskController.deleteTask);

module.exports = router;
