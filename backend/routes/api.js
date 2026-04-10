const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Room = require('../models/Room');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Message = require('../models/Message');
const { isDbReady } = require('../config/db');
const memoryStore = require('../memoryStore');

// Client Login API
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        if (isDbReady()) {
            const user = await User.findOne({ username, password });
            if (!user) {
                return res.status(401).json({ success: false, msg: 'Invalid credentials' });
            }
            return res.json({ success: true, user });
        }

        const user = memoryStore.findUserByUsername(username);
        if (!user || user.password !== password) {
            return res.status(401).json({ success: false, msg: 'Invalid credentials' });
        }
        return res.json({ success: true, user });
    } catch (err) {
        res.status(500).json({ success: false, msg: 'Server error' });
    }
});

// Configure multer for image upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = path.join(__dirname, '../public/uploads');
        if (!fs.existsSync(dir)){
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 2 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const isImage = file.mimetype && file.mimetype.startsWith('image/');
        if (!isImage) return cb(null, false);

        const ext = (path.extname(file.originalname) || '').toLowerCase();
        const allowed = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);
        if (!allowed.has(ext)) return cb(null, false);

        cb(null, true);
    }
});

router.post('/upload', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, msg: 'Only image files are allowed (<=2MB)' });
    }
    const imageUrl = '/uploads/' + req.file.filename;
    res.json({ success: true, url: imageUrl });
});

// Get chat history
router.get('/messages', async (req, res) => {
    try {
        const roomId = req.query.roomId;
        if (!roomId) {
            return res.json({ success: false, msg: 'roomId is required' });
        }
        
        if (isDbReady()) {
            const messages = await Message.find({ roomId }).populate('sender', 'username avatar').sort({ createdAt: 1 }).limit(100);
            return res.json({ success: true, messages });
        }

        const messages = memoryStore.getMessages(roomId, 100);
        return res.json({ success: true, messages });
    } catch (err) {
        res.status(500).json({ success: false, msg: 'Server error' });
    }
});

// Get user rooms
router.get('/rooms', async (req, res) => {
    try {
        const userId = req.query.userId;
        if (!userId) {
            return res.json({ success: false, msg: 'userId is required' });
        }

        if (isDbReady()) {
            const rooms = await Room.find({
                $or: [
                    { isPrivate: false },
                    { isPrivate: true, allowedUsers: userId }
                ]
            }).sort({ createdAt: 1 });
            return res.json({ success: true, rooms });
        }

        const allRooms = memoryStore.getRooms();
        const rooms = allRooms.filter(r => !r.isPrivate || r.allowedUsers.includes(userId));
        return res.json({ success: true, rooms });
    } catch (err) {
        res.status(500).json({ success: false, msg: 'Server error' });
    }
});

module.exports = router;
