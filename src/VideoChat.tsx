import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

interface VideoChatProps {
    roomKey: string;
    userName: string;
    onSpeakingChange: (isSpeaking: boolean) => void;
    onLiveModeChange: (isLive: boolean) => void;
    lastMessage?: { user: string; text: string };
    isPartyMode: boolean;
}

interface PeerConnection {
    pc: RTCPeerConnection;
    stream: MediaStream | null;
}

const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
];

const VideoChat: React.FC<VideoChatProps> = ({ roomKey, userName: _userName, onSpeakingChange, onLiveModeChange, lastMessage, isPartyMode }) => {
    const [myStream, setMyStream] = useState<MediaStream | null>(null);
    const [remoteStreams, setRemoteStreams] = useState<{ [peerId: string]: MediaStream }>({});
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [floatingMsgs, setFloatingMsgs] = useState<{ id: number; user: string; text: string }[]>([]);

    const myVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRefs = useRef<{ [peerId: string]: HTMLVideoElement | null }>({});
    const peersRef = useRef<Map<string, PeerConnection>>(new Map());
    const socketRef = useRef<ReturnType<typeof io> | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationRef = useRef<number | null>(null);

    const isVCActive = myStream !== null;
    const remoteEntries = Object.entries(remoteStreams);

    // Notify parent
    useEffect(() => { onLiveModeChange(isVCActive); }, [isVCActive, onLiveModeChange]);

    // Attach remote streams to video elements
    useEffect(() => {
        remoteEntries.forEach(([peerId, stream]) => {
            const el = remoteVideoRefs.current[peerId];
            if (el && el.srcObject !== stream) {
                el.srcObject = stream;
            }
        });
    }, [remoteStreams]);

    const createPeerConnection = useCallback((peerId: string, localStream: MediaStream): RTCPeerConnection => {
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

        pc.ontrack = (event) => {
            const rs = event.streams[0];
            if (rs) setRemoteStreams(prev => ({ ...prev, [peerId]: rs }));
        };

        pc.onicecandidate = (event) => {
            if (event.candidate && socketRef.current) {
                socketRef.current.emit('webrtc_ice', { targetPeerId: peerId, candidate: event.candidate });
            }
        };

        pc.onconnectionstatechange = () => {
            if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') cleanupPeer(peerId);
        };

        peersRef.current.set(peerId, { pc, stream: null });
        return pc;
    }, []);

    const cleanupPeer = useCallback((peerId: string) => {
        const peer = peersRef.current.get(peerId);
        if (peer) { peer.pc.close(); peersRef.current.delete(peerId); }
        setRemoteStreams(prev => { const c = { ...prev }; delete c[peerId]; return c; });
        delete remoteVideoRefs.current[peerId];
    }, []);

    const setupVoiceActivity = useCallback((stream: MediaStream) => {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const analyser = ctx.createAnalyser();
        ctx.createMediaStreamSource(stream).connect(analyser);
        analyser.smoothingTimeConstant = 0.8;
        analyser.fftSize = 1024;
        audioContextRef.current = ctx;
        analyserRef.current = analyser;
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const check = () => {
            if (!analyserRef.current) return;
            analyserRef.current.getByteFrequencyData(buf);
            let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i];
            const speaking = sum / buf.length > 10;
            setIsSpeaking(speaking);
            onSpeakingChange(speaking);
            animationRef.current = requestAnimationFrame(check);
        };
        check();
    }, [onSpeakingChange]);

    // WebRTC setup
    useEffect(() => {
        if (!isPartyMode || !roomKey) return;
        const socket = io(SOCKET_URL, { autoConnect: true });
        socketRef.current = socket;
        let localStream: MediaStream | null = null;

        const init = async () => {
            try {
                localStream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 320, height: 180, frameRate: 20 },
                    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
                });
                localStreamRef.current = localStream;
                setMyStream(localStream);
                if (myVideoRef.current) myVideoRef.current.srcObject = localStream;
                setupVoiceActivity(localStream);
            } catch (err) {
                console.error('[VC] Camera/mic access failed:', err);
                return;
            }

            socket.on('webrtc_peers_list', async (data: { peers: string[] }) => {
                if (!localStream) return;
                for (const peerId of data.peers) {
                    const pc = createPeerConnection(peerId, localStream);
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    socket.emit('webrtc_offer', { targetPeerId: peerId, sdp: offer });
                }
            });

            socket.on('webrtc_offer', async (data: { fromPeerId: string; sdp: RTCSessionDescriptionInit }) => {
                if (!localStream) return;
                const pc = createPeerConnection(data.fromPeerId, localStream);
                await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                socket.emit('webrtc_answer', { targetPeerId: data.fromPeerId, sdp: answer });
            });

            socket.on('webrtc_answer', async (data: { fromPeerId: string; sdp: RTCSessionDescriptionInit }) => {
                const peer = peersRef.current.get(data.fromPeerId);
                if (peer) await peer.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
            });

            socket.on('webrtc_ice', async (data: { fromPeerId: string; candidate: RTCIceCandidateInit }) => {
                const peer = peersRef.current.get(data.fromPeerId);
                if (peer) {
                    try { await peer.pc.addIceCandidate(new RTCIceCandidate(data.candidate)); }
                    catch (e) { console.warn('[VC] ICE error', e); }
                }
            });

            socket.on('webrtc_peer_left', (data: { peerId: string }) => cleanupPeer(data.peerId));
            socket.emit('join_room', roomKey);
        };

        init();

        return () => {
            peersRef.current.forEach(p => p.pc.close());
            peersRef.current.clear();
            setRemoteStreams({});
            localStreamRef.current?.getTracks().forEach(t => t.stop());
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
            if (audioContextRef.current) audioContextRef.current.close();
            onSpeakingChange(false);
            socket.disconnect();
        };
    }, [roomKey, isPartyMode, createPeerConnection, cleanupPeer, setupVoiceActivity]);

    // Floating message overlay — 3s fade
    useEffect(() => {
        if (!lastMessage || !isPartyMode || !myStream) return;
        const msg = { id: Date.now(), user: lastMessage.user, text: lastMessage.text };
        setFloatingMsgs(prev => [...prev.slice(-3), msg]);
        const timer = setTimeout(() => setFloatingMsgs(prev => prev.filter(m => m.id !== msg.id)), 3000);
        return () => clearTimeout(timer);
    }, [lastMessage, isPartyMode, myStream]);

    const leaveLive = () => {
        localStreamRef.current?.getTracks().forEach(t => t.stop());
        setMyStream(null);
        peersRef.current.forEach(p => p.pc.close());
        peersRef.current.clear();
        setRemoteStreams({});
        socketRef.current?.disconnect();
    };

    const toggleMute = () => {
        if (myStream) { myStream.getAudioTracks().forEach(t => t.enabled = !t.enabled); setIsMuted(!isMuted); }
    };
    const toggleVideo = () => {
        if (myStream) { myStream.getVideoTracks().forEach(t => t.enabled = !t.enabled); setIsVideoOff(!isVideoOff); }
    };

    if (!isPartyMode) return null;

    return (
        <div className={`vc-card ${isSpeaking ? 'vc-speaking' : ''}`}>
            {/* Header */}
            <div className="vc-header">
                <div className="vc-header-left">
                    <div className="vc-dot" />
                    <span className="vc-label">LIVE</span>
                    {remoteEntries.length > 0 && (
                        <span className="vc-peer-count">{remoteEntries.length + 1} connected</span>
                    )}
                </div>
                <div className="vc-controls">
                    <button onClick={toggleMute} className={`vc-btn ${isMuted ? 'vc-btn-active' : ''}`}>
                        {isMuted ? <MicOff size={12} /> : <Mic size={12} />}
                    </button>
                    <button onClick={toggleVideo} className={`vc-btn ${isVideoOff ? 'vc-btn-active' : ''}`}>
                        {isVideoOff ? <VideoOff size={12} /> : <Video size={12} />}
                    </button>
                    <button onClick={leaveLive} className="vc-btn vc-btn-leave">
                        <PhoneOff size={12} />
                    </button>
                </div>
            </div>

            {/* Video feeds — self + all remote peers */}
            <div className={`vc-feeds ${remoteEntries.length > 0 ? 'vc-feeds-multi' : ''}`}>
                {/* Self feed */}
                <div className="vc-feed vc-feed-self">
                    <video ref={myVideoRef} muted autoPlay playsInline className={isVideoOff ? 'hidden' : ''} />
                    {isVideoOff && <div className="vc-avatar">📷</div>}
                    <span className="vc-feed-label">You</span>
                </div>

                {/* Remote feeds */}
                {remoteEntries.map(([peerId]) => (
                    <div key={peerId} className="vc-feed vc-feed-remote">
                        <video
                            ref={(el) => { remoteVideoRefs.current[peerId] = el; }}
                            autoPlay
                            playsInline
                        />
                        <span className="vc-feed-label">Peer</span>
                    </div>
                ))}
            </div>

            {/* Floating messages */}
            {floatingMsgs.length > 0 && (
                <div className="vc-msg-overlay">
                    {floatingMsgs.map(m => (
                        <div key={m.id} className="vc-msg-float">
                            <span className="vc-msg-user">{m.user}</span> {m.text}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default VideoChat;
