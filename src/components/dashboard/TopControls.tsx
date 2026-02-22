'use client'

import { useStore } from '@/store/useStore'
import { Plus, Users, LogIn, Search, Loader2, Copy } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useSocket } from '@/hooks/useSocket'
import { searchYouTube } from '@/lib/youtubeService'

export default function TopControls() {
    const { roomId, isHost, setSearchResults } = useStore()
    const { createRoom, joinRoom } = useSocket()
    const [joinKey, setJoinKey] = useState('')

    // Search
    const [searchQuery, setSearchQuery] = useState('')
    const [isSearching, setIsSearching] = useState(false)

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!searchQuery.trim()) return
        setIsSearching(true)
        try {
            const res = await searchYouTube(searchQuery)
            if (res.songs && res.songs.length > 0) {
                setSearchResults(res.songs)
            } else {
                toast.error('No songs found.')
            }
        } catch (e) {
            toast.error('Search failed.')
        }
        setIsSearching(false)
    }

    const handleJoin = () => {
        if (!joinKey.trim()) {
            toast.error('Enter a valid room code')
            return
        }
        joinRoom(joinKey)
        toast.success(`Joined room ${joinKey}`)
    }

    const handleCopy = () => {
        if (!roomId) return
        navigator.clipboard.writeText(roomId)
        toast.success('Room code copied to clipboard!')
    }

    return (
        <div className="flex items-center justify-between mb-8 gap-8">
            <div className="flex-1 max-w-xl">
                <form onSubmit={handleSearch} className="w-full relative flex items-center">
                    <input
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search songs, artists, or vibes..."
                        className="w-full h-12 bg-white rounded-2xl pl-12 pr-12 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none shadow-sm border border-slate-200/50 focus:border-blue-500/50 focus:ring-4 ring-blue-500/10 transition-all"
                    />
                    <Search size={18} className="absolute left-5 text-slate-400" />
                    {isSearching && <Loader2 size={16} className="absolute right-5 text-blue-500 animate-spin" />}
                    {!isSearching && searchQuery.trim().length > 0 && (
                        <button type="submit" className="absolute right-3 bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold transition">
                            Go
                        </button>
                    )}
                </form>
            </div>

            <div className="flex items-center gap-4 bg-white/50 p-2 rounded-2xl border border-slate-200/50 shadow-sm shrink-0">
                {!roomId ? (
                    <>
                        <button
                            onClick={() => {
                                createRoom()
                                toast.success('Room created successfully!')
                            }}
                            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl font-bold text-sm tracking-wide shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
                        >
                            <Plus size={16} /> Create Room
                        </button>

                        <div className="w-px h-6 bg-slate-200" />

                        <div className="flex items-center gap-2">
                            <input
                                value={joinKey}
                                onChange={e => setJoinKey(e.target.value.toUpperCase())}
                                placeholder="ROOM KEY"
                                className="w-32 h-10 px-4 bg-white rounded-xl text-sm font-bold tracking-widest uppercase outline-none focus:ring-2 ring-blue-100 shadow-inner border border-slate-100"
                                maxLength={6}
                            />
                            <button onClick={handleJoin} className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 shadow-sm border border-slate-100 transition-all hover:scale-105 active:scale-95">
                                <LogIn size={16} />
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="flex items-center gap-4 px-2">
                        <div className="flex items-center gap-3 bg-white pl-4 pr-2.5 h-10 rounded-xl shadow-inner border border-slate-100 cursor-pointer hover:bg-slate-50 transition-colors group" onClick={handleCopy}>
                            <div className="flex flex-col items-start justify-center">
                                <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none mb-0.5">Party Key</span>
                                <span className="font-mono text-sm font-black tracking-widest text-slate-800 leading-none">{roomId}</span>
                            </div>
                            <div className="w-6 h-6 rounded flex items-center justify-center bg-slate-100 group-hover:bg-blue-100 text-slate-400 group-hover:text-blue-600 transition-colors">
                                <Copy size={12} strokeWidth={2.5} />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-sm font-bold text-emerald-600 bg-emerald-50 px-3 h-10 rounded-xl border border-emerald-100/50">
                            <Users size={14} />
                            {isHost ? 'Host' : 'Guest'}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
