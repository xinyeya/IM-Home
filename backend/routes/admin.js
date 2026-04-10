const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Room = require('../models/Room');
const { isDbReady } = require('../config/db');
const memoryStore = require('../memoryStore');

// Middleware to check admin authentication
const checkAdmin = (req, res, next) => {
    if (req.session && req.session.adminId) {
        next();
    } else {
        if (req.xhr || req.path.startsWith('/api/')) {
            res.status(401).json({ code: 401, msg: 'Unauthorized' });
        } else {
            res.redirect('/admin/login');
        }
    }
};

// Admin Login Page
router.get('/login', (req, res) => {
    if (req.session && req.session.adminId) {
        return res.redirect('/admin');
    }
    res.render('login', { title: 'IM Backend Login' });
});

// Admin Login API
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        let admin = null;

        if (isDbReady()) {
            admin = await User.findOne({ username, password, role: 'admin' });
        } else {
            admin = memoryStore.getUsers().find(u => u.username === username && u.password === password && u.role === 'admin');
        }

        if (!admin) {
            return res.json({ code: 1, msg: 'Invalid credentials or not an admin' });
        }
        
        req.session.adminId = admin._id || admin.id;
        res.json({ code: 0, msg: 'Login successful' });
    } catch (err) {
        res.json({ code: 500, msg: 'Server error' });
    }
});

// Admin Logout
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/admin/login');
});

// Admin Dashboard
router.get('/', checkAdmin, (req, res) => {
    res.render('index', { title: 'IM Backend Dashboard' });
});

// User Management Page
router.get('/users', checkAdmin, async (req, res) => {
    res.render('users', { title: 'User Management' });
});

// Room Management Page
router.get('/rooms', checkAdmin, async (req, res) => {
    res.render('rooms', { title: 'Room Management' });
});

// API to get all users for select options
router.get('/api/users/all', checkAdmin, async (req, res) => {
    try {
        if (isDbReady()) {
            const users = await User.find({ role: 'user' }).select('username _id');
            return res.json({ code: 0, data: users });
        }
        const allUsers = memoryStore.getUsers().filter(u => u.role === 'user').map(u => ({ _id: u._id, username: u.username }));
        res.json({ code: 0, data: allUsers });
    } catch (err) {
        res.json({ code: 500, msg: 'Server error' });
    }
});

// API for Layui Table to get rooms
router.get('/api/rooms', checkAdmin, async (req, res) => {
    try {
        if (isDbReady()) {
            const rooms = await Room.find().populate('allowedUsers', 'username').sort({ createdAt: -1 });
            return res.json({
                code: 0,
                msg: '',
                count: rooms.length,
                data: rooms
            });
        }

        const rooms = memoryStore.getRooms();
        const users = memoryStore.getUsers();
        
        const mappedRooms = rooms.map(r => ({
            ...r,
            allowedUsers: r.allowedUsers.map(uid => {
                const u = users.find(user => user._id === uid);
                return u ? { _id: u._id, username: u.username } : null;
            }).filter(Boolean)
        }));

        return res.json({
            code: 0,
            msg: '',
            count: mappedRooms.length,
            data: mappedRooms
        });
    } catch (err) {
        res.json({ code: 500, msg: 'Server Error' });
    }
});

// API to add a room
router.post('/api/rooms', checkAdmin, async (req, res) => {
    try {
        const { name, isPrivate, allowedUsers } = req.body;
        const privateFlag = isPrivate === 'on' || isPrivate === 'true' || isPrivate === true;
        let usersArr = [];
        
        if (allowedUsers) {
            usersArr = Array.isArray(allowedUsers) ? allowedUsers : allowedUsers.split(',').filter(Boolean);
        }

        if (isDbReady()) {
            const existing = await Room.findOne({ name });
            if (existing) {
                return res.json({ code: 1, msg: 'Room already exists' });
            }
            const room = new Room({
                name,
                isPrivate: privateFlag,
                allowedUsers: usersArr
            });
            await room.save();
            return res.json({ code: 0, msg: 'Room added successfully' });
        }

        const result = memoryStore.addRoom({ name, isPrivate: privateFlag, allowedUsers: usersArr });
        if (!result.ok) return res.json({ code: 1, msg: result.reason });
        return res.json({ code: 0, msg: 'Room added successfully' });
    } catch (err) {
        res.json({ code: 500, msg: 'Server Error' });
    }
});

// API to delete a room
router.delete('/api/rooms/:id', checkAdmin, async (req, res) => {
    try {
        if (isDbReady()) {
            await Room.findByIdAndDelete(req.params.id);
            return res.json({ code: 0, msg: 'Room deleted' });
        }
        memoryStore.deleteRoom(req.params.id);
        return res.json({ code: 0, msg: 'Room deleted' });
    } catch (err) {
        res.json({ code: 500, msg: 'Server Error' });
    }
});

// API for Layui Table to get users
router.get('/api/users', checkAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        if (isDbReady()) {
            const users = await User.find()
                .skip((page - 1) * limit)
                .limit(parseInt(limit))
                .sort({ createdAt: -1 });
            const count = await User.countDocuments();
        
            return res.json({
                code: 0,
                msg: '',
                count: count,
                data: users
            });
        }

        const result = memoryStore.listUsers({ page: Number(page), limit: Number(limit) });
        return res.json({
            code: 0,
            msg: '',
            count: result.count,
            data: result.data
        });
    } catch (err) {
        res.json({ code: 500, msg: 'Server Error' });
    }
});

// API to add a user
router.post('/api/users', checkAdmin, async (req, res) => {
    try {
        const { username, password } = req.body;
        if (isDbReady()) {
            let user = await User.findOne({ username });
            if (user) {
                return res.json({ code: 1, msg: 'User already exists' });
            }

            const randomSeed = Math.random().toString(36).substring(7);
            const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}`;

            user = new User({
                username,
                password,
                avatar
            });
            await user.save();
            return res.json({ code: 0, msg: 'User added successfully' });
        }

        const result = memoryStore.addUser({ username, password });
        if (!result.ok) return res.json({ code: 1, msg: result.reason });
        return res.json({ code: 0, msg: 'User added successfully' });
    } catch (err) {
        console.error(err);
        res.json({ code: 500, msg: 'Server Error' });
    }
});

// API to delete a user
router.delete('/api/users/:id', checkAdmin, async (req, res) => {
    try {
        if (isDbReady()) {
            await User.findByIdAndDelete(req.params.id);
            return res.json({ code: 0, msg: 'User deleted' });
        }

        memoryStore.deleteUser(req.params.id);
        return res.json({ code: 0, msg: 'User deleted' });
    } catch (err) {
        res.json({ code: 500, msg: 'Server Error' });
    }
});

module.exports = router;
