import React, { useState, useRef, useCallback, useEffect, memo } from 'react'
import type { Socket } from 'socket.io-client'
import { Monitor, MonitorOff, Pen, Trash2, Gamepad2, Hand, Check, X, Crown, Minimize2 } from 'lucide-react'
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
}

const COLORS = ['#a855f7', '#3b82f6', '#ec4899', '#10b981', '#f59e0b']

const CoControl = memo(function CoControl({
    socket,
    roomKey,
    socketId,
    userName,
    isHost,
    coState,
    onCoStateChange,
    onPlayerAction,
    messages,
}: CoControlProps) {
    const [drawMode, setDrawModeState] = useState(false)
    const [drawColor, setDrawColorState] = useState(COLORS[0])
    const [controlRequest, setControlRequest] = useState<ControlRequest | null>(null)
    const [statusBanner, setStatusBanner] = useState<string | null>(null)
    const [floatingMsgs, setFloatingMsgs] = useState<FloatingMsg[]>([])
    const floatingIdRef = useRef(0)

    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const cursorLayerRef = useRef<HTMLDivElement | null>(null)
    const screenVideoRef = useRef<HTMLVideoElement | null>(null)
    const cameraVideoRef = useRef<HTMLVideoElement | null>(null)
    const containerRef = useRef<HTMLDivElement | null>(null)

    const handleControlRequest = useCallback((data: ControlRequest) => {
        setControlRequest(data)
    }, [])

    const handleExecutePlayerAction = useCallback((action: string, payload?: unknown) => {
        onPlayerAction(action, payload)
    }, [onPlayerAction])

    const {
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
        remotePeers,
    } = useCoControl({
        socket,
        roomKey,
        socketId,
        userName,
        onCoStateChange: onCoStateChange,
        onControlRequest: handleControlRequest,
        onExecutePlayerAction: handleExecutePlayerAction,
        canvasRef,
        cursorLayerRef,
        screenVideoRef,
        cameraVideoRef,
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

    // Floating chat messages — max 3, auto-expire 3s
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
            setDrawMode(!d)
            return !d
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

    const swapStage = useCallback(() => {
        onCoStateChange(prev => ({ ...prev, stageMode: prev.stageMode === 'camera' ? 'screen' : 'camera' }))
    }, [onCoStateChange])

    const isControlling = coState.controllerId === socketId
    const isPresenting = coState.isScreenSharing && coState.stageMode === 'screen'

    return (
        <div className="co-root" ref={containerRef} onMouseMove={onMouseMove}>

            <div className={`co-stage ${isPresenting ? 'co-stage--screen' : ''}`}>
                {/* Cinematic Vignette when sharing */}
                <AnimatePresence>
                    {coState.isScreenSharing && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="co-vignette"
                        />
                    )}
                </AnimatePresence>

                {/* ── Main Stage Container ── */}
                <div className="co-main-stage">
                    {/* Local Camera */}
                    <motion.div
                        layout
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className={`co-media-wrapper ${coState.stageMode === 'camera' ? 'co-media--main' : 'co-media--dock'}`}
                        onClick={coState.stageMode === 'screen' ? swapStage : undefined}
                    >
                        <video ref={cameraVideoRef} autoPlay playsInline muted className="co-video-el" />
                        <div className="co-media-label">You</div>

                        {coState.stageMode === 'camera' && (
                            <div className="co-role-badge">
                                {isHost ? (
                                    <span className="badge-host"><Crown size={9} /> HOST</span>
                                ) : isControlling ? (
                                    <span className="badge-controlling"><Gamepad2 size={9} /> CONTROLLING</span>
                                ) : (
                                    <span className="badge-viewer">VIEW ONLY</span>
                                )}
                            </div>
                        )}
                    </motion.div>

                    {/* Remote Participants */}
                    {Array.from(remotePeers.entries()).map(([peerId, { stream, name }]) => (
                        <motion.div
                            key={peerId}
                            layout
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className={`co-media-wrapper ${coState.stageMode === 'camera' ? 'co-media--main' : 'co-media--dock'}`}
                        >
                            <RemoteVideo stream={stream} />
                            <div className="co-media-label">{name}</div>
                        </motion.div>
                    ))}

                    {/* Screen Wrapper */}
                    <AnimatePresence>
                        {coState.isScreenSharing && (
                            <motion.div
                                layout
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                                className={`co-media-wrapper ${coState.stageMode === 'screen' ? 'co-media--main' : 'co-media--dock'}`}
                                onClick={coState.stageMode === 'camera' ? swapStage : undefined}
                            >
                                <video ref={screenVideoRef} autoPlay playsInline muted={isHost} className="co-video-el" />

                                {coState.stageMode === 'camera' && (
                                    <div className="co-dock-overlay">
                                        <span className="co-dock-label">Presentation</span>
                                        <Minimize2 size={14} />
                                    </div>
                                )}

                                {coState.stageMode === 'screen' && (
                                    <div className="co-present-badge">
                                        <div className="co-pulse-red" />
                                        <span>PRESENTING</span>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Empty state (when no share and mode is camera) */}
                    {!coState.isScreenSharing && coState.stageMode === 'camera' && (
                        <div className="co-empty">
                            <div className="co-empty-orb" />
                            <p className="co-empty-label">Host a session to start the party</p>
                            {(isHost || isControlling) && (
                                <button className="co-share-btn" onClick={startScreenShare}>
                                    <Monitor size={16} /> Share Your Screen
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Overlays (Canvas, Cursors, Chat) - These always sit on top */}
                <canvas
                    ref={canvasRef}
                    className={`co-draw-canvas ${drawMode ? 'co-draw-canvas--active' : ''}`}
                    onMouseDown={onCanvasMouseDown}
                    onMouseMove={onCanvasMouseMove}
                    onMouseUp={onCanvasMouseUp}
                    onMouseLeave={onCanvasMouseUp}
                />

                <div ref={cursorLayerRef} className="co-cursor-layer" />

                <div className="co-floating-chat">
                    {floatingMsgs.map(m => (
                        <div key={m.id} className="co-float-msg" style={{ '--msg-color': m.color } as React.CSSProperties}>
                            <span className="co-float-user">{m.user}</span>
                            <span className="co-float-text">{m.text}</span>
                        </div>
                    ))}
                </div>

                {/* Control status banner */}
                {statusBanner && <div className="co-status-banner">{statusBanner}</div>}

                {/* Control request toast (host only) */}
                {controlRequest && isHost && (
                    <div className="co-toast">
                        <Gamepad2 size={14} />
                        <span><b>{controlRequest.requesterName}</b> wants control</span>
                        <button className="co-toast-approve" onClick={handleGrantControl}><Check size={12} /></button>
                        <button className="co-toast-deny" onClick={handleDenyControl}><X size={12} /></button>
                    </div>
                )}
            </div>

            {/* ── CONTROL BAR ─── */}
            <div className="co-bar">
                {(isHost || isControlling) && (
                    <>
                        <button
                            className={`co-btn ${coState.isScreenSharing ? 'co-btn--active' : ''}`}
                            onClick={coState.isScreenSharing ? stopScreenShare : startScreenShare}
                        >
                            {coState.isScreenSharing ? <MonitorOff size={14} /> : <Monitor size={14} />}
                            <span>{coState.isScreenSharing ? 'Stop Share' : 'Share Screen'}</span>
                        </button>
                        {isHost && coState.controllerId && (
                            <button className="co-btn co-btn--danger" onClick={revokeControl}>
                                <X size={14} /> <span>Revoke Control</span>
                            </button>
                        )}
                        <button className="co-btn co-btn--ghost" onClick={() => clearDraw()}>
                            <Trash2 size={14} />
                        </button>
                    </>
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

                {(isHost || isControlling) && (
                    <>
                        <button
                            className={`co-btn ${drawMode ? 'co-btn--active' : 'co-btn--ghost'}`}
                            onClick={handleToggleDraw}
                        >
                            <Pen size={14} /> <span>Draw</span>
                        </button>
                        {drawMode && (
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
                    </>
                )}
            </div>
        </div>
    )
})

// Helper to safely attach stream to remote video element
function RemoteVideo({ stream }: { stream: MediaStream }) {
    const videoRef = useRef<HTMLVideoElement | null>(null)
    useEffect(() => {
        if (videoRef.current) videoRef.current.srcObject = stream
    }, [stream])
    return <video ref={videoRef} autoPlay playsInline className="co-video-el" />
}

export default CoControl
