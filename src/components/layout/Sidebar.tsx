'use client'

import {
    Home, Search, LayoutGrid, Music2, Headphones,
    Heart, Users, Settings, Plus, LogIn
} from 'lucide-react'
import { useState } from 'react'

const MENU_ITEMS = [
    { icon: Home, label: 'Home', id: 'home' },
    { icon: LayoutGrid, label: 'Library', id: 'library' },
    { icon: Headphones, label: 'Music', id: 'music' },
    { icon: Heart, label: 'My Favorites', id: 'favorites' },
]

export default function Sidebar() {
    const [activeId, setActiveId] = useState('home')

    return (
        <div className="flex flex-col h-full bg-transparent">
            <div className="flex items-center gap-3 px-2 mt-4 mb-10">
                <div
                    className="w-8 h-8 rounded-full border-none shrink-0 relative overflow-hidden"
                    style={{
                        background: 'radial-gradient(circle at 35% 35%, #93c5fd 0%, #3b82f6 25%, #1e3a8a 55%, #000000 95%)',
                        boxShadow: 'inset -3px -3px 8px rgba(0,0,0,0.6), inset 2px 2px 6px rgba(150,200,255,0.4), 0 4px 10px rgba(30,58,138,0.3)'
                    }}
                >
                    {/* Cloudy overlay effect */}
                    <div className="absolute inset-0 opacity-40 mix-blend-overlay" style={{
                        background: 'radial-gradient(circle at 60% 70%, #ffffff 0%, transparent 40%), radial-gradient(circle at 20% 80%, #000000 0%, transparent 50%)',
                        filter: 'blur(1px)'
                    }} />
                </div>
                <h1 className="font-bold text-xl tracking-tight text-slate-800">MyAtmos</h1>
            </div>

            {/* Navigation */}
            <nav className="flex-1 flex flex-col gap-2">
                {MENU_ITEMS.map((item) => {
                    const isActive = activeId === item.id
                    return (
                        <button
                            key={item.id}
                            onClick={() => setActiveId(item.id)}
                            className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 ${isActive
                                ? 'bg-slate-200/60 shadow-inner font-semibold text-slate-900'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 font-medium'
                                }`}
                        >
                            <item.icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                            <span className="text-sm">{item.label}</span>
                        </button>
                    )
                })}
            </nav>

            {/* Settings at Bottom */}
            <div className="mt-auto flex flex-col gap-2">
                <button className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-slate-100 hover:text-slate-800 font-medium rounded-2xl transition-all">
                    <Settings size={18} />
                    <span className="text-sm">Settings</span>
                </button>

                {/* User Card placeholder (from reference) */}
                <div className="mt-4 flex items-center gap-3 px-2 py-3">
                    <div className="w-10 h-10 rounded-full bg-slate-300 overflow-hidden shrink-0 neu-card border-none">
                        <div className="w-full h-full bg-gradient-to-tr from-rose-100 to-teal-100" />
                    </div>
                    <div className="flex flex-col items-start overflow-hidden">
                        <span className="text-[13px] font-bold text-slate-900 truncate w-full">Sanket Sharma</span>
                        <span className="text-[11px] text-slate-500 truncate w-full">Pro Member</span>
                    </div>
                </div>
            </div>
        </div>
    )
}
