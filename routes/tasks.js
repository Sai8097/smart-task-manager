const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');

// All task routes require authentication
router.use(protect);

// @desc    Get all tasks for logged in user
// @route   GET /api/tasks
// @access  Private
router.get('/', async (req, res) => {
    try {
        const tasks = await Task.find({ user: req.user.id }).sort('-createdAt');
        res.status(200).json(tasks);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching tasks', error: err.message });
    }
});

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
router.post('/', async (req, res) => {
    try {
        const { title, description, priority, dueDate } = req.body;
        
        if (!title) {
            return res.status(400).json({ message: 'Title is required' });
        }

        const task = await Task.create({
            title,
            description,
            priority,
            dueDate,
            user: req.user.id
        });

        res.status(201).json(task);
    } catch (err) {
        res.status(400).json({ message: 'Error creating task', error: err.message });
    }
});

// @desc    Update a task
// @route   PUT /api/tasks/:id
// @access  Private
router.put('/:id', async (req, res) => {
    try {
        let task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Make sure user owns task
        if (task.user.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized to update this task' });
        }

        task = await Task.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        res.status(200).json(task);
    } catch (err) {
        res.status(400).json({ message: 'Error updating task', error: err.message });
    }
});

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
router.delete('/:id', async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        // Make sure user owns task
        if (task.user.toString() !== req.user.id) {
            return res.status(401).json({ message: 'Not authorized to delete this task' });
        }

        await task.deleteOne();

        res.status(200).json({ id: req.params.id, message: 'Task removed' });
    } catch (err) {
        res.status(400).json({ message: 'Error deleting task', error: err.message });
    }
});

module.exports = router;
