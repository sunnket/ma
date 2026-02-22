'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useStore } from '@/store/useStore';
import { useMediaPipeHands } from '@/hooks/useMediaPipeHands';
import { Stroke, updateStrokesPhysics, drawStrokes } from '@/utils/physicsUtils';

interface GestureDrawingOverlayProps {
    videoRef: React.RefObject<HTMLVideoElement>;
    isLocal?: boolean;
}

export default function GestureDrawingOverlay({ videoRef, isLocal = false }: GestureDrawingOverlayProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { socket } = useSocket();
    const { roomId } = useStore();

    // Store local and remote strokes
    const [localStrokes, setLocalStrokes] = useState<Stroke[]>([]);
    const [remoteStrokes, setRemoteStrokes] = useState<Stroke[]>([]);

    // Use refs for the animation loop to avoid dependency cycles
    const localStrokesRef = useRef<Stroke[]>([]);
    const remoteStrokesRef = useRef<Stroke[]>([]);

    // Sync state down to refs
    useEffect(() => { localStrokesRef.current = localStrokes; }, [localStrokes]);
    useEffect(() => { remoteStrokesRef.current = remoteStrokes; }, [remoteStrokes]);

    // Handle incoming drawing data (only on remote overlay)
    useEffect(() => {
        if (isLocal || !socket) return;

        const handleRemoteDraw = (data: any) => {
            if (data.type === 'draw') {
                const newStroke: Stroke = {
                    id: data.id,
                    points: [{ x: data.x, y: data.y }],
                    color: data.color,
                    createdAt: data.timestamp,
                    state: 'static',
                    vx: 0,
                    vy: 0,
                    opacity: 1,
                    isRemote: true
                };

                // Group points if it's the same continuous stroke ID
                setRemoteStrokes(prev => {
                    const existing = prev.find(s => s.id === data.id);
                    if (existing) {
                        return prev.map(s => s.id === data.id
                            ? { ...s, points: [...s.points, { x: data.x, y: data.y }] }
                            : s
                        );
                    }
                    return [...prev, newStroke];
                });
            } else if (data.type === 'clear') {
                setRemoteStrokes([]);
            }
        };

        socket.on('gesture_draw', handleRemoteDraw);
        return () => {
            socket.off('gesture_draw', handleRemoteDraw);
        };
    }, [socket, isLocal]);

    // MediaPipe callbacks (only for local video)
    const currentStrokeId = useRef<string>(Date.now().toString());
    const lastPointTime = useRef<number>(0);

    const onDraw = (x: number, y: number, color: string) => {
        if (!isLocal) return;

        const now = Date.now();
        // If it's been > 300ms since the last point, consider it a new stroke
        if (now - lastPointTime.current > 300) {
            currentStrokeId.current = now.toString();
        }
        lastPointTime.current = now;

        const id = currentStrokeId.current;

        setLocalStrokes(prev => {
            const existing = prev.find(s => s.id === id);
            if (existing) {
                return prev.map(s => s.id === id ? { ...s, points: [...s.points, { x, y }] } : s);
            }
            return [...prev, {
                id,
                points: [{ x, y }],
                color,
                createdAt: now,
                state: 'static',
                vx: 0,
                vy: 0,
                opacity: 1
            }];
        });

        // Send to remote peer
        if (socket && roomId) {
            socket.emit('gesture_draw', {
                roomKey: roomId,
                data: {
                    type: 'draw',
                    x,
                    y,
                    color,
                    id,
                    timestamp: now
                }
            });
        }
    };

    const onClear = () => {
        if (!isLocal) return;
        setLocalStrokes([]);
        if (socket && roomId) {
            socket.emit('gesture_draw', { roomKey: roomId, data: { type: 'clear' } });
        }
    };

    // Initialize MediaPipe tracking only if this is the local video overlay
    useMediaPipeHands(isLocal ? {
        videoRef,
        canvasRef,
        onDraw,
        onClear
    } : {
        videoRef: { current: null }, // Dummy ref for remote 
        canvasRef: { current: null },
        onDraw: () => { },
        onClear: () => { }
    });

    // 60fps Animation Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;

        const render = () => {
            const now = Date.now();

            // Match canvas size to video layout size
            if (videoRef.current) {
                canvas.width = videoRef.current.clientWidth;
                canvas.height = videoRef.current.clientHeight;
            }

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Update physics & cull dead strokes
            const activeStrokes = isLocal
                ? updateStrokesPhysics(localStrokesRef.current, now)
                : updateStrokesPhysics(remoteStrokesRef.current, now);

            if (isLocal) {
                if (activeStrokes.length !== localStrokesRef.current.length) setLocalStrokes(activeStrokes);
            } else {
                if (activeStrokes.length !== remoteStrokesRef.current.length) setRemoteStrokes(activeStrokes);
            }

            // Render
            drawStrokes(ctx, activeStrokes);

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => cancelAnimationFrame(animationFrameId);
    }, [isLocal, videoRef]);

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 pointer-events-none z-[100]"
        />
    );
}
