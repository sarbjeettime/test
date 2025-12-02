const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');

const http = require('http');
const { Server } = require('socket.io');
const { sequelize, Message, User, Notification } = require('./database');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/lib/chart.js', express.static(path.join(__dirname, 'node_modules/chart.js/dist')));
app.use('/lib/fullcalendar-core', express.static(path.join(__dirname, 'node_modules/@fullcalendar/core')));
app.use('/lib/fullcalendar-daygrid', express.static(path.join(__dirname, 'node_modules/@fullcalendar/daygrid')));

// Routes Placeholder
app.use('/api/auth', require('./routes/auth'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/leaves', require('./routes/leaves'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/analytics', require('./routes/analytics'));

// Socket.io Logic
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('join', (userId) => {
        socket.userId = userId; // Store userId for later use
        socket.join(userId); // Join a room with their user ID for DMs
        console.log(`User ${userId} joined their room`);
    });

    socket.on('sendMessage', async (data) => {
        // data: { sender_id, receiver_id, content }
        try {
            const message = await Message.create({
                sender_id: data.sender_id,
                receiver_id: data.receiver_id || null, // null for group
                content: data.content
            });

            const fullMessage = await Message.findByPk(message.id, {
                include: { model: User, as: 'Sender', attributes: ['username', 'photoUrl'] }
            });

            if (data.receiver_id) {
                // DM
                io.to(data.receiver_id).emit('receiveMessage', fullMessage);
                io.to(data.sender_id).emit('receiveMessage', fullMessage); // Send back to sender too
            } else {
                // Group Chat (Broadcast to everyone)
                io.emit('receiveMessage', fullMessage);
            }

            // Handle Mentions
            const mentionRegex = /@(\w+)/g;
            const mentions = [...data.content.matchAll(mentionRegex)];

            for (const match of mentions) {
                const username = match[1];
                const mentionedUser = await User.findOne({ where: { username } });

                if (mentionedUser && mentionedUser.id !== data.sender_id) {
                    const notification = await Notification.create({
                        user_id: mentionedUser.id,
                        content: `You were mentioned by ${fullMessage.Sender.username} in ${data.receiver_id ? 'a DM' : 'General Chat'}`
                    });

                    // Emit notification to the mentioned user
                    io.to(mentionedUser.id).emit('notification', notification);
                }
            }

        } catch (err) {
            console.error('Error sending message:', err);
        }
    });

    // WebRTC Signaling
    socket.on('call-offer', async (data) => {
        try {
            // Get sender and receiver info
            const sender = await User.findByPk(socket.userId || data.from);
            const receiver = await User.findByPk(data.to);

            if (receiver) {
                // Create notification for the incoming call
                await Notification.create({
                    user_id: receiver.id,
                    content: `Incoming ${data.isVideo ? 'video' : 'voice'} call from ${sender ? sender.username : 'Unknown'}`
                });

                // Emit notification
                io.to(receiver.id).emit('notification', {
                    content: `Incoming ${data.isVideo ? 'video' : 'voice'} call from ${sender ? sender.username : 'Unknown'}`
                });
            }
        } catch (err) {
            console.error('Error creating call notification:', err);
        }

        io.to(data.to).emit('call-offer', {
            from: socket.userId || 'Unknown',
            offer: data.offer,
            isVideo: data.isVideo
        });
    });

    socket.on('call-answer', (data) => {
        io.to(data.to).emit('call-answer', {
            answer: data.answer
        });
    });

    socket.on('ice-candidate', (data) => {
        io.to(data.to).emit('ice-candidate', {
            candidate: data.candidate
        });
    });

    socket.on('call-reject', (data) => {
        io.to(data.to).emit('call-reject');
    });

    socket.on('call-end', (data) => {
        io.to(data.to).emit('call-end');
    });

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

// Seed Admin User Function
const seedAdminUser = async () => {
    try {
        const adminExists = await User.findOne({ where: { username: 'admin' } });

        if (!adminExists) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await User.create({
                username: 'admin',
                password: hashedPassword,
                role: 'admin'
            });
            console.log('✓ Admin user created successfully: admin / admin123');
        } else {
            console.log('✓ Admin user already exists');
        }
    } catch (err) {
        console.error('Error seeding admin user:', err.message);
    }
};

// Database Sync and Server Start
const syncDatabase = async () => {
    try {
        // Disable foreign keys for SQLite to avoid constraint errors during alter
        if (sequelize.getDialect() === 'sqlite') {
            await sequelize.query('PRAGMA foreign_keys = OFF');
        }

        await sequelize.sync({ alter: true });

        // Re-enable foreign keys
        if (sequelize.getDialect() === 'sqlite') {
            await sequelize.query('PRAGMA foreign_keys = ON');
        }

        console.log('Database synced');

        // Seed admin user
        await seedAdminUser();
        server.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Unable to connect to the database:', err);
    }
};

syncDatabase();
