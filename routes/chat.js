const express = require('express');
const router = express.Router();
const { Message, User } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const { Op } = require('sequelize');

// Get Group Messages
router.get('/group', authenticateToken, async (req, res) => {
    try {
        const messages = await Message.findAll({
            where: { receiver_id: null },
            include: { model: User, as: 'Sender', attributes: ['username', 'photoUrl'] },
            order: [['timestamp', 'ASC']]
        });
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get DM Messages
router.get('/dm/:userId', authenticateToken, async (req, res) => {
    const otherUserId = req.params.userId;
    const myUserId = req.user.id;

    try {
        const messages = await Message.findAll({
            where: {
                [Op.or]: [
                    { sender_id: myUserId, receiver_id: otherUserId },
                    { sender_id: otherUserId, receiver_id: myUserId }
                ]
            },
            include: { model: User, as: 'Sender', attributes: ['username', 'photoUrl'] },
            order: [['timestamp', 'ASC']]
        });
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
