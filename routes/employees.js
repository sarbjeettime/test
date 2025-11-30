const express = require('express');
const router = express.Router();
const { User } = require('../database');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// Get all employees (Authenticated users)
router.get('/', authenticateToken, async (req, res) => {
    try {
        // Return all users (including admin) so employees can contact admin
        const employees = await User.findAll({ attributes: { exclude: ['password'] } });
        res.json(employees);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get current user profile
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Update status and profile
router.put('/status', authenticateToken, async (req, res) => {
    const { status, location, email, phone, designation, department } = req.body;
    try {
        const user = await User.findByPk(req.user.id);
        if (status) user.status = status;
        if (location) user.location = location;
        if (email) user.email = email;
        if (phone) user.phone = phone;
        if (designation) user.designation = designation;
        if (department) user.department = department;

        await user.save();
        res.json({ message: 'Profile updated', user });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
