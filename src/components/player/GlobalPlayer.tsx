'use client'

import { useStore } from '@/store/useStore'
import { motion } from 'framer-motion'
import YouTube, { YouTubePlayer } from 'react-youtube'
import { useState, useRef, useEffect } from 'react'
import {
    Play, Pause, SkipBack, SkipForward, Repeat, Shuffle,
    Volume2, Maximize2, ListMusic
} from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { useSocket } from '@/hooks/useSocket'

export default function GlobalPlayer() {
    const { currentTrack, setCurrentTrack, isPlaying, setIsPlaying, volume, setVolume, searchResults, isVideoVisible, setIsVideoVisible } = useStore()
    const { syncWithRoom } = useSocket()

    const playerRef = useRef<YouTubePlayer | null>(null)
    const timerRef = useRef<NodeJS.Timeout | null>(null)
    const [localTime, setLocalTime] = useState(0)
    const [localDuration, setLocalDuration] = useState(0)
    const [isDragging, setIsDragging] = useState(false)

    // Sync play/pause to youtube state when changed from outside (like grid)
    useEffect(() => {
        if (!playerRef.current) return
        if (isPlaying) {
            playerRef.current.playVideo()
        } else {
            playerRef.current.pauseVideo()
        }
    }, [isPlaying, currentTrack?.id]) // rerun when track changes to ensure it plays

    // Set Volume
    useEffect(() => {
        if (playerRef.current) {
            playerRef.current.setVolume(volume)
        }
    }, [volume])

    // Progress Loop
    useEffect(() => {
        if (isPlaying && !isDragging) {
            timerRef.current = setInterval(() => {
                if (playerRef.current && playerRef.current.getCurrentTime) {
                    setLocalTime(playerRef.current.getCurrentTime())
                }
            }, 1000)
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [isPlaying, isDragging])

    const handleReady = (event: { target: YouTubePlayer }) => {
        playerRef.current = event.target
        event.target.setVolume(volume)
        if (isPlaying) event.target.playVideo()
    }

    const handleStateChange = (event: { target: YouTubePlayer, data: number }) => {
        // data === 1 means playing, 2 means paused
        if (event.data === 1) {
            setLocalDuration(event.target.getDuration())
            if (!isPlaying) setIsPlaying(true)
        } else if (event.data === 2) {
            if (isPlaying) setIsPlaying(false)
        } else if (event.data === 0) {
            // ended
            handleNext()
        }
    }

    const formatTime = (sec: number) => {
        if (!sec || isNaN(sec)) return "0:00"
        const m = Math.floor(sec / 60)
        const s = Math.floor(sec % 60).toString().padStart(2, '0')
        return `${m}:${s}`
    }

    const handleSkip = (dir: 1 | -1) => {
        if (!currentTrack || searchResults.length === 0) return
        const idx = searchResults.findIndex(s => s.id === currentTrack.id)
        if (idx === -1) return

        let nextIdx = idx + dir
        if (nextIdx < 0) nextIdx = searchResults.length - 1
        if (nextIdx >= searchResults.length) nextIdx = 0

        setCurrentTrack(searchResults[nextIdx])
        setIsPlaying(true)
        setLocalTime(0)
        syncWithRoom({ songData: searchResults[nextIdx], isPlaying: true, currentTime: 0 })
    }

    const handlePrev = () => {
        if (localTime > 3) {
            // Restart current song
            playerRef.current?.seekTo(0)
            setLocalTime(0)
        } else {
            handleSkip(-1)
        }
    }

    const handleNext = () => handleSkip(1)

    const handleSeek = (val: number[]) => {
        const time = val[0]
        setLocalTime(time)
        playerRef.current?.seekTo(time, true)
        syncWithRoom({ currentTime: time })
    }

    const togglePlay = () => {
        const next = !isPlaying
        setIsPlaying(next)
        syncWithRoom({ isPlaying: next })
    }

    if (!currentTrack) {
        return (
            <div className="flex h-full items-center justify-between px-8 bg-white/40">
                <div className="flex items-center gap-4 w-[300px] opacity-40">
                    <div className="w-14 h-14 bg-slate-200 rounded-2xl neu-inset" />
                    <div className="flex flex-col gap-1">
                        <div className="h-4 w-32 bg-slate-200 rounded-md" />
                        <div className="h-3 w-20 bg-slate-100 rounded-md" />
                    </div>
                </div>
                <div className="text-slate-400 font-medium tracking-widest text-[11px] uppercase">
                    Select a vibe to start
                </div>
                <div className="flex items-center gap-2 w-28 group justify-end">
                    <Volume2 size={18} className="text-slate-400 group-hover:text-slate-600 transition" />
                    <Slider
                        value={[volume]}
                        onValueChange={v => setVolume(v[0])}
                        max={100} step={1}
                        className="mt-0.5 opacity-50 hover:opacity-100 transition"
                    />
                </div>
            </div>
        )
    }

    return (
        <div className="flex h-full items-center justify-between px-8 bg-transparent">

            {/* 1. Track Info (Left) */}
            <div className="flex items-center gap-4 w-[300px]">
                <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-[0_8px_16px_rgba(0,0,0,0.1)] border border-slate-100/50 shrink-0">
                    <img src={currentTrack.cover} alt="art" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col truncate">
                    <span className="font-bold text-[14px] text-slate-800 truncate">{currentTrack.title}</span>
                    <span className="text-[12px] text-slate-500 font-medium truncate">{currentTrack.artist}</span>
                </div>
            </div>

            {/* 2. Main Playback Controls (Center) */}
            <div className="flex flex-col items-center gap-2 flex-1 max-w-[600px] px-8">

                {/* Buttons */}
                <div className="flex items-center gap-6">
                    <button className="text-slate-400 hover:text-slate-700 transition">
                        <Shuffle size={18} strokeWidth={2.5} />
                    </button>

                    <button onClick={handlePrev} className="text-slate-600 hover:text-slate-900 transition">
                        <SkipBack fill="currentColor" size={20} />
                    </button>

                    <button
                        onClick={togglePlay}
                        className="w-12 h-12 bg-slate-900 text-white rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-[0_10px_20px_rgba(15,23,42,0.2)]"
                    >
                        {isPlaying ? <Pause fill="currentColor" size={20} /> : <Play fill="currentColor" size={20} className="ml-1" />}
                    </button>

                    <button onClick={handleNext} className="text-slate-600 hover:text-slate-900 transition">
                        <SkipForward fill="currentColor" size={20} />
                    </button>

                    <button className="text-slate-400 hover:text-slate-700 transition">
                        <Repeat size={18} strokeWidth={2.5} />
                    </button>
                </div>

                {/* Progress Bar Area */}
                <div className="flex items-center w-full gap-3 text-[11px] font-bold text-slate-400">
                    <span className="w-8 text-right">{formatTime(localTime)}</span>

                    <div className="flex-1 px-1">
                        <Slider
                            value={[localTime]}
                            onValueChange={(v) => {
                                setIsDragging(true)
                                setLocalTime(v[0])
                            }}
                            onValueCommit={(v) => {
                                setIsDragging(false)
                                handleSeek(v)
                            }}
                            max={localDuration || 100}
                            step={1}
                            className="w-full"
                        />
                    </div>

                    <span className="w-8 text-left">{formatTime(localDuration)}</span>
                </div>
            </div>

            {/* 3. Extra Controls (Right) */}
            <div className="flex items-center gap-4 w-[300px] justify-end">
                <button className="text-slate-400 hover:text-slate-600 transition">
                    <ListMusic size={18} strokeWidth={2.5} />
                </button>

                <div className="flex items-center gap-2 w-28 group">
                    <Volume2 size={18} className="text-slate-400 group-hover:text-slate-600 transition" />
                    <Slider
                        value={[volume]}
                        onValueChange={v => setVolume(v[0])}
                        max={100} step={1}
                        className="mt-0.5 opacity-50 hover:opacity-100 transition"
                    />
                </div>

                <button
                    onClick={() => setIsVideoVisible(!isVideoVisible)}
                    className={`transition ml-2 hover:scale-110 active:scale-95 ${isVideoVisible ? 'text-blue-500' : 'text-slate-400 hover:text-slate-600'}`}
                >
                    <Maximize2 size={16} strokeWidth={2.5} />
                </button>
            </div>

            {/* Floating Video Player */}
            {currentTrack?.videoId && (
                <div className={`${isVideoVisible ? 'fixed bottom-24 right-96 w-[400px] aspect-video rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.3)] border border-slate-200/50 z-[100] bg-slate-900' : 'hidden'}`}>
                    <YouTube
                        videoId={currentTrack.videoId}
                        opts={{ width: '100%', height: '100%', playerVars: { autoplay: 1, controls: 0, disablekb: 1 } }}
                        onReady={handleReady}
                        onStateChange={handleStateChange}
                        className="w-full h-full pointer-events-auto"
                    />

                    {/* Drag Handle Top Overlay */}
                    <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-black/60 to-transparent pointer-events-none z-10 flex items-start justify-center pt-1.5">
                        <div className="w-12 h-1 bg-white/30 rounded-full" />
                    </div>
                </div>
            )}
        </div>
    )
}
