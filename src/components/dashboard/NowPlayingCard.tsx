'use client'

import { useStore } from '@/store/useStore'
import { motion } from 'framer-motion'
import { Disc3 } from 'lucide-react'

export default function NowPlayingCard() {
    const { currentTrack, isPlaying } = useStore()

    if (!currentTrack) {
        return (
            <div className="w-full h-40 neu-card flex flex-col items-center justify-center text-slate-400 gap-3 border-dashed border-2 bg-transparent shadow-none">
                <Disc3 size={32} className="opacity-50" />
                <span className="text-sm font-semibold tracking-wide">Select a song from the library</span>
            </div>
        )
    }

    return (
        <div className="w-full h-44 bg-white rounded-3xl p-6 flex flex-row items-center gap-8 relative overflow-hidden transition-all shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-100">

            {/* 1. Large Circular/Square Art */}
            <div className="h-32 w-32 shrink-0 rounded-2xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.1)] relative border border-slate-200/50">
                <img src={currentTrack.cover} alt="Now Playing" className="h-full w-full object-cover" />
            </div>

            {/* 2. Track Data */}
            <div className="flex flex-col z-10">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">
                    Now Playing
                </span>
                <h2 className="text-4xl font-extrabold text-slate-800 tracking-tight leading-tight">
                    {currentTrack.title}
                </h2>
                <span className="text-lg font-medium text-slate-500 mt-1">
                    {currentTrack.artist}
                </span>
            </div>

            {/* 3. Audio Waveform UI (Visual Only) */}
            <div className="ml-auto opacity-30 h-20 flex items-center pr-10 z-10 pointer-events-none">
                <div className="flex items-center gap-1.5 h-full">
                    {[...Array(40)].map((_, i) => {
                        // Generate random base heights to look like an audio wave
                        const baseHeight = 20 + Math.random() * 60
                        return (
                            <motion.div
                                key={i}
                                className="w-1.5 bg-slate-400 rounded-full"
                                animate={isPlaying ? {
                                    height: [`${baseHeight}%`, `${Math.random() * 100}%`, `${baseHeight}%`]
                                } : { height: `${baseHeight}%` }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 0.8 + Math.random() * 0.5,
                                    delay: Math.random() * 0.5
                                }}
                            />
                        )
                    })}
                </div>
            </div>

            {/* Subtle background glow based on primary color setup */}
            <div className="absolute top-0 right-0 bottom-0 w-1/2 bg-gradient-to-l from-slate-100/50 to-transparent pointer-events-none" />
        </div>
    )
}
