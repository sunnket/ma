import { useState, useRef, useCallback, useEffect, memo } from 'react'
import type { Socket } from 'socket.io-client'
import { Pencil, Trash2, Gamepad2, Hand, Check, X, Crown, Mic, MicOff, Video, VideoOff } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCoControl, nameToColor } from './hooks/useCoControl'
import type { CoState } from './hooks/useCoControl'
import './CoControl.css'

interface FloatingMsg {
    id: number
    user: string
    text: string
    color: string
}

interface ControlRequest {
    requesterId: string
    requesterName: string
}

interface CoControlProps {
    socket: Socket
    roomKey: string
    socketId: string
    userName: string
    isHost: boolean
    coState: CoState
    onCoStateChange: (updater: (prev: CoState) => CoState) => void
    onPlayerAction: (action: string, payload?: unknown) => void
    messages: { user: string; text: string }[]
    preStream: MediaStream | null
}

const COLORS = ['#a855f7', '#3b82f6', '#ec4899', '#10b981', '#f59e0b']

const CoControl = memo(({
    socket,
    roomKey,
    socketId,
    userName,
    isHost,
    coState,
    onCoStateChange,
    onPlayerAction,
    messages,
    preStream,
}: CoControlProps) => {
    const [drawModeState, setDrawModeState] = useState<'pen' | null>(null)
    const [drawColor, setDrawColorState] = useState(COLORS[0])
    const [controlRequest, setControlRequest] = useState<ControlRequest | null>(null)
    const [statusBanner, setStatusBanner] = useState<string | null>(null)
    const [floatingMsgs, setFloatingMsgs] = useState<FloatingMsg[]>([])
    const floatingIdRef = useRef(0)

    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const cursorLayerRef = useRef<HTMLDivElement | null>(null)
    const cameraVideoRef = useRef<HTMLVideoElement | null>(null)
    const containerRef = useRef<HTMLDivElement | null>(null)

    const handleControlRequest = useCallback((data: ControlRequest) => {
        setControlRequest(data)
    }, [])

    const handleExecutePlayerAction = useCallback((action: string, payload?: unknown) => {
        onPlayerAction(action, payload)
    }, [onPlayerAction])

    const {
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
        remotePeers,
        isMicOn,
        isVideoOn,
        toggleMic,
        toggleVideo
    } = useCoControl({
        socket,
        roomKey,
        socketId,
        userName,
        onCoStateChange,
        onControlRequest: handleControlRequest,
        onExecutePlayerAction: handleExecutePlayerAction,
        canvasRef,
        cursorLayerRef,
        screenVideoRef: { current: null }, // Feature removed
        cameraVideoRef,
        preStream
    })

    // Resize canvas when container size changes
    useEffect(() => {
        const container = containerRef.current
        const canvas = canvasRef.current
        if (!container || !canvas) return
        const ro = new ResizeObserver(() => {
            canvas.width = container.offsetWidth
            canvas.height = container.offsetHeight
        })
        ro.observe(container)
        return () => ro.disconnect()
    }, [])

    // Control status banner
    useEffect(() => {
        if (!coState.controllerId) { setStatusBanner(null); return }
        setStatusBanner(`🎮 ${coState.controllerId === socketId ? 'You are' : 'A guest is'} controlling`)
        const t = setTimeout(() => setStatusBanner(null), 3000)
        return () => clearTimeout(t)
    }, [coState.controllerId, socketId])

    // Floating chat messages
    useEffect(() => {
        if (!messages.length) return
        const last = messages[messages.length - 1]
        const id = ++floatingIdRef.current
        setFloatingMsgs(prev => {
            const next = [...prev.slice(-2), { id, user: last.user, text: last.text, color: nameToColor(last.user) }]
            return next
        })
        const t = setTimeout(() => setFloatingMsgs(prev => prev.filter(m => m.id !== id)), 3000)
        return () => clearTimeout(t)
    }, [messages])

    const handleToggleDraw = useCallback(() => {
        setDrawModeState(d => {
            const next = d === 'pen' ? null : 'pen'
            setDrawMode(!!next)
            return next
        })
    }, [setDrawMode])

    const handleColorPick = useCallback((color: string) => {
        setDrawColorState(color)
        setDrawColor(color)
    }, [setDrawColor])

    const handleGrantControl = useCallback(() => {
        if (!controlRequest) return
        grantControl(controlRequest.requesterId)
        setControlRequest(null)
    }, [controlRequest, grantControl])

    const handleDenyControl = useCallback(() => setControlRequest(null), [])

    const isControlling = coState.controllerId === socketId
    const isPresenting = false

    return (
        <div className="co-root" ref={containerRef} onMouseMove={onMouseMove}>
            <div className={`co-stage ${isPresenting ? 'co-stage--screen' : ''}`}>
                <div className="co-main-stage">
                    {/* Local Camera */}
                    <div className="co-media-wrapper">
                        {isVideoOn ? (
                            <video ref={cameraVideoRef} autoPlay playsInline muted className="co-video-el" />
                        ) : (
                            <div className="co-video-off">
                                <VideoOff size={40} strokeWidth={1} />
                                <span>Camera Off</span>
                            </div>
                        )}

                        <div className="co-role-badge">
                            {isHost && <span className="badge-host"><Crown size={9} /> HOST</span>}
                            {!isHost && isControlling && <span className="badge-controlling"><Gamepad2 size={9} /> CONTROLLING</span>}
                        </div>

                        <div className="co-media-status">
                            {!isMicOn && <div className="status-icon status-icon--muted"><MicOff size={10} /></div>}
                        </div>

                        <div className="co-media-label">{userName} (You)</div>
                    </div>

                    {Array.from(remotePeers.entries()).map(([peerId, { stream, name }]) => (
                        <div key={peerId} className="co-media-wrapper">
                            <RemoteVideo stream={stream} />

                            <div className="co-media-status">
                                {stream.getAudioTracks().some(t => !t.enabled || t.muted) && (
                                    <div className="status-icon status-icon--muted"><MicOff size={10} /></div>
                                )}
                                {stream.getVideoTracks().some(t => !t.enabled || t.muted) && (
                                    <div className="status-icon status-icon--muted"><VideoOff size={10} /></div>
                                )}
                            </div>

                            <div className="co-media-label">{name}</div>
                        </div>
                    ))}
                </div>

                {/* Overlays */}
                <canvas
                    ref={canvasRef}
                    className={`co-draw-canvas ${drawModeState ? 'co-draw-canvas--active' : ''}`}
                    onMouseDown={onCanvasMouseDown}
                    onMouseMove={onCanvasMouseMove}
                    onMouseUp={onCanvasMouseUp}
                    onMouseLeave={onCanvasMouseUp}
                />

                <div ref={cursorLayerRef} className="co-cursor-layer" />

                <div className="co-floating-chat">
                    <AnimatePresence>
                        {floatingMsgs.map(m => (
                            <motion.div
                                key={m.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="co-float-msg"
                            >
                                <span className="co-float-user">{m.user}</span>
                                <span className="co-float-text">{m.text}</span>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                {statusBanner && (
                    <div className="co-status-banner">
                        {statusBanner}
                    </div>
                )}

                {controlRequest && isHost && (
                    <div className="co-toast">
                        <Gamepad2 size={14} />
                        <span><b>{controlRequest.requesterName}</b> wants control</span>
                        <div className="flex gap-2">
                            <button className="co-toast-approve" onClick={handleGrantControl}><Check size={12} /></button>
                            <button className="co-toast-deny" onClick={handleDenyControl}><X size={12} /></button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── CONTROL BAR ─── */}
            <div className="co-bar">
                <div className="flex gap-2 items-center">
                    <button
                        className={`co-btn ${drawModeState ? 'co-btn--active' : 'co-btn--ghost'}`}
                        onClick={handleToggleDraw}
                    >
                        <Pencil size={14} /> <span>{drawModeState ? 'Drawing...' : 'Draw'}</span>
                    </button>

                    {drawModeState && (
                        <div className="co-color-picker">
                            {COLORS.map(c => (
                                <button
                                    key={c}
                                    className={`co-color-swatch ${drawColor === c ? 'selected' : ''}`}
                                    style={{ background: c }}
                                    onClick={() => handleColorPick(c)}
                                />
                            ))}
                        </div>
                    )}

                    <button className="co-btn co-btn--ghost" onClick={clearDraw} title="Clear Everything">
                        <Trash2 size={14} />
                    </button>

                    <div className="co-separator" />

                    <button
                        className={`co-btn ${!isMicOn ? 'co-btn--danger' : 'co-btn--active'}`}
                        onClick={toggleMic}
                        title={isMicOn ? "Mute Mic" : "Unmute Mic"}
                    >
                        {isMicOn ? <Mic size={14} /> : <MicOff size={14} />}
                        <span>{isMicOn ? 'Mic On' : 'Muted'}</span>
                    </button>

                    <button
                        className={`co-btn ${!isVideoOn ? 'co-btn--danger' : 'co-btn--active'}`}
                        onClick={toggleVideo}
                        title={isVideoOn ? "Stop Video" : "Start Video"}
                    >
                        {isVideoOn ? <Video size={14} /> : <VideoOff size={14} />}
                        <span>{isVideoOn ? 'Camera On' : 'Camera Off'}</span>
                    </button>
                </div>

                <div className="flex-1" />

                <div className="flex gap-2 items-center">
                    {isHost && coState.controllerId && (
                        <button className="co-btn co-btn--danger" onClick={revokeControl}>
                            <X size={14} /> <span>Revoke Control</span>
                        </button>
                    )}

                    {!isHost && !isControlling && (
                        <button className="co-btn" onClick={requestControl}>
                            <Hand size={14} /> <span>Request Control</span>
                        </button>
                    )}

                    {isControlling && !isHost && (
                        <div className="co-player-actions">
                            <button className="co-btn co-btn--ghost" onClick={() => sendPlayerAction('prev')}>⏮</button>
                            <button className="co-btn co-btn--ghost" onClick={() => sendPlayerAction('play')}>▶</button>
                            <button className="co-btn co-btn--ghost" onClick={() => sendPlayerAction('pause')}>⏸</button>
                            <button className="co-btn co-btn--ghost" onClick={() => sendPlayerAction('next')}>⏭</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
})

function RemoteVideo({ stream }: { stream: MediaStream }) {
    const videoRef = useRef<HTMLVideoElement | null>(null)
    useEffect(() => {
        if (videoRef.current) videoRef.current.srcObject = stream
    }, [stream])
    return <video ref={videoRef} autoPlay playsInline className="co-video-el" />
}

export default CoControl
