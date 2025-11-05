const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Store active rooms and their participants
const rooms = new Map();
const userSockets = new Map();
const roomDatabase = new Map(); // Persistent room storage

// Utility functions
function getRoomParticipants(roomId) {
    return rooms.get(roomId) || [];
}

function addParticipantToRoom(roomId, participant) {
    if (!rooms.has(roomId)) {
        rooms.set(roomId, []);
    }
    rooms.get(roomId).push(participant);
}

function removeParticipantFromRoom(roomId, socketId) {
    if (rooms.has(roomId)) {
        const participants = rooms.get(roomId);
        const index = participants.findIndex(p => p.socketId === socketId);
        if (index !== -1) {
            participants.splice(index, 1);
            if (participants.length === 0) {
                rooms.delete(roomId);
            }
        }
    }
}

function generateRoomId() {
    return Math.random().toString(36).substr(2, 9);
}

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join room
    socket.on('join-room', (data) => {
        const { roomId, username, password } = data;
        
        // Check if room exists and validate password if required
        const roomData = roomDatabase.get(roomId);
        if (roomData && roomData.password && roomData.password !== password) {
            socket.emit('room-error', { message: 'Invalid password' });
            return;
        }
        
        const participant = {
            socketId: socket.id,
            username: username || `User ${socket.id.substr(0, 6)}`,
            joinedAt: new Date()
        };

        socket.join(roomId);
        addParticipantToRoom(roomId, participant);
        userSockets.set(socket.id, { roomId, username: participant.username });

        // Notify all participants in the room about the new user
        socket.to(roomId).emit('user-joined', participant);
        
        // Send current participants to the new user
        const participants = getRoomParticipants(roomId);
        socket.emit('room-participants', participants);
        
        // Emit room joined event with room data
        socket.emit('room-joined', {
            roomId: roomId,
            name: roomData?.name || `Room ${roomId}`,
            participants: participants,
            ...roomData
        });

        console.log(`${participant.username} joined room ${roomId}`);
    });

    // Leave room
    socket.on('leave-room', (data) => {
        const userInfo = userSockets.get(socket.id);
        if (userInfo) {
            removeParticipantFromRoom(userInfo.roomId, socket.id);
            socket.leave(userInfo.roomId);
            socket.emit('room-left');
            console.log(`${userInfo.username} left room ${userInfo.roomId}`);
        }
    });

    // Get rooms list
    socket.on('get-rooms', () => {
        const roomList = Array.from(roomDatabase.values()).map(room => ({
            ...room,
            participantCount: getRoomParticipants(room.roomId).length
        }));
        socket.emit('rooms-list', roomList);
    });

    // Get participants list
    socket.on('get-participants', () => {
        const userInfo = userSockets.get(socket.id);
        if (userInfo) {
            const participants = getRoomParticipants(userInfo.roomId);
            socket.emit('participants-list', participants);
        }
    });

    // Handle heartbeat/ping
    socket.on('ping', () => {
        socket.emit('pong');
    });

    // Handle WebRTC signaling
    socket.on('offer', (data) => {
        socket.to(data.target).emit('offer', {
            offer: data.offer,
            sender: socket.id
        });
    });

    socket.on('answer', (data) => {
        socket.to(data.target).emit('answer', {
            answer: data.answer,
            sender: socket.id
        });
    });

    socket.on('ice-candidate', (data) => {
        socket.to(data.target).emit('ice-candidate', {
            candidate: data.candidate,
            sender: socket.id
        });
    });

    // Handle chat messages
    socket.on('chat-message', (data) => {
        const userInfo = userSockets.get(socket.id);
        if (userInfo) {
            io.to(userInfo.roomId).emit('chat-message', {
                message: data.message,
                sender: userInfo.username,
                timestamp: new Date()
            });
        }
    });

    // Handle screen sharing
    socket.on('screen-share-start', () => {
        const userInfo = userSockets.get(socket.id);
        if (userInfo) {
            socket.to(userInfo.roomId).emit('screen-share-start', {
                sender: socket.id,
                senderName: userInfo.username
            });
        }
    });

    socket.on('screen-share-stop', () => {
        const userInfo = userSockets.get(socket.id);
        if (userInfo) {
            socket.to(userInfo.roomId).emit('screen-share-stop', {
                sender: socket.id
            });
        }
    });

    // Handle user status updates (mute, video toggle, etc.)
    socket.on('user-status-update', (data) => {
        const userInfo = userSockets.get(socket.id);
        if (userInfo) {
            socket.to(userInfo.roomId).emit('user-status-update', {
                sender: socket.id,
                status: data.status
            });
        }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        
        const userInfo = userSockets.get(socket.id);
        if (userInfo) {
            console.log(`Removing user ${userInfo.username} from room ${userInfo.roomId}`);
            
            removeParticipantFromRoom(userInfo.roomId, socket.id);
            
            // Notify other participants about the user leaving
            socket.to(userInfo.roomId).emit('user-left', {
                socketId: socket.id,
                username: userInfo.username
            });
            
            // Send updated participants list to remaining users
            const remainingParticipants = getRoomParticipants(userInfo.roomId);
            socket.to(userInfo.roomId).emit('participants-list', remainingParticipants);
        }
        
        userSockets.delete(socket.id);
    });
});

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/hands-test', (req, res) => {
    res.sendFile(path.join(__dirname, 'hands-test.html'));
});

app.get('/api/rooms', (req, res) => {
    const roomList = Array.from(roomDatabase.values()).map(room => ({
        ...room,
        participantCount: getRoomParticipants(room.roomId).length
    }));
    res.json(roomList);
});

app.post('/api/rooms/create', (req, res) => {
    const roomData = req.body;
    const roomId = generateRoomId();
    
    const newRoom = {
        roomId: roomId,
        name: roomData.name || `Room ${roomId}`,
        description: roomData.description || '',
        type: roomData.type || 'public',
        maxParticipants: roomData.maxParticipants || 10,
        password: roomData.password || null,
        allowScreenShare: roomData.allowScreenShare !== false,
        allowChat: roomData.allowChat !== false,
        creator: 'System', // In a real app, this would be the authenticated user
        createdAt: new Date(),
        participants: []
    };
    
    roomDatabase.set(roomId, newRoom);
    rooms.set(roomId, []);
    
    // Notify all connected clients that a room was created
    try {
        io.emit('room-created', newRoom);
    } catch (e) {
        console.error('Failed to emit room-created event', e);
    }

    res.json({ roomId, ...newRoom });
});

app.get('/api/rooms/:roomId', (req, res) => {
    const roomId = req.params.roomId;
    const room = roomDatabase.get(roomId);
    
    if (!room) {
        return res.status(404).json({ error: 'Room not found' });
    }
    
    res.json({
        ...room,
        participantCount: getRoomParticipants(roomId).length
    });
});

app.delete('/api/rooms/:roomId', (req, res) => {
    const roomId = req.params.roomId;
    
    if (roomDatabase.has(roomId)) {
        roomDatabase.delete(roomId);
        rooms.delete(roomId);
        res.json({ message: 'Room deleted successfully' });
    } else {
        res.status(404).json({ error: 'Room not found' });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date(),
        activeRooms: rooms.size,
        totalRooms: roomDatabase.size,
        connectedUsers: userSockets.size
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Video Conference Server running on port ${PORT}`);
    console.log(`Visit http://localhost:${PORT} to access the application`);
});
