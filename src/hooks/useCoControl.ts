import { useEffect, useRef, useCallback, useState } from 'react'
import type { Socket } from 'socket.io-client'

// Unique color per user based on name hash
export function nameToColor(name: string): string {
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
    const hue = Math.abs(hash) % 360
    return `hsl(${hue}, 90%, 65%)`
}

export interface CoState {
    controllerId: string | null
    isScreenSharing: boolean
    drawStrokes: DrawStroke[]
    hostId: string | null
    stageMode: 'camera' | 'screen'
}

export interface DrawStroke {
    id: string
    points: { x: number; y: number }[]
    color: string
    width: number
}

export interface CursorData {
    peerId: string
    x: number
    y: number
    name: string
    color: string
}

interface UseCoControlOptions {
    socket: Socket
    roomKey: string
    socketId: string
    userName: string
    onCoStateChange: (updater: (prev: CoState) => CoState) => void
    onControlRequest: (data: { requesterId: string; requesterName: string }) => void
    onExecutePlayerAction: (action: string, payload?: unknown) => void
    canvasRef: React.RefObject<HTMLCanvasElement | null>
    cursorLayerRef: React.RefObject<HTMLDivElement | null>
    screenVideoRef: React.RefObject<HTMLVideoElement | null>
    cameraVideoRef: React.RefObject<HTMLVideoElement | null>
}

export function useCoControl({
    socket,
    roomKey,
    socketId,
    userName,
    onCoStateChange,
    onControlRequest,
    onExecutePlayerAction,
    canvasRef,
    cursorLayerRef,
    screenVideoRef,
    cameraVideoRef,
}: UseCoControlOptions) {
    const [remotePeers, setRemotePeers] = useState<Map<string, { stream: MediaStream; name: string }>>(new Map())
    const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map())
    const remoteStreamsRef = useRef<Map<string, MediaStream>>(new Map())
    const screenStreamRef = useRef<MediaStream | null>(null)
    const cameraStreamRef = useRef<MediaStream | null>(null)
    const cursorsRef = useRef<Map<string, CursorData>>(new Map())
    const rafRef = useRef<number>(0)
    const lastCursorEmit = useRef<number>(0)
    const drawRafRef = useRef<number>(0)
    const activeStrokeRef = useRef<string | null>(null)
    const isDrawModeRef = useRef<boolean>(false)
    const drawColorRef = useRef<string>(nameToColor(userName))
    const strokeStylesRef = useRef<Map<string, { color: string; width: number }>>(new Map())
    const lastPointsRef = useRef<Map<string, { x: number; y: number }>>(new Map())

    // ── Camera initialization ────────────────────────────────
    useEffect(() => {
        async function initCamera() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
                cameraStreamRef.current = stream
                if (cameraVideoRef.current) {
                    cameraVideoRef.current.srcObject = stream
                    cameraVideoRef.current.play().catch(() => { })
                }
            } catch (e) {
                console.warn('Camera Access Denied', e)
            }
        }
        initCamera()
        return () => {
            cameraStreamRef.current?.getTracks().forEach(t => t.stop())
        }
    }, [cameraVideoRef])

    // ── Canvas rendering helpers ─────────────────────────────
    const getCtx = useCallback((): CanvasRenderingContext2D | null => {
        return canvasRef.current?.getContext('2d') ?? null
    }, [canvasRef])

    const renderStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: DrawStroke) => {
        if (!stroke.points.length) return
        ctx.beginPath()
        ctx.strokeStyle = stroke.color
        ctx.lineWidth = stroke.width
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        const canvas = canvasRef.current!
        ctx.moveTo(stroke.points[0].x * canvas.width, stroke.points[0].y * canvas.height)
        for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x * canvas.width, stroke.points[i].y * canvas.height)
        }
        ctx.stroke()
    }, [canvasRef])

    // ── WebRTC Peer Management ───────────────────────────────
    const createPeerConnection = useCallback((targetPeerId: string) => {
        if (peersRef.current.has(targetPeerId)) return peersRef.current.get(targetPeerId)!

        const pc = new RTCPeerConnection({
            iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        })

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit('webrtc_ice', { roomKey, targetPeerId, candidate: event.candidate })
            }
        }

        pc.ontrack = (event) => {
            const stream = event.streams[0]
            remoteStreamsRef.current.set(targetPeerId, stream)
            setRemotePeers(prev => {
                const next = new Map(prev)
                next.set(targetPeerId, { stream, name: 'Participant' }) // We can get generic name if needed
                return next
            })
        }

        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach(track => {
                pc.addTrack(track, cameraStreamRef.current!)
            })
        }

        peersRef.current.set(targetPeerId, pc)
        return pc
    }, [socket, roomKey])

    const cleanupPeer = useCallback((peerId: string) => {
        const pc = peersRef.current.get(peerId)
        if (pc) {
            pc.close()
            peersRef.current.delete(peerId)
        }
        remoteStreamsRef.current.delete(peerId)
        setRemotePeers(prev => {
            const next = new Map(prev)
            next.delete(peerId)
            return next
        })
    }, [])

    // ── Cursor DOM rendering via requestAnimationFrame ────────
    const renderCursors = useCallback(() => {
        const layer = cursorLayerRef.current
        if (!layer) return
        const toRemove = new Set(Array.from(layer.children).map(el => (el as HTMLElement).dataset.peerId!))
        cursorsRef.current.forEach((cur) => {
            if (cur.peerId === socketId) return
            toRemove.delete(cur.peerId)
            let el = layer.querySelector(`[data-peer-id="${cur.peerId}"]`) as HTMLElement | null
            if (!el) {
                el = document.createElement('div')
                el.className = 'co-cursor'
                el.dataset.peerId = cur.peerId
                el.innerHTML = `<div class="co-cursor-dot"></div><div class="co-cursor-label">${cur.name}</div>`
                el.style.setProperty('--cursor-color', cur.color)
                layer.appendChild(el)
            }
            el.style.transform = `translate(${cur.x * 100}%, ${cur.y * 100}%)`
        })
        toRemove.forEach(id => layer.querySelector(`[data-peer-id="${id}"]`)?.remove())
        rafRef.current = requestAnimationFrame(renderCursors)
    }, [cursorLayerRef, socketId])

    // ── Socket listeners ─────────────────────────────────────
    useEffect(() => {
        const onCoSnapshot = (data: CoState) => {
            onCoStateChange(() => ({ ...data, stageMode: data.isScreenSharing ? 'screen' : 'camera' }))
            const ctx = getCtx()
            if (ctx && canvasRef.current) {
                ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
                data.drawStrokes.forEach(s => renderStroke(ctx, s))
            }
        }

        const onScreenShareStarted = () => {
            onCoStateChange(prev => ({ ...prev, isScreenSharing: true, stageMode: 'screen' }))
        }

        const onScreenShareStopped = () => {
            onCoStateChange(prev => ({ ...prev, isScreenSharing: false, stageMode: 'camera' }))
            if (screenVideoRef.current) screenVideoRef.current.srcObject = null
        }

        const onControlGranted = ({ controllerId }: { controllerId: string }) => {
            onCoStateChange(prev => ({ ...prev, controllerId }))
        }

        const onControlRevoked = () => {
            onCoStateChange(prev => ({ ...prev, controllerId: null }))
        }

        const onCursorMove = (data: CursorData) => {
            cursorsRef.current.set(data.peerId, data)
        }

        const onDrawStart = (data: { strokeId: string; x: number; y: number; color: string; width: number }) => {
            strokeStylesRef.current.set(data.strokeId, { color: data.color, width: data.width })
            lastPointsRef.current.set(data.strokeId, { x: data.x, y: data.y })
        }

        const onDrawMove = (data: { strokeId: string; x: number; y: number }) => {
            const ctx = getCtx()
            const canvas = canvasRef.current
            const last = lastPointsRef.current.get(data.strokeId)
            const style = strokeStylesRef.current.get(data.strokeId)
            if (!ctx || !canvas || !last || !style) return

            ctx.beginPath()
            ctx.strokeStyle = style.color
            ctx.lineWidth = style.width
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.moveTo(last.x * canvas.width, last.y * canvas.height)
            ctx.lineTo(data.x * canvas.width, data.y * canvas.height)
            ctx.stroke()
            lastPointsRef.current.set(data.strokeId, { x: data.x, y: data.y })
        }

        const onDrawClear = () => {
            const ctx = getCtx()
            const canvas = canvasRef.current
            if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height)
        }

        const onExecute = ({ action, payload }: { action: string; payload?: unknown }) => {
            onExecutePlayerAction(action, payload)
        }

        const onPeerJoined = async ({ peerId }: { peerId: string }) => {
            const pc = createPeerConnection(peerId)
            const offer = await pc.createOffer()
            await pc.setLocalDescription(offer)
            socket.emit('webrtc_offer', { roomKey, targetPeerId: peerId, sdp: pc.localDescription })
        }

        const onPeersList = ({ peers }: { peers: string[] }) => {
            peers.forEach(id => createPeerConnection(id))
        }

        const onOffer = async ({ fromPeerId, sdp }: { fromPeerId: string, sdp: RTCSessionDescriptionInit }) => {
            const pc = createPeerConnection(fromPeerId)
            await pc.setRemoteDescription(new RTCSessionDescription(sdp))
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            socket.emit('webrtc_answer', { roomKey, targetPeerId: fromPeerId, sdp: pc.localDescription })
        }

        const onAnswer = async ({ fromPeerId, sdp }: { fromPeerId: string, sdp: RTCSessionDescriptionInit }) => {
            const pc = peersRef.current.get(fromPeerId)
            if (pc) await pc.setRemoteDescription(new RTCSessionDescription(sdp))
        }

        const onIce = async ({ fromPeerId, candidate }: { fromPeerId: string, candidate: RTCIceCandidateInit }) => {
            const pc = peersRef.current.get(fromPeerId)
            if (pc) await pc.addIceCandidate(new RTCIceCandidate(candidate))
        }

        const onPeerLeft = ({ peerId }: { peerId: string }) => {
            cleanupPeer(peerId)
        }

        socket.on('co_state_snapshot', onCoSnapshot)
        socket.on('screen_share_started', onScreenShareStarted)
        socket.on('screen_share_stopped', onScreenShareStopped)
        socket.on('control_requested', onControlRequest)
        socket.on('control_granted', onControlGranted)
        socket.on('control_revoked', onControlRevoked)
        socket.on('cursor_move', onCursorMove)
        socket.on('draw_start', onDrawStart)
        socket.on('draw_move', onDrawMove)
        socket.on('draw_clear', onDrawClear)
        socket.on('execute_player_action', onExecute)
        socket.on('webrtc_peer_joined', onPeerJoined)
        socket.on('webrtc_peers_list', onPeersList)
        socket.on('webrtc_offer', onOffer)
        socket.on('webrtc_answer', onAnswer)
        socket.on('webrtc_ice', onIce)
        socket.on('webrtc_peer_left', onPeerLeft)

        rafRef.current = requestAnimationFrame(renderCursors)

        return () => {
            socket.off('co_state_snapshot', onCoSnapshot)
            socket.off('screen_share_started', onScreenShareStarted)
            socket.off('screen_share_stopped', onScreenShareStopped)
            socket.off('control_requested', onControlRequest)
            socket.off('control_granted', onControlGranted)
            socket.off('control_revoked', onControlRevoked)
            socket.off('cursor_move', onCursorMove)
            socket.off('draw_start', onDrawStart)
            socket.off('draw_move', onDrawMove)
            socket.off('draw_clear', onDrawClear)
            socket.off('execute_player_action', onExecute)
            socket.off('webrtc_peer_joined', onPeerJoined)
            socket.off('webrtc_peers_list', onPeersList)
            socket.off('webrtc_offer', onOffer)
            socket.off('webrtc_answer', onAnswer)
            socket.off('webrtc_ice', onIce)
            socket.off('webrtc_peer_left', onPeerLeft)
            cancelAnimationFrame(rafRef.current)
            cancelAnimationFrame(drawRafRef.current)
        }
    }, [socket, roomKey, createPeerConnection, cleanupPeer, getCtx, renderStroke, canvasRef, screenVideoRef, onCoStateChange, onControlRequest, onExecutePlayerAction, renderCursors])

    // ── Actions ─────────────────────────────────────────────
    const startScreenShare = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
            screenStreamRef.current = stream
            if (screenVideoRef.current) {
                screenVideoRef.current.srcObject = stream
                screenVideoRef.current.play().catch(() => { })
            }
            socket.emit('screen_share_start', { roomKey })
            stream.getVideoTracks()[0].addEventListener('ended', () => {
                stopScreenShare()
            })
        } catch (e) {
            console.warn('Screen share denied', e)
        }
    }, [socket, roomKey, screenVideoRef])

    const stopScreenShare = useCallback(() => {
        screenStreamRef.current?.getTracks().forEach(t => t.stop())
        screenStreamRef.current = null
        if (screenVideoRef.current) screenVideoRef.current.srcObject = null
        socket.emit('screen_share_stop', { roomKey })
    }, [socket, roomKey, screenVideoRef])

    const requestControl = useCallback(() => {
        socket.emit('request_control', { roomKey, userId: socketId, userName })
    }, [socket, roomKey, socketId, userName])

    const grantControl = useCallback((targetUserId: string) => {
        socket.emit('grant_control', { roomKey, targetUserId })
    }, [socket, roomKey])

    const revokeControl = useCallback(() => {
        socket.emit('revoke_control', { roomKey })
    }, [socket, roomKey])

    const sendPlayerAction = useCallback((action: string, payload?: unknown) => {
        socket.emit('player_action', { roomKey, action, payload })
    }, [socket, roomKey])

    const clearDraw = useCallback(() => {
        socket.emit('draw_clear', { roomKey })
        const ctx = getCtx()
        const canvas = canvasRef.current
        if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height)
    }, [socket, roomKey, getCtx, canvasRef])

    const setDrawMode = useCallback((enabled: boolean) => {
        isDrawModeRef.current = enabled
    }, [])

    const setDrawColor = useCallback((color: string) => {
        drawColorRef.current = color
    }, [])

    // ── Canvas mouse events emitter ──────────────────────────
    const onCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawModeRef.current) return
        const canvas = canvasRef.current!
        const rect = canvas.getBoundingClientRect()
        const x = (e.clientX - rect.left) / rect.width
        const y = (e.clientY - rect.top) / rect.height
        const strokeId = `${socketId}-${Date.now()}`
        activeStrokeRef.current = strokeId
        const color = drawColorRef.current
        const width = 3

        lastPointsRef.current.set(strokeId, { x, y })
        strokeStylesRef.current.set(strokeId, { color, width })

        socket.emit('draw_start', { roomKey, strokeId, x, y, color, width })
    }, [socket, roomKey, socketId, canvasRef])

    const onCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
        const strokeId = activeStrokeRef.current
        if (!isDrawModeRef.current || !strokeId) return
        const canvas = canvasRef.current!
        const rect = canvas.getBoundingClientRect()
        const x = (e.clientX - rect.left) / rect.width
        const y = (e.clientY - rect.top) / rect.height

        const last = lastPointsRef.current.get(strokeId)
        const style = strokeStylesRef.current.get(strokeId)
        const ctx = getCtx()
        if (ctx && last && style) {
            ctx.beginPath()
            ctx.strokeStyle = style.color
            ctx.lineWidth = style.width
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.moveTo(last.x * canvas.width, last.y * canvas.height)
            ctx.lineTo(x * canvas.width, y * canvas.height)
            ctx.stroke()
        }

        lastPointsRef.current.set(strokeId, { x, y })
        socket.emit('draw_move', { roomKey, strokeId, x, y })
    }, [socket, roomKey, getCtx, canvasRef])

    const onCanvasMouseUp = useCallback(() => {
        const strokeId = activeStrokeRef.current
        if (strokeId) {
            socket.emit('draw_end', { roomKey, strokeId })
            activeStrokeRef.current = null
        }
    }, [socket, roomKey])

    // ── Cursor emit ─────────────────────────────────────────
    const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        const now = performance.now()
        if (now - lastCursorEmit.current < 33) return // 30fps
        lastCursorEmit.current = now
        const rect = e.currentTarget.getBoundingClientRect()
        const x = (e.clientX - rect.left) / rect.width
        const y = (e.clientY - rect.top) / rect.height
        socket.emit('cursor_move', { roomKey, x, y, userId: socketId, name: userName, color: nameToColor(userName) })
    }, [socket, roomKey, socketId, userName])

    return {
        startScreenShare,
        stopScreenShare,
        requestControl,
        grantControl,
        revokeControl,
        sendPlayerAction,
        clearDraw,
        setDrawMode,
        setDrawColor,
        onCanvasMouseDown,
        onCanvasMouseMove,
        onCanvasMouseUp,
        onMouseMove,
        screenStreamRef,
        remotePeers,
    }
}
