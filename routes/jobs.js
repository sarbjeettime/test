const express = require('express');
const router = express.Router();
const { Job } = require('../database');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// Get all jobs (Public)
router.get('/', async (req, res) => {
    try {
        const jobs = await Job.findAll({ order: [['posted_date', 'DESC']] });
        res.json(jobs);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create a job (Admin only)
router.post('/', authenticateToken, isAdmin, async (req, res) => {
    const { title, description, requirements } = req.body;
    try {
        const job = await Job.create({ title, description, requirements });
        res.status(201).json({ message: 'Job posted', job });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Delete a job (Admin only)
router.delete('/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        const job = await Job.findByPk(req.params.id);
        if (!job) return res.status(404).json({ message: 'Job not found' });

        await job.destroy();
        res.json({ message: 'Job deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
