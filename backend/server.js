const express = require('express');
const http = require('http');
const path = require('path');
const { connectDB, isDbReady } = require('./config/db');
const bodyParser = require('body-parser');
const cors = require('cors');
const session = require('express-session');
const { Server } = require('socket.io');
const setupCronJobs = require('./cron');
const Message = require('./models/Message');
const ensureDefaultUsers = require('./seed');
const memoryStore = require('./memoryStore');

const app = express();
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({
    secret: 'imhome-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 } // 1 day
}));

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static folder
app.use(express.static(path.join(__dirname, 'public')));

// Routes
const adminRoutes = require('./routes/admin');
const apiRoutes = require('./routes/api');

app.use('/admin', adminRoutes);
app.use('/api', apiRoutes);

app.get('/', (req, res) => {
    res.redirect('/admin');
});

// Socket.io logic
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);
    
    // Join chat event
    socket.on('join', (userId) => {
        socket.userId = userId;
        console.log(`User ${userId} joined the chat`);
    });

    // Handle incoming messages
    socket.on('sendMessage', async (data) => {
        try {
            const { senderId, roomId, content, type } = data;

            if (isDbReady()) {
                const newMessage = new Message({
                    sender: senderId,
                    roomId: roomId,
                    content: content,
                    type: type || 'text'
                });
                await newMessage.save();

                const populatedMessage = await Message.findById(newMessage._id).populate('sender', 'username avatar');
                io.emit('receiveMessage', populatedMessage);
                return;
            }

            const msg = memoryStore.addMessage({ senderId, roomId, content, type: type || 'text' });
            io.emit('receiveMessage', msg);
        } catch (err) {
            console.error('Error saving message:', err);
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// Setup scheduled tasks
const PORT = process.env.PORT || 3005;

const start = async () => {
    const connected = await connectDB();
    if (connected) {
        await ensureDefaultUsers();
        setupCronJobs();
    } else {
        // Init memory store defaults
        ensureDefaultUsers();
    }

    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

start();
