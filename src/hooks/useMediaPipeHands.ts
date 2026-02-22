'use client';

import { useEffect, useRef, useState } from 'react';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { detectGesture, getHexColor } from '@/utils/gestureUtils';

interface UseMediaPipeHandsProps {
    videoRef: React.RefObject<HTMLVideoElement>;
    canvasRef: React.RefObject<HTMLCanvasElement>;
    onDraw: (x: number, y: number, color: string) => void;
    onClear: () => void;
}

export function useMediaPipeHands({ videoRef, canvasRef, onDraw, onClear }: UseMediaPipeHandsProps) {
    const [colorIndex, setColorIndex] = useState(0);
    const handLandmarkerRef = useRef<HandLandmarker | null>(null);
    const requestRef = useRef<number>();
    const lastVideoTime = useRef<number>(-1);
    const lastDrawTime = useRef<number>(0);

    useEffect(() => {
        if (typeof window === 'undefined' || !videoRef.current || !canvasRef.current) return;

        let active = true;

        const initializeMediaPipe = async () => {
            try {
                // 1. Initialize modern HandLandmarker
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
                );

                if (!active) return;

                const handLandmarker = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                        delegate: "GPU"
                    },
                    runningMode: "VIDEO",
                    numHands: 1,
                    minHandDetectionConfidence: 0.6,
                    minHandPresenceConfidence: 0.6,
                    minTrackingConfidence: 0.6
                });

                if (!active) {
                    handLandmarker.close();
                    return;
                }

                handLandmarkerRef.current = handLandmarker;

                // 2. Start tracking loop using requestAnimationFrame
                const predictWebcam = () => {
                    if (!videoRef.current || !canvasRef.current || !handLandmarkerRef.current) return;

                    const video = videoRef.current;

                    // Only run inference if there's a new video frame
                    if (video.readyState >= 2 && video.currentTime !== lastVideoTime.current) {
                        lastVideoTime.current = video.currentTime;

                        // Pass current time to MediaPipe
                        const results = handLandmarkerRef.current.detectForVideo(video, performance.now());

                        if (results.landmarks && results.landmarks.length > 0) {
                            const landmarks = results.landmarks[0];
                            const { gesture, newColorIndex, tip } = detectGesture(landmarks, colorIndex);

                            // Handle Color Change
                            if (newColorIndex !== colorIndex && gesture === 'color_change') {
                                setColorIndex(newColorIndex);
                            }

                            // Handle Clear
                            if (gesture === 'clear') {
                                onClear();
                            }

                            // Handle Draw
                            if (gesture === 'draw' && tip) {
                                const now = Date.now();
                                // Throttle to ~60fps (16ms)
                                if (now - lastDrawTime.current > 16) {
                                    const canvas = canvasRef.current;
                                    // MediaPipe X is normalized 0-1, but the camera is physically mirrored for the user.
                                    // We must invert X so it matches where their finger actually is on screen.
                                    const x = (1 - tip.x) * canvas.width;
                                    const y = tip.y * canvas.height;

                                    onDraw(x, y, getHexColor(colorIndex));
                                    lastDrawTime.current = now;
                                }
                            }
                        }
                    }

                    if (active) {
                        requestRef.current = requestAnimationFrame(predictWebcam);
                    }
                };

                // Fire prediction as soon as video is ready
                if (videoRef.current) {
                    if (videoRef.current.readyState >= 2) {
                        predictWebcam();
                    } else {
                        videoRef.current.addEventListener('loadeddata', predictWebcam, { once: true });
                    }
                }

            } catch (err) {
                console.error("Failed to initialize mediapipe tasks-vision:", err);
            }
        };

        initializeMediaPipe();

        return () => {
            active = false;
            // Cleanup request animation frame
            if (requestRef.current) {
                cancelAnimationFrame(requestRef.current);
            }
            // Cleanup mediapipe
            if (handLandmarkerRef.current) {
                handLandmarkerRef.current.close();
            }
        };
    }, [videoRef, canvasRef, colorIndex, onDraw, onClear]);

    return { color: getHexColor(colorIndex) };
}
