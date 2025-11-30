const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { User } = require('../database');
const { authenticateToken } = require('../middleware/auth');

// Configure Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Upload Profile Photo
router.post('/photo', authenticateToken, upload.single('photo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const photoUrl = `/uploads/${req.file.filename}`;
        const user = await User.findByPk(req.user.id);
        user.photoUrl = photoUrl;
        await user.save();

        res.json({ message: 'Photo uploaded', photoUrl });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
