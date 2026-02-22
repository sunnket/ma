import React, { useEffect, useRef, useState } from 'react';
import { useSegmentation } from '@/hooks/useSegmentation';
import { FilterTray } from './FilterTray';
import { backgroundRenderers } from '@/utils/backgroundRenderer';
import { Wand2 } from 'lucide-react';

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

interface CameraBackgroundFiltersProps {
    videoRef: React.RefObject<HTMLVideoElement>;
    peerId?: string | null; // If provided, this is a remote peer
}

export const CameraBackgroundFilters: React.FC<CameraBackgroundFiltersProps> = ({ videoRef, peerId }) => {
    const { socket } = useSocket();
    const { roomId } = useStore();
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [activeFilterId, setActiveFilterId] = useState('none');

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const personCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const activeFilterRef = useRef(activeFilterId);

    const { isReady, segmentFrame } = useSegmentation();

    // Explicitly determine if this instance is for a remote peer
    const isRemote = peerId !== undefined;

    // Listen for peer filter changes or broadcast local filter
    useEffect(() => {
        if (!socket || !isRemote) return;

        // REMOTE PEER LOGIC: Listen for their filter updates
        const handleFilterChange = (data: { userId: string, filterId: string }) => {
            if (data.userId === peerId) {
                setActiveFilterId(data.filterId);
            }
        };
        socket.on('set_camera_filter', handleFilterChange);
        return () => { socket.off('set_camera_filter', handleFilterChange); };
    }, [socket, peerId, isRemote]);

    // Update internal ref and broadcast if local
    useEffect(() => {
        activeFilterRef.current = activeFilterId;

        // If local and socket ready, broadcast the change
        if (!isRemote && socket && roomId) {
            socket.emit('set_camera_filter', { filterId: activeFilterId, roomKey: roomId });
        }

        if (videoRef.current) {
            videoRef.current.style.opacity = activeFilterId === 'none' ? '1' : '0.01';
            videoRef.current.style.transition = 'opacity 0.3s';
        }
    }, [activeFilterId, videoRef, isRemote, socket, roomId]);

    useEffect(() => {
        personCanvasRef.current = document.createElement('canvas');
        maskCanvasRef.current = document.createElement('canvas');
    }, []);

    useEffect(() => {
        let running = true;
        const mainCanvas = canvasRef.current;
        if (!mainCanvas) return;
        const mainCtx = mainCanvas.getContext('2d', { alpha: false });
        if (!mainCtx) return;

        const loop = () => {
            if (!running) return;

            if (activeFilterRef.current !== 'none' && videoRef.current) {
                const video = videoRef.current;
                const width = mainCanvas.width;
                const height = mainCanvas.height;
                const time = performance.now();

                // 1. Draw BACKGROUND first
                const bgRenderer = backgroundRenderers[activeFilterRef.current];
                if (bgRenderer) {
                    bgRenderer(mainCtx, width, height, time);
                } else {
                    mainCtx.fillStyle = '#000';
                    mainCtx.fillRect(0, 0, width, height);
                }

                // 2. Save canvas state
                mainCtx.save();

                const mask = segmentFrame(video);

                if (mask && personCanvasRef.current && maskCanvasRef.current) {
                    const mCanvas = maskCanvasRef.current;
                    const pCanvas = personCanvasRef.current;

                    if (mCanvas.width !== mask.width) {
                        mCanvas.width = mask.width;
                        mCanvas.height = mask.height;
                        pCanvas.width = width;
                        pCanvas.height = height;
                    }

                    const mCtx = mCanvas.getContext('2d');
                    if (mCtx) {
                        const maskArray = mask.getAsUint8Array();
                        const imageData = mCtx.createImageData(mask.width, mask.height);
                        for (let i = 0; i < maskArray.length; i++) {
                            const val = maskArray[i] > 0 ? 255 : 0;
                            const idx = i * 4;
                            imageData.data[idx] = 255;
                            imageData.data[idx + 1] = 255;
                            imageData.data[idx + 2] = 255;
                            imageData.data[idx + 3] = val; // Set alpha based on segmentation
                        }
                        mCtx.putImageData(imageData, 0, 0);
                    }

                    const pCtx = pCanvas.getContext('2d');
                    if (pCtx) {
                        pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
                        pCtx.drawImage(video, 0, 0, pCanvas.width, pCanvas.height);
                        pCtx.globalCompositeOperation = 'destination-in';
                        pCtx.drawImage(mCanvas, 0, 0, pCanvas.width, pCanvas.height);
                        pCtx.globalCompositeOperation = 'source-over';
                    }

                    // Overlay total result
                    mainCtx.drawImage(pCanvas, 0, 0, width, height);
                }

                // 3. Restore canvas
                mainCtx.restore();
            }

            requestAnimationFrame(loop);
        };

        requestAnimationFrame(loop);
        return () => { running = false; };
    }, [isReady, videoRef, segmentFrame]);

    useEffect(() => {
        const resize = () => {
            if (videoRef.current && canvasRef.current) {
                canvasRef.current.width = videoRef.current.clientWidth || 640;
                canvasRef.current.height = videoRef.current.clientHeight || 360;
            }
        };
        const obs = new ResizeObserver(resize);
        if (videoRef.current) obs.observe(videoRef.current);
        window.addEventListener('resize', resize);
        return () => {
            window.removeEventListener('resize', resize);
            obs.disconnect();
        };
    }, [videoRef]);

    return (
        <>
            <canvas
                ref={canvasRef}
                className={`absolute inset-0 z-10 w-full h-full object-cover pointer-events-none transition-opacity duration-300 ${activeFilterId === 'none' ? 'opacity-0' : 'opacity-100'
                    }`}
            />

            {/* ONLY show Filter controls for the local user */}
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
                        onSelect={(id) => {
                            setActiveFilterId(id);
                            setIsFiltersOpen(false);
                        }}
                        onClose={() => setIsFiltersOpen(false)}
                    />
                </>
            )}
        </>
    );
};
