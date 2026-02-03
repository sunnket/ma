const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const rooms = new Map();

io.on('connection', (socket) => {
    // Clock Sync: Helps clients calculate their offset from server time
    socket.on('ping_clock', (data) => {
        socket.emit('pong_clock', {
            serverTime: Date.now(),
            clientTimeSent: data ? data.clientTimeSent : null
        });
    });

    socket.on('join_room', (roomKey) => {
        socket.join(roomKey);
        if (rooms.has(roomKey)) {
            const state = rooms.get(roomKey);
            let adjustedTime = state.currentTime;
            if (state.isPlaying) {
                adjustedTime += (Date.now() - state.updatedAt) / 1000;
            }
            socket.emit('room_state', { ...state, currentTime: adjustedTime, sentAt: Date.now() });
        }
    });

    socket.on('sync_playback', (data) => {
        const state = { ...data, updatedAt: Date.now() };
        rooms.set(data.roomKey, state);
        socket.to(data.roomKey).emit('playback_updated', { ...data, sentAt: Date.now() });
    });

    socket.on('send_message', (data) => {
        io.to(data.roomKey).emit('receive_message', data);
    });

    socket.on('heartbeat', () => {
        // Just acknowledging to keep the connection active
    });
});

app.get('/health', (req, res) => res.status(200).send('Precision Server Online'));

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Precision Server @ ${PORT}`));
