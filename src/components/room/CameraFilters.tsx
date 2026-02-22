import React, { useEffect, useRef, useState } from 'react';
import { useSelfieSegmentation } from '@/hooks/useSelfieSegmentation';
import { WebGLVideoProcessor } from '@/utils/WebGLVideoProcessor';
import { FilterThumbnail } from './FilterThumbnail';
import { Wand2, X } from 'lucide-react';

import { shadowBodyShader } from './filters/shadowBody.glsl';
import { neonGlowShader } from './filters/neonGlow.glsl';
import { rgbShiftShader } from './filters/rgbShift.glsl';
import { hologramShader } from './filters/hologram.glsl';
import { spotlightShader } from './filters/spotlight.glsl';

const FILTERS = [
    { id: 'none', label: 'Normal', code: '', icon: 'NORM' },
    { id: 'shadowBody', label: 'Shadow', code: shadowBodyShader, icon: 'SHDW' },
    { id: 'neonGlow', label: 'Neon', code: neonGlowShader, icon: 'NEON' },
    { id: 'rgbShift', label: 'RGB', code: rgbShiftShader, icon: 'RGB' },
    { id: 'hologram', label: 'Holo', code: hologramShader, icon: 'HOLO' },
    { id: 'spotlight', label: 'Spot', code: spotlightShader, icon: 'SPOT' }
];

interface CameraFiltersProps {
    videoRef: React.RefObject<HTMLVideoElement>;
}

export const CameraFilters: React.FC<CameraFiltersProps> = ({ videoRef }) => {
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [activeFilterId, setActiveFilterId] = useState('none');

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const glProcessorRef = useRef<WebGLVideoProcessor | null>(null);
    const requestRef = useRef<number>();

    // MediaPipe Segmentation Hook
    const { isReady: isSegmenterReady, segmentFrame } = useSelfieSegmentation(videoRef);

    // Initialize WebGL Processor
    useEffect(() => {
        if (!canvasRef.current) return;
        glProcessorRef.current = new WebGLVideoProcessor(canvasRef.current);

        return () => {
            if (glProcessorRef.current) {
                glProcessorRef.current.destroy();
                glProcessorRef.current = null;
            }
        };
    }, []);

    // Handle Animation Loop
    useEffect(() => {
        if (!videoRef.current || !canvasRef.current || !glProcessorRef.current) return;

        const video = videoRef.current;
        const glProcessor = glProcessorRef.current;

        const renderLoop = () => {
            // Only process if a filter is active
            if (activeFilterId !== 'none' && video.readyState >= 2) {
                const mask = segmentFrame(performance.now());
                if (mask) {
                    glProcessor.render(video, mask.getAsUint8Array(), mask.width, mask.height);
                } else {
                    glProcessor.render(video, null, video.videoWidth || 640, video.videoHeight || 480);
                }
            }

            requestRef.current = requestAnimationFrame(renderLoop);
        };

        requestRef.current = requestAnimationFrame(renderLoop);

        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [activeFilterId, segmentFrame]);

    // Handle Filter Change
    useEffect(() => {
        if (!glProcessorRef.current) return;

        if (activeFilterId === 'none') {
            // Clear canvas when no filter is applied
            const gl = canvasRef.current?.getContext('webgl');
            if (gl) {
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT);
            }
        } else {
            const filter = FILTERS.find(f => f.id === activeFilterId);
            if (filter && filter.code) {
                glProcessorRef.current.setShader(filter.code);
            }
        }
    }, [activeFilterId]);

    // Match canvas size to video size
    useEffect(() => {
        const resizeCanvas = () => {
            if (videoRef.current && canvasRef.current) {
                canvasRef.current.width = videoRef.current.clientWidth;
                canvasRef.current.height = videoRef.current.clientHeight;
            }
        };

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        // Observe video size changes
        const observer = new ResizeObserver(resizeCanvas);
        if (videoRef.current) observer.observe(videoRef.current);

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            observer.disconnect();
        };
    }, [videoRef]);

    return (
        <>
            {/* Render Canvas directly over the video */}
            <canvas
                ref={canvasRef}
                className={`absolute inset-0 z-10 w-full h-full object-cover pointer-events-none transition-opacity duration-300 ${activeFilterId === 'none' ? 'opacity-0' : 'opacity-100'
                    }`}
            />

            {/* Filter Toggle Button */}
            <div className="absolute top-4 right-4 z-30 flex gap-2">
                <button
                    onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                    className={`w-8 h-8 backdrop-blur rounded-full flex items-center justify-center shadow-lg border transition-all duration-300 ${isFiltersOpen || activeFilterId !== 'none'
                        ? 'bg-fuchsia-500/90 border-fuchsia-400 text-white shadow-[0_0_15px_rgba(217,70,239,0.5)] scale-110'
                        : 'bg-black/40 border-white/10 text-white/90 hover:bg-black/60'
                        }`}
                    title="Party Filters"
                >
                    <Wand2 size={14} className={isFiltersOpen ? 'animate-pulse' : ''} />
                </button>
            </div>

            {/* Filter Tray (Glassmorphism) */}
            <div
                className={`absolute bottom-16 left-4 right-4 z-30 flex items-center gap-4 overflow-x-auto py-4 px-6 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 shadow-2xl transition-all duration-500 ease-out transform origin-bottom ${isFiltersOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-8 opacity-0 scale-95 pointer-events-none'
                    }`}
            >
                {FILTERS.map((filter) => (
                    <FilterThumbnail
                        key={filter.id}
                        name={filter.icon}
                        label={filter.label}
                        isActive={activeFilterId === filter.id}
                        onClick={() => setActiveFilterId(filter.id)}
                    />
                ))}
            </div>

            {/* Close tray overlay area to catch outside clicks */}
            {isFiltersOpen && (
                <div
                    className="absolute inset-0 z-20"
                    onClick={() => setIsFiltersOpen(false)}
                />
            )}
        </>
    );
};
