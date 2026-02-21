const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

// Room state: includes co-control state
const rooms = new Map();

function getRoom(roomKey) {
    return rooms.get(roomKey);
}

function initCoState() {
    return {
        controllerId: null,
        isScreenSharing: false,
        drawStrokes: [] // { points: [{x,y}], color, width }
    };
}

io.on('connection', (socket) => {
    console.log(`[+] ${socket.id} connected`);

    // Clock Sync
    socket.on('ping_clock', (data) => {
        socket.emit('pong_clock', {
            serverTime: Date.now(),
            clientTimeSent: data ? data.clientTimeSent : null
        });
    });

    socket.on('join_room', (roomKey) => {
        socket.join(roomKey);
        socket.data.roomKey = roomKey;

        if (!rooms.has(roomKey)) {
            rooms.set(roomKey, {
                hostSocketId: socket.id,
                peers: new Set([socket.id]),
                currentTime: 0,
                isPlaying: false,
                songId: null,
                songData: null,
                updatedAt: Date.now(),
                ...initCoState()
            });
            socket.emit('host_changed', { newHostId: socket.id });
            console.log(`[Room] ${roomKey} created by ${socket.id}`);
        } else {
            const state = rooms.get(roomKey);
            state.peers.add(socket.id);

            let adjustedTime = state.currentTime;
            if (state.isPlaying) {
                adjustedTime += (Date.now() - state.updatedAt) / 1000;
            }
            // Send room sync
            socket.emit('room_sync', {
                ...state,
                peers: undefined,
                currentTime: adjustedTime,
                sentAt: Date.now()
            });
            // Send co-control state to late joiner
            socket.emit('co_state_snapshot', {
                controllerId: state.controllerId,
                isScreenSharing: state.isScreenSharing,
                drawStrokes: state.drawStrokes,
                hostId: state.hostSocketId
            });
            console.log(`[Room] ${socket.id} joined ${roomKey} (${state.peers.size} peers)`);
        }

        socket.to(roomKey).emit('webrtc_peer_joined', { peerId: socket.id });
        const state = rooms.get(roomKey);
        const existingPeers = [...state.peers].filter(id => id !== socket.id);
        socket.emit('webrtc_peers_list', { peers: existingPeers });
        io.to(roomKey).emit('peer_count', { count: state.peers.size });
    });

    socket.on('room_sync', (data) => {
        const existing = rooms.get(data.roomKey) || {};
        const state = {
            ...existing,
            ...data,
            updatedAt: Date.now(),
            peers: existing.peers,
            hostSocketId: existing.hostSocketId,
            controllerId: existing.controllerId,
            isScreenSharing: existing.isScreenSharing,
            drawStrokes: existing.drawStrokes || []
        };
        rooms.set(data.roomKey, state);
        socket.to(data.roomKey).emit('room_sync', { ...data, sentAt: Date.now() });
    });

    // ─── Screen Share ──────────────────────────────────────
    socket.on('screen_share_start', ({ roomKey }) => {
        const state = getRoom(roomKey);
        if (!state) return;
        // Allow host OR delegated controller
        if (state.hostSocketId !== socket.id && state.controllerId !== socket.id) return;

        state.isScreenSharing = true;
        io.to(roomKey).emit('screen_share_started', { hostId: socket.id });
    });

    socket.on('screen_share_stop', ({ roomKey }) => {
        const state = getRoom(roomKey);
        if (!state) return;
        // Allow host OR delegated controller
        if (state.hostSocketId !== socket.id && state.controllerId !== socket.id) return;

        state.isScreenSharing = false;
        io.to(roomKey).emit('screen_share_stopped');
    });

    // ─── Control Delegation ────────────────────────────────
    socket.on('request_control', ({ roomKey, userId, userName }) => {
        const state = getRoom(roomKey);
        if (!state) return;
        // Forward to host
        io.to(state.hostSocketId).emit('control_requested', {
            requesterId: userId || socket.id,
            requesterName: userName || 'Someone'
        });
    });

    socket.on('grant_control', ({ roomKey, targetUserId }) => {
        const state = getRoom(roomKey);
        if (!state || state.hostSocketId !== socket.id) return;
        state.controllerId = targetUserId;
        io.to(roomKey).emit('control_granted', { controllerId: targetUserId });
    });

    socket.on('revoke_control', ({ roomKey }) => {
        const state = getRoom(roomKey);
        if (!state || state.hostSocketId !== socket.id) return;
        state.controllerId = null;
        io.to(roomKey).emit('control_revoked');
    });

    // ─── Cursor (relay only, no store) ────────────────────
    socket.on('cursor_move', (data) => {
        // data: { roomKey, x, y, userId, name, color }
        socket.to(data.roomKey).emit('cursor_move', {
            ...data,
            peerId: socket.id
        });
    });

    // ─── Draw Overlay ─────────────────────────────────────
    socket.on('draw_start', (data) => {
        // data: { roomKey, strokeId, x, y, color, width }
        const state = getRoom(data.roomKey);
        if (!state) return;
        state.drawStrokes.push({ id: data.strokeId, points: [{ x: data.x, y: data.y }], color: data.color, width: data.width });
        socket.to(data.roomKey).emit('draw_start', data);
    });

    socket.on('draw_move', (data) => {
        // data: { roomKey, strokeId, x, y }
        const state = getRoom(data.roomKey);
        if (state) {
            const stroke = state.drawStrokes.find(s => s.id === data.strokeId);
            if (stroke) stroke.points.push({ x: data.x, y: data.y });
        }
        socket.to(data.roomKey).emit('draw_move', data);
    });

    socket.on('draw_end', (data) => {
        socket.to(data.roomKey).emit('draw_end', data);
    });

    socket.on('draw_clear', ({ roomKey }) => {
        const state = getRoom(roomKey);
        if (!state || state.hostSocketId !== socket.id) return;
        state.drawStrokes = [];
        io.to(roomKey).emit('draw_clear');
    });

    // ─── Player Actions (from controller) ─────────────────
    socket.on('player_action', (data) => {
        // data: { roomKey, action: 'play'|'pause'|'seek'|'next', payload }
        const state = getRoom(data.roomKey);
        if (!state) return;
        // Only granted controller can send actions
        if (state.controllerId !== socket.id) return;
        // Relay to host to execute
        io.to(state.hostSocketId).emit('execute_player_action', {
            action: data.action,
            payload: data.payload
        });
    });

    // ─── Chat ──────────────────────────────────────────────
    socket.on('send_message', (data) => {
        io.to(data.roomKey).emit('receive_message', data);
    });

    socket.on('send_reaction', (data) => {
        socket.to(data.roomKey).emit('receive_reaction', { emoji: data.emoji });
    });

    // ─── WebRTC Signaling ──────────────────────────────────
    socket.on('webrtc_offer', (data) => {
        io.to(data.targetPeerId).emit('webrtc_offer', { fromPeerId: socket.id, sdp: data.sdp });
    });
    socket.on('webrtc_answer', (data) => {
        io.to(data.targetPeerId).emit('webrtc_answer', { fromPeerId: socket.id, sdp: data.sdp });
    });
    socket.on('webrtc_ice', (data) => {
        io.to(data.targetPeerId).emit('webrtc_ice', { fromPeerId: socket.id, candidate: data.candidate });
    });

    socket.on('heartbeat', () => { /* keep alive */ });

    // ─── Disconnect ─────────────────────────────────────────
    socket.on('disconnect', () => {
        console.log(`[-] ${socket.id} disconnected`);
        const roomKey = socket.data.roomKey;
        if (!roomKey || !rooms.has(roomKey)) return;

        const state = rooms.get(roomKey);
        state.peers.delete(socket.id);
        socket.to(roomKey).emit('webrtc_peer_left', { peerId: socket.id });

        if (state.peers.size === 0) {
            rooms.delete(roomKey);
            return;
        }

        io.to(roomKey).emit('peer_count', { count: state.peers.size });

        // Auto-revoke if controller left
        if (state.controllerId === socket.id) {
            state.controllerId = null;
            io.to(roomKey).emit('control_revoked');
        }

        // Host reassignment
        if (state.hostSocketId === socket.id) {
            const newHost = [...state.peers][0];
            state.hostSocketId = newHost;
            io.to(roomKey).emit('host_changed', { newHostId: newHost });
        }
    });
});

app.get('/health', (req, res) => res.status(200).send('Precision Server Online'));

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Precision Server @ ${PORT}`));
