'use client'

import { useStore } from '@/store/useStore'
import { Send, Hash, MoreHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSocket } from '@/hooks/useSocket'

interface Message {
    id: string
    user: string
    text: string
    time: string
    isSelf?: boolean
}

export default function ChatPanel() {
    const { roomId } = useStore()
    const { socket } = useSocket()
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const scrollRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        // Initialize system message safely on client side
        setMessages([
            { id: '1', user: 'System', text: 'Welcome to the party! 🎉', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
        ])
    }, [])

    useEffect(() => {
        if (!socket) return

        const handleMsg = (msg: Message) => {
            setMessages(prev => [...prev, msg])
        }

        socket.on('receive_message', handleMsg)
        return () => {
            socket.off('receive_message', handleMsg)
        }
    }, [socket])

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages])

    const send = (e: React.FormEvent) => {
        e.preventDefault()
        if (!input.trim() || !roomId || !socket) return

        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        const msg: Message = { id: Date.now().toString(), user: 'You', text: input, time, isSelf: true }

        // Add locally
        setMessages(prev => [...prev, msg])

        // Sync via socket
        socket.emit('send_message', { roomKey: roomId, user: 'Peer', text: input, time })

        setInput('')
    }

    return (
        <div className="h-full w-[360px] bg-white border-l border-slate-200/50 shadow-[-20px_0_40px_rgba(0,0,0,0.02)] flex flex-col pt-6 pb-2 mr-0">

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-4 border-b border-slate-100">
                <h3 className="font-extrabold text-lg text-slate-800 tracking-tight flex items-center gap-2">
                    Chat <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                </h3>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-5 nano-scroll scroll-smooth" ref={scrollRef}>
                {roomId && (
                    <div className="text-center mb-4">
                        <span className="bg-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                            Joined Room {roomId}
                        </span>
                    </div>
                )}

                {messages.map(msg => (
                    <div key={msg.id} className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'} max-w-full group`}>
                        <div className="flex items-baseline gap-2 mb-1.5 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {!msg.isSelf && <span className="text-[11px] font-bold text-slate-400">{msg.user}</span>}
                            <span className="text-[9px] font-medium text-slate-300">{msg.time}</span>
                        </div>

                        <div
                            className={`px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-sm ${msg.isSelf
                                ? 'bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-br-sm'
                                : 'bg-slate-100 text-slate-700 rounded-bl-sm border border-slate-200/50'
                                }`}
                        >
                            {msg.text}
                        </div>
                    </div>
                ))}
            </div>

            {/* Input */}
            <div className="px-4 py-3">
                <form onSubmit={send} className="relative flex items-center">
                    <input
                        type="text"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder="Type a message..."
                        className="w-full h-12 bg-slate-100/80 rounded-2xl pl-12 pr-14 text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-blue-500/10 focus:bg-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)] transition-all border border-slate-200/50"
                    />
                    <Hash size={16} className="absolute left-5 text-slate-400" />
                    <button
                        type="submit"
                        disabled={!input.trim()}
                        className="absolute right-2 w-8 h-8 flex items-center justify-center bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:opacity-0 transition-all shadow-[0_4px_12px_rgba(59,130,246,0.3)]"
                    >
                        <Send size={14} className="ml-px" />
                    </button>
                </form>
            </div>
        </div>
    )
}
