import React, { useEffect, useRef, useState } from 'react';
import { useSegmentation } from '@/hooks/useSegmentation';
import { useWebRTCReplaceTrack } from '@/hooks/useWebRTCReplaceTrack';
import { backgroundRenderers } from '@/utils/backgroundRenderer';
import { Wand2 } from 'lucide-react';
import { FilterTray } from './FilterTray';
import { useSocket } from '@/hooks/useSocket';
import { useStore } from '@/store/useStore';

const FILTERS = [
    { id: 'none', name: 'NORMAL' },
    { id: 'darkClub', name: 'CLUB' },
    { id: 'neonGrid', name: 'NEON' },
    { id: 'clouds', name: 'CLOUDS' },
    { id: 'space', name: 'SPACE' },
    { id: 'fire', name: 'FIRE' },
    { id: 'matrix', name: 'MATRIX' },
    { id: 'spotlight', name: 'SPOT' },
    { id: 'beach', name: 'BEACH' },
    { id: 'liquid', name: 'LIQUID' },
    { id: 'disco', name: 'DISCO' },
];

interface VideoFilterProcessorProps {
    displayVideoRef: React.RefObject<HTMLVideoElement>;
    peerConnectionRef: React.RefObject<RTCPeerConnection | null>;
    peerId?: string | null;
}

export const VideoFilterProcessor: React.FC<VideoFilterProcessorProps> = ({
    displayVideoRef,
    peerConnectionRef,
    peerId
}) => {
    const { socket } = useSocket();
    const { roomId } = useStore();
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [activeFilterId, setActiveFilterId] = useState('none');
    const activeFilterRef = useRef('none');

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rawVideoRef = useRef<HTMLVideoElement | null>(null);
    const { isReady, setOnResults, sendFrame } = useSegmentation();
    const { replaceVideoTrack } = useWebRTCReplaceTrack(peerConnectionRef);

    const isRemote = peerId !== undefined;

    // 1. Sync Filter State
    useEffect(() => {
        activeFilterRef.current = activeFilterId;
        if (!isRemote && socket && roomId) {
            socket.emit('set_camera_filter', { filterId: activeFilterId, roomKey: roomId });
        }
    }, [activeFilterId, isRemote, socket, roomId]);

    useEffect(() => {
        if (!socket || !isRemote) return;
        const handleFilterChange = (data: { userId: string, filterId: string }) => {
            if (data.userId === peerId) setActiveFilterId(data.filterId);
        };
        socket.on('set_camera_filter', handleFilterChange);
        return () => { socket.off('set_camera_filter', handleFilterChange); };
    }, [socket, peerId, isRemote]);

    // 2. Main Render Pipeline
    useEffect(() => {
        if (isRemote) return; // Only process local video

        let running = true;
        let animationFrameId: number;

        // Create HIDDEN raw video element
        const rawVideo = document.createElement('video');
        rawVideo.setAttribute('autoplay', '');
        rawVideo.setAttribute('playsinline', '');
        rawVideo.style.position = 'absolute';
        rawVideo.style.opacity = '0';
        rawVideo.style.pointerEvents = 'none';
        rawVideo.style.width = '1px';
        rawVideo.style.height = '1px';
        document.body.appendChild(rawVideo);
        rawVideoRef.current = rawVideo;

        // Get Camera Stream
        navigator.mediaDevices.getUserMedia({ video: true, audio: false })
            .then(stream => {
                if (!running) return;
                rawVideo.srcObject = stream;
            })
            .catch(console.error);

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        // Capture Stream from Canvas
        const canvasStream = (canvas as any).captureStream(30);

        // SYNC: Local user sees the CANVAS as their preview
        if (displayVideoRef.current) {
            displayVideoRef.current.srcObject = canvasStream;
        }

        // SYNC: Replace WebRTC track with filtered stream
        replaceVideoTrack(canvasStream);

        let latestResults: any = null;
        setOnResults(results => { latestResults = results; });

        const maskCanvas = document.createElement('canvas');
        const maskCtx = maskCanvas.getContext('2d');
        const personCanvas = document.createElement('canvas');
        const personCtx = personCanvas.getContext('2d');

        const processFrame = async () => {
            if (!running) return;

            if (rawVideo.readyState >= 2) {
                // Resize sync
                if (canvas.width !== rawVideo.videoWidth) {
                    canvas.width = rawVideo.videoWidth;
                    canvas.height = rawVideo.videoHeight;
                    maskCanvas.width = canvas.width;
                    maskCanvas.height = canvas.height;
                    personCanvas.width = canvas.width;
                    personCanvas.height = canvas.height;
                }

                const width = canvas.width;
                const height = canvas.height;
                const time = performance.now();

                // 1. CLEAR main canvas
                ctx.clearRect(0, 0, width, height);

                if (activeFilterRef.current === 'none') {
                    ctx.drawImage(rawVideo, 0, 0, width, height);
                } else {
                    await sendFrame(rawVideo);

                    if (latestResults) {
                        // 2. DRAW ANIMATED BACKGROUND FIRST
                        const renderer = backgroundRenderers[activeFilterRef.current];
                        if (renderer) {
                            renderer(ctx, width, height, time);
                        } else {
                            ctx.fillStyle = '#000';
                            ctx.fillRect(0, 0, width, height);
                        }

                        // 3. MASK PREPROCESSING
                        if (maskCtx) {
                            maskCtx.clearRect(0, 0, width, height);
                            maskCtx.filter = "blur(6px)";
                            maskCtx.drawImage(latestResults.segmentationMask, 0, 0, width, height);
                        }

                        // 4. CUT OUT THE PERSON ON BUFFER
                        if (personCtx) {
                            personCtx.clearRect(0, 0, width, height);
                            personCtx.drawImage(rawVideo, 0, 0, width, height);
                            personCtx.globalCompositeOperation = "destination-in";
                            personCtx.drawImage(maskCanvas, 0, 0, width, height);
                            personCtx.globalCompositeOperation = "source-over";
                        }

                        // 5. OVERLAY PERSON ON TOP OF BACKGROUND
                        ctx.drawImage(personCanvas, 0, 0, width, height);
                    } else {
                        ctx.drawImage(rawVideo, 0, 0, width, height);
                    }
                }
            }
            animationFrameId = requestAnimationFrame(processFrame);
        };

        requestAnimationFrame(processFrame);

        return () => {
            running = false;
            cancelAnimationFrame(animationFrameId);
            if (rawVideo.srcObject) {
                (rawVideo.srcObject as MediaStream).getTracks().forEach(t => t.stop());
            }
            document.body.removeChild(rawVideo);
        };
    }, [isReady, isRemote, setOnResults, sendFrame, displayVideoRef]);

    return (
        <>
            {/* The canvas is VISUALLY hidden but technically active for captureStream */}
            {/* NO: Architecture says local user SHOULD see the canvas output. */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {!isRemote && (
                <>
                    <div className="absolute top-4 right-24 z-30">
                        <button
                            onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                            className={`w-8 h-8 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg border transition-all duration-300 ${isFiltersOpen || activeFilterId !== 'none'
                                ? 'bg-gradient-to-br from-fuchsia-500 to-indigo-500 border-white/20 text-white shadow-[0_0_15px_rgba(217,70,239,0.5)] scale-110'
                                : 'bg-black/40 border-white/10 text-white/90 hover:bg-black/60 hover:scale-105'
                                }`}
                        >
                            <Wand2 size={14} className={isFiltersOpen ? 'animate-pulse' : ''} />
                        </button>
                    </div>

                    <FilterTray
                        filters={FILTERS}
                        activeFilterId={activeFilterId}
                        isOpen={isFiltersOpen}
                        onSelect={setActiveFilterId}
                        onClose={() => setIsFiltersOpen(false)}
                    />
                </>
            )}
        </>
    );
};
