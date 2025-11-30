const express = require('express');
const router = express.Router();
const { Notification } = require('../database');
const { authenticateToken } = require('../middleware/auth');

// Get unread notifications
router.get('/', authenticateToken, async (req, res) => {
    try {
        const notifications = await Notification.findAll({
            where: { user_id: req.user.id, is_read: false },
            order: [['timestamp', 'DESC']]
        });
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Mark as read
router.put('/:id/read', authenticateToken, async (req, res) => {
    try {
        const notification = await Notification.findByPk(req.params.id);
        if (notification && notification.user_id === req.user.id) {
            notification.is_read = true;
            await notification.save();
            res.json({ message: 'Marked as read' });
        } else {
            res.status(404).json({ message: 'Notification not found' });
        }
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
