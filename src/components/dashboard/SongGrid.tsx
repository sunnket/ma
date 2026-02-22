'use client'

import { useStore } from '@/store/useStore'
import { MOCK_SONGS } from '@/lib/mockData'
import { motion } from 'framer-motion'
import { Disc3 } from 'lucide-react'
import { useSocket } from '@/hooks/useSocket'

export default function SongGrid() {
    const { currentTrack, setCurrentTrack, setIsPlaying, searchResults } = useStore()
    const { syncWithRoom } = useSocket()

    const handlePlay = (song: typeof searchResults[0]) => {
        setCurrentTrack(song)
        setIsPlaying(true)
        syncWithRoom({ songData: song, isPlaying: true, currentTime: 0 })
    }

    return (
        <div className="flex flex-col gap-4 mt-8">
            <h2 className="text-sm font-bold tracking-tight text-slate-800 ml-1">Song List</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pr-4">
                {searchResults.length === 0 ? (
                    <div className="text-slate-400 text-sm py-4 px-2 col-span-4 flex items-center gap-2">
                        Loading fresh curated songs... <span className="animate-pulse">♪</span>
                    </div>
                ) : searchResults.map((song) => {
                    const isActive = currentTrack?.id === song.id

                    return (
                        <motion.div
                            key={song.id}
                            whileHover={{ y: -4 }}
                            onClick={() => handlePlay(song)}
                            className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all duration-300 ${isActive
                                ? 'bg-white shadow-[0_10px_30px_rgba(168,85,247,0.15)] border-primary/20 scale-[1.02]'
                                : 'neu-card hover:border-slate-200'
                                }`}
                        >
                            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 shadow-sm">
                                <img src={song.cover} alt="art" className="w-full h-full object-cover" />
                            </div>

                            <div className="flex flex-col overflow-hidden min-w-0 pr-2">
                                <span className={`text-[13px] font-bold truncate ${isActive ? 'text-primary' : 'text-slate-900'}`}>
                                    {song.title}
                                </span>
                                <span className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                                    {song.artist}
                                </span>
                            </div>

                            {isActive && (
                                <div className="ml-auto mr-2 shrink-0">
                                    <div className="flex gap-0.5 items-end h-3">
                                        {[...Array(3)].map((_, i) => (
                                            <motion.div
                                                key={i}
                                                animate={{ height: ['20%', '100%', '20%'] }}
                                                transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                                                className="w-1 bg-primary rounded-full"
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )
                })}
            </div>
        </div>
    )
}
