'use client'

import { useEffect, useRef, useState } from 'react'
import { useSocket } from './useSocket'
import { useStore } from '@/store/useStore'

export function useWebRTC() {
    const { socket } = useSocket()
    const { roomId, isHost } = useStore()

    const localVideoRef = useRef<HTMLVideoElement>(null)
    const remoteVideoRef = useRef<HTMLVideoElement>(null)
    const peerConnection = useRef<RTCPeerConnection | null>(null)
    const localStream = useRef<MediaStream | null>(null)

    const [remotePeerId, setRemotePeerId] = useState<string | null>(null)
    const [isAudioEnabled, setIsAudioEnabled] = useState(true)
    const [isVideoEnabled, setIsVideoEnabled] = useState(true)
    const [isStreamReady, setIsStreamReady] = useState(false)

    useEffect(() => {
        async function setupMedia() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
                localStream.current = stream
                if (localVideoRef.current) localVideoRef.current.srcObject = stream
                setIsStreamReady(true)
            } catch (err) {
                console.error('Failed to get local stream', err)
            }
        }
        setupMedia()

        return () => {
            localStream.current?.getTracks().forEach(t => t.stop())
        }
    }, [])

    // Setup WebRTC and signaling
    useEffect(() => {
        if (!socket || !roomId || !isStreamReady) return

        const pc = new RTCPeerConnection({
            iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        })
        peerConnection.current = pc

        localStream.current?.getTracks().forEach(track => {
            pc.addTrack(track, localStream.current!)
        })

        pc.ontrack = (event) => {
            if (remoteVideoRef.current && event.streams[0]) {
                remoteVideoRef.current.srcObject = event.streams[0]
            }
        }

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit('webrtc_signal', { roomKey: roomId, signal: { candidate: event.candidate } })
            }
        }

        const handleSignal = async ({ signal, senderId }: any) => {
            if (senderId === socket.id) return // ignore own

            if (signal.type === 'guest_ready') {
                if (isHost) {
                    pc.createOffer().then(offer => {
                        pc.setLocalDescription(offer)
                        socket.emit('webrtc_signal', { roomKey: roomId, signal: offer })
                    })
                }
                return
            }

            if (signal.type === 'offer') {
                await pc.setRemoteDescription(new RTCSessionDescription(signal))
                const answer = await pc.createAnswer()
                await pc.setLocalDescription(answer)
                socket.emit('webrtc_signal', { roomKey: roomId, signal: answer })
                setRemotePeerId(senderId)
            } else if (signal.type === 'answer') {
                await pc.setRemoteDescription(new RTCSessionDescription(signal))
                setRemotePeerId(senderId)
            } else if (signal.candidate) {
                await pc.addIceCandidate(new RTCIceCandidate(signal.candidate))
            }
        }

        socket.on('webrtc_signal', handleSignal)

        // As a guest, announce readiness to the host
        if (!isHost) {
            socket.emit('webrtc_signal', { roomKey: roomId, signal: { type: 'guest_ready' } })
        }

        return () => {
            socket.off('webrtc_signal', handleSignal)
            pc.close()
        }
    }, [socket, roomId, isHost, isStreamReady])

    const toggleAudio = () => {
        if (!localStream.current) return
        const audioTrack = localStream.current.getAudioTracks()[0]
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled
            setIsAudioEnabled(audioTrack.enabled)
        }
    }

    const toggleVideo = () => {
        if (!localStream.current) return
        const videoTrack = localStream.current.getVideoTracks()[0]
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled
            setIsVideoEnabled(videoTrack.enabled)
        }
    }

    return { localVideoRef, remoteVideoRef, peerConnection, remotePeerId, isAudioEnabled, isVideoEnabled, toggleAudio, toggleVideo }
}
