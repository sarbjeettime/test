const express = require('express');
const router = express.Router();
const { Leave, User } = require('../database');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// Apply for leave
router.post('/', authenticateToken, async (req, res) => {
    const { start_date, end_date, reason } = req.body;
    try {
        const leave = await Leave.create({
            user_id: req.user.id,
            start_date,
            end_date,
            reason
        });
        res.status(201).json({ message: 'Leave applied', leave });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get my leaves
router.get('/', authenticateToken, async (req, res) => {
    try {
        const leaves = await Leave.findAll({ where: { user_id: req.user.id } });
        res.json(leaves);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get all leaves (Admin only)
router.get('/all', authenticateToken, isAdmin, async (req, res) => {
    try {
        const leaves = await Leave.findAll({ include: { model: User, attributes: ['username'] } });
        res.json(leaves);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Approve/Reject leave (Admin only)
router.put('/:id/status', authenticateToken, isAdmin, async (req, res) => {
    const { status } = req.body; // 'Approved' or 'Rejected'
    try {
        const leave = await Leave.findByPk(req.params.id);
        if (!leave) return res.status(404).json({ message: 'Leave not found' });

        leave.status = status;
        await leave.save();

        // If approved, deduct leave balance (simplified logic)
        if (status === 'Approved') {
            const user = await User.findByPk(leave.user_id);
            // Calculate days difference (simplified, assumes single day or valid range)
            // Ideally use moment or date-fns for day calculation
            user.leaves_left -= 1; // Decrement by 1 for now as a placeholder
            await user.save();
        }

        res.json({ message: `Leave ${status}`, leave });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
