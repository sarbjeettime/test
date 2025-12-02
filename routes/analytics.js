const express = require('express');
const router = express.Router();
const { User, Leave, Attendance, Activity } = require('../database'); // Assuming these models exist or will exist
const { Op } = require('sequelize');

// Mock data generator for now until models are fully populated
const generateMockData = () => {
    return {
        attendance: {
            present: Math.floor(Math.random() * 20) + 30,
            absent: Math.floor(Math.random() * 5),
            onLeave: Math.floor(Math.random() * 3),
            late: Math.floor(Math.random() * 5),
            total: 50
        },
        leaves: {
            months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            counts: Array(6).fill(0).map(() => Math.floor(Math.random() * 10)),
            pending: Math.floor(Math.random() * 5)
        },
        activity: [
            { type: 'login', user: 'Alice Smith', action: 'logged in', timestamp: new Date() },
            { type: 'task', user: 'Bob Jones', action: 'completed "Update Documentation"', timestamp: new Date(Date.now() - 1000 * 60 * 15) },
            { type: 'leave', user: 'Charlie Brown', action: 'requested leave for tomorrow', timestamp: new Date(Date.now() - 1000 * 60 * 60) },
            { type: 'login', user: 'David Wilson', action: 'logged in', timestamp: new Date(Date.now() - 1000 * 60 * 120) }
        ]
    };
};

router.get('/attendance', async (req, res) => {
    try {
        // TODO: Replace with actual DB queries once models are ready
        // const today = new Date();
        // const startOfDay = new Date(today.setHours(0,0,0,0));
        // const attendance = await Attendance.findAll({ where: { date: { [Op.gte]: startOfDay } } });

        const data = generateMockData().attendance;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/leaves', async (req, res) => {
    try {
        const data = generateMockData().leaves;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/activity', async (req, res) => {
    try {
        const data = generateMockData().activity;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
