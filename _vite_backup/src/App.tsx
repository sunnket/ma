import { useState, useEffect, useRef, lazy, Suspense, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Shuffle,
  Search,
  Loader2,
  Crown,
  Copy,
  X,
  Users,
  Link,
  LogIn,
} from 'lucide-react'
import CoControl from './CoControl'
import './App.css'
import { io } from 'socket.io-client'
import { searchYouTube, curatedTrending, getRecommendations, runDiagnostic } from './services/youtubeService'
import type { Song } from './services/youtubeService'
import type { CoState } from './hooks/useCoControl'

const YouTube = lazy(() => import('react-youtube'))

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001'
const socket = io(SOCKET_URL, { autoConnect: false })

const REACTIONS = ['✨', '🔥', '💖', '😂', '💯', '🛸', '🌀', '💎']

interface FloatingReaction {
  id: number
  emoji: string
  x: number
}

function App() {
  // ─── Core State ─────────────────────────────────────────
  const [currentSong, setCurrentSong] = useState<Song | null>(null) // null = nothing selected
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(70)
  const [isMuted, setIsMuted] = useState(false)
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState(false)

  // ─── Search State ───────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Song[]>([])
  const [isSearching, setIsSearching] = useState(false)
  // ─── Party / Chat State ─────────────────────────────────
  const [coState, setCoState] = useState<CoState>({
    controllerId: null,
    isScreenSharing: false,
    drawStrokes: [],
    hostId: null,
    stageMode: 'camera',
  })
  const serverTimeOffsetRef = useRef(0)
  const [userName] = useState('Sanket')
  const [chatMessage, setChatMessage] = useState('')
  const [messages, setMessages] = useState<Array<{ id: number; user: string; text: string; roomKey?: string }>>([
    { id: 1, user: 'System', text: 'Welcome to the party! 🎉' }
  ])

  // ─── Party Refs & State (Synced) ───
  const isPartyModeRef = useRef(false)
  const [isPartyMode, _setIsPartyMode] = useState(false)
  const setIsPartyMode = (val: boolean) => {
    isPartyModeRef.current = val
    _setIsPartyMode(val)
  }

  const isHostRef = useRef(false)
  const [isHost, _setIsHost] = useState(false)
  const setIsHost = (val: boolean) => {
    isHostRef.current = val
    _setIsHost(val)
  }

  const roomKeyRef = useRef('')
  const [roomKey, _setRoomKey] = useState('')
  const setRoomKey = (val: string) => {
    roomKeyRef.current = val
    _setRoomKey(val)
  }

  const [joinRoomKey, setJoinRoomKey] = useState('')

  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([])
  const [peerCount, setPeerCount] = useState(0)
  const [mySocketId, setMySocketId] = useState('')
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const youtubePlayerRef = useRef<any>(null)
  const chatRef = useRef<HTMLDivElement | null>(null)
  const lastSongIdRef = useRef<string | null>(null)
  const currentSongRef = useRef<Song | null>(null)
  const currentTimeRef = useRef(0)
  const currentSongIdRef = useRef(currentSong?.id || '')
  const isPlayingRef = useRef(isPlaying)

  useEffect(() => { currentSongIdRef.current = currentSong?.id || '' }, [currentSong?.id])
  useEffect(() => { currentSongRef.current = currentSong }, [currentSong])
  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])

  // ─── Startup: Curated trending (NO autoplay) ────────────
  useEffect(() => {
    runDiagnostic()
    curatedTrending().then((res) => {
      if (res.songs.length > 0) {
        setSearchResults(res.songs)
      }
    })

    // 🚀 Proactive Camera Initialization
    async function initCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        setCameraStream(stream)
        console.log('[App] Camera pre-initialized')
      } catch (e) {
        console.warn('[App] Camera pre-init failed', e)
      }
    }
    initCamera()
  }, [])

  // ─── Debounced Search ───────────────────────────────────
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim()) {
        setIsSearching(true)
        try {
          const res = await searchYouTube(searchQuery)
          if (res.songs.length > 0) {
            setSearchResults(res.songs)
          }
        } catch { /* ignore */ }
        setIsSearching(false)
      }
      else if (searchQuery === '') {
        curatedTrending().then(res => setSearchResults(res.songs))
      }
    }, 500)
    return () => clearTimeout(delayDebounceFn)
  }, [searchQuery])

  // ─── URL Room Auto-Join ─────────────────────────────────
  const hasAutoJoined = useRef(false)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const roomFromUrl = params.get('room')
    if (roomFromUrl && !hasAutoJoined.current) {
      const attemptJoin = () => {
        if (socket.connected) {
          setRoomKey(roomFromUrl.toUpperCase())
          setIsPartyMode(true)
          setIsHost(false)
          socket.emit('join_room', roomFromUrl.toUpperCase())
          hasAutoJoined.current = true
        } else {
          setTimeout(attemptJoin, 500)
        }
      }
      attemptJoin()
    }
  }, [])

  // ─── Socket Connection & Sync ───────────────────────────
  useEffect(() => {
    socket.connect()
    socket.on('connect', () => {
      console.log(`[Socket] Connected: ${socket.id}`)
      setMySocketId(socket.id || '')
      // Start clock sync
      syncClock()

      // 🔄 Auto Re-join if we have a key
      if (roomKeyRef.current) {
        console.log(`[Socket] Re-joining room: ${roomKeyRef.current}`)
        socket.emit('join_room', roomKeyRef.current)
      }
    })

    socket.on('disconnect', (reason) => {
      console.warn(`[Socket] Disconnected: ${reason}`)
      if (reason === 'io server disconnect') socket.connect()
    })

    socket.on('connect_error', (err) => {
      console.error(`[Socket] Connection Error: ${err.message}`)
    })

    socket.on('reconnect_attempt', (attempt) => {
      console.log(`[Socket] Reconnection attempt #${attempt}`)
    })

    const syncClock = () => {
      const start = Date.now()
      socket.emit('ping_clock', { clientTimeSent: start })
    }

    socket.on('pong_clock', (data: { serverTime: number, clientTimeSent: number }) => {
      const end = Date.now()
      const rtt = end - data.clientTimeSent
      const serverTimeAtClientEnd = data.serverTime + rtt / 2
      const offset = end - serverTimeAtClientEnd
      serverTimeOffsetRef.current = offset
      console.log(`[ClockSync] RTT: ${rtt}ms, Offset: ${offset}ms`)
    })

    // Re-sync every 30s
    const clockTimer = setInterval(syncClock, 30000)

    const handleSync = (data: any) => {
      if (isHostRef.current) return

      const isNewSong = data.songId !== currentSongIdRef.current && data.songData
      if (isNewSong) {
        setCurrentSong(data.songData)
      }

      try {
        const player = youtubePlayerRef.current
        if (!player) return

        // 🎯 High-Precision Sync with Offset Compensation
        const now = Date.now()
        const serverNow = now - serverTimeOffsetRef.current
        const messageAge = serverNow - data.sentAt
        const targetTime = data.currentTime + messageAge / 1000
        const ct = player.getCurrentTime?.() || 0
        const drift = ct - targetTime

        if (isNewSong) {
          setTimeout(() => {
            const p = youtubePlayerRef.current
            if (p) {
              p.seekTo(targetTime, true)
              if (data.isPlaying) p.playVideo()
              else p.pauseVideo()
            }
          }, 800) // Fast load
          return
        }

        if (Math.abs(drift) > 0.15 || data.isTrigger) {
          player.seekTo(targetTime, true)
        }

        if (data.isPlaying) {
          player.playVideo()
          setIsPlaying(true)
        } else {
          player.pauseVideo()
          setIsPlaying(false)
        }
      } catch (e) {
        console.warn('[Sync]', e)
      }
    }

    const handleHostChanged = (data: any) => {
      if (data.newHostId === socket.id) setIsHost(true)
      else setIsHost(false)
    }

    const onCoSnapshot = (data: CoState) => {
      setCoState({ ...data, stageMode: 'camera' })
      if (data.hostId === socket.id) setIsHost(true)
      else setIsHost(false)
    }

    const onControlGranted = ({ controllerId }: { controllerId: string }) => {
      setCoState(prev => ({ ...prev, controllerId }))
    }

    const onControlRevoked = () => {
      setCoState(prev => ({ ...prev, controllerId: null }))
    }

    socket.on('room_sync', handleSync)
    socket.on('host_changed', handleHostChanged)
    socket.on('receive_message', (data) => {
      setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data])
    })
    socket.on('receive_reaction', (data: { emoji: string }) => {
      spawnReaction(data.emoji)
    })
    socket.on('peer_count', (data: { count: number }) => {
      setPeerCount(data.count)
    })
    socket.on('control_granted', onControlGranted)
    socket.on('control_revoked', onControlRevoked)
    socket.on('co_state_snapshot', onCoSnapshot)

    const keepAlive = setInterval(() => socket.emit('heartbeat'), 25000)

    // 💓 Host periodic sync pulse (avoid drift without interaction)
    const hostPulse = setInterval(() => {
      if (isHostRef.current && isPlayingRef.current) {
        syncWithRoom()
      }
    }, 2000)

    return () => {
      socket.off('room_sync', handleSync)
      socket.off('host_changed', handleHostChanged)
      socket.off('receive_message')
      socket.off('receive_reaction')
      socket.off('peer_count')
      socket.off('co_state_snapshot', onCoSnapshot)
      socket.off('control_granted', onControlGranted)
      socket.off('control_revoked', onControlRevoked)
      socket.off('pong_clock')
      socket.off('connect')
      socket.off('disconnect')
      socket.off('connect_error')
      socket.off('reconnect_attempt')
      clearInterval(keepAlive)
      clearInterval(clockTimer)
      clearInterval(hostPulse)
      socket.disconnect()
    }
  }, []) // 🔒 Permanent binding, no re-connects on offset change

  // ─── Time Update Loop ──────────────────────────────────
  useEffect(() => {
    let raf: number
    let lastUI = 0
    const tick = () => {
      const player = youtubePlayerRef.current
      if (player && isPlaying) {
        try {
          const time = player.getCurrentTime?.() || 0
          currentTimeRef.current = time
          const now = Date.now()
          if (now - lastUI > 250) {
            setCurrentTime(time)
            lastUI = now
          }
        } catch { /* */ }
        raf = requestAnimationFrame(tick)
      }
    }
    if (isPlaying) raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [isPlaying, currentSong?.id])

  // ─── Song change ────────────────────────────────────────
  useEffect(() => {
    if (currentSong?.videoId && lastSongIdRef.current !== currentSong.id) {
      setCurrentTime(0)
      setDuration(0)
      lastSongIdRef.current = currentSong.id
    }
  }, [currentSong])

  // ─── Volume sync ────────────────────────────────────────
  useEffect(() => {
    const player = youtubePlayerRef.current
    if (!player) return
    try {
      player.setVolume(isMuted ? 0 : volume)
    } catch { /* */ }
  }, [volume, isMuted])

  // ─── Auto-scroll chat ──────────────────────────────────
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  // ─── Sync helper ────────────────────────────────────────
  const syncWithRoom = useCallback((overrides = {}) => {
    if (isPartyModeRef.current && isHostRef.current && roomKeyRef.current) {
      const player = youtubePlayerRef.current
      socket.emit('room_sync', {
        roomKey: roomKeyRef.current,
        songId: currentSongIdRef.current,
        songData: currentSongRef.current,
        currentTime: player?.getCurrentTime?.() || currentTimeRef.current,
        isPlaying: isPlayingRef.current,
        sentAt: Date.now() - serverTimeOffsetRef.current, // Normalize to server time
        ...overrides
      })
    }
  }, []) // 🔒 Clean and stable ref-based sync

  const canControl = !isPartyMode || isHost || coState.controllerId === mySocketId

  const formatTime = (seconds: number) => {
    const s = Math.floor(seconds || 0)
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
  }

  const handlePlayPause = () => {
    if (!canControl || !currentSong) return
    const player = youtubePlayerRef.current
    if (!player) return

    const newPlaying = !isPlaying
    setIsPlaying(newPlaying)
    try {
      if (newPlaying) player.playVideo()
      else player.pauseVideo()
    } catch { /* */ }
    syncWithRoom({ isPlaying: newPlaying, isTrigger: true })
  }

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canControl) return
    const value = Number(e.target.value)
    setCurrentTime(value)
    currentTimeRef.current = value
    try { youtubePlayerRef.current?.seekTo(value, true) } catch { /* */ }
    syncWithRoom({ currentTime: value, isTrigger: true })
  }

  const handlePrevious = () => {
    if (!canControl) return
    if (currentTime > 3) {
      try { youtubePlayerRef.current?.seekTo(0, true) } catch { /* */ }
      setCurrentTime(0)
      syncWithRoom({ currentTime: 0, isTrigger: true })
      return
    }
    const idx = searchResults.findIndex(s => s.id === currentSong?.id)
    const prev = idx <= 0 ? searchResults.length - 1 : idx - 1
    handleSongSelect(searchResults[prev])
  }

  const handleNext = useCallback(() => {
    if (!canControl && isPartyMode) return
    let nextSong: Song
    if (isShuffle) {
      const others = searchResults.filter(s => s.id !== currentSong?.id)
      nextSong = others[Math.floor(Math.random() * others.length)] || searchResults[0]
    } else {
      const idx = searchResults.findIndex(s => s.id === currentSong?.id)
      nextSong = searchResults[idx === searchResults.length - 1 ? 0 : idx + 1]
    }
    if (nextSong) handleSongSelect(nextSong)
  }, [canControl, isPartyMode, isShuffle, searchResults, currentSong])

  const toggleShuffle = () => { if (!canControl) return; setIsShuffle(p => { if (!p) setIsRepeat(false); return !p }) }

  // ─── Co-Control Player Action Handler ─────────────────
  const handleCoPlayerAction = useCallback((action: string, payload?: unknown) => {
    if (!isHost) return
    const player = youtubePlayerRef.current
    switch (action) {
      case 'play':
        setIsPlaying(true)
        try { player?.playVideo() } catch { /* */ }
        syncWithRoom({ isPlaying: true, isTrigger: true })
        break
      case 'pause':
        setIsPlaying(false)
        try { player?.pauseVideo() } catch { /* */ }
        syncWithRoom({ isPlaying: false, isTrigger: true })
        break
      case 'seek': {
        const t = payload as number
        setCurrentTime(t)
        try { player?.seekTo(t, true) } catch { /* */ }
        syncWithRoom({ currentTime: t, isTrigger: true })
        break
      }
      case 'next': handleNext(); break
      case 'prev': handlePrevious(); break
    }
  }, [isHost, syncWithRoom, handleNext, handlePrevious])

  const toggleRepeat = () => { if (!canControl) return; setIsRepeat(p => { if (!p) setIsShuffle(false); return !p }) }

  // ─── Keyboard Shortcuts ─────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.code === 'Space') { e.preventDefault(); handlePlayPause() }
      else if (e.code === 'ArrowLeft') handlePrevious()
      else if (e.code === 'ArrowRight') handleNext()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, isShuffle, isRepeat, currentSong, canControl])

  const handleSongSelect = (song: Song) => {
    if (!song?.videoId) return
    if (!canControl) return
    setCurrentSong(song)
    setCurrentTime(0)
    setIsPlaying(true)
    syncWithRoom({ songId: song.id, songData: song, currentTime: 0, isPlaying: true, isTrigger: true })

    if (song.artist) {
      getRecommendations(song.artist).then(res => {
        if (res.songs.length > 0) console.log(`[App] 🧠 ${res.songs.length} recs for ${song.artist}`)
      })
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value)
    setVolume(val)
    setIsMuted(val === 0)
    try { youtubePlayerRef.current?.setVolume(val) } catch { /* */ }
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatMessage.trim()) return
    const msg = { id: Date.now(), user: userName, text: chatMessage, roomKey }
    setMessages(prev => [...prev, msg])
    socket.emit('send_message', msg)
    setChatMessage('')
  }

  const createRoom = () => {
    const key = Math.random().toString(36).substring(2, 8).toUpperCase()
    setRoomKey(key)
    setIsPartyMode(true)
    setIsHost(true)
    socket.emit('join_room', key)
  }

  const joinRoom = (key?: string) => {
    const targetKey = (key || joinRoomKey).toUpperCase().trim()
    if (!targetKey) return
    setRoomKey(targetKey)
    setIsPartyMode(true)
    setIsHost(false)
    socket.emit('join_room', targetKey)
  }

  // ─── Emoji Reactions ────────────────────────────────────
  const spawnReaction = (emoji: string) => {
    const r: FloatingReaction = { id: Date.now() + Math.random(), emoji, x: 10 + Math.random() * 80 }
    setFloatingReactions(prev => [...prev.slice(-15), r])
    setTimeout(() => setFloatingReactions(prev => prev.filter(x => x.id !== r.id)), 2500)
  }

  const sendReaction = (emoji: string) => {
    spawnReaction(emoji)
    if (isPartyMode && roomKey) socket.emit('send_reaction', { emoji, roomKey })
  }

  // ─── Render ─────────────────────────────────────────────
  return (
    <div className="app-container">
      <div className="space-bg">
        <div className="star-field" />
        <div className="orb orb-p" />
        <div className="orb orb-c" />
      </div>

      <div className="reactions-layer">
        {floatingReactions.map(r => (
          <motion.div
            key={r.id}
            initial={{ y: 0, opacity: 0, scale: 0.5 }}
            animate={{ y: -400, opacity: 1, scale: 1.5 }}
            className="floating-emoji"
            style={{ left: `${r.x}%` }}
          >
            {r.emoji}
          </motion.div>
        ))}
      </div>

      <div className="app">
        <header className="topbar">
          <div className="topbar-brand">myatmos</div>

          <div className="topbar-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search for songs, artists..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {isSearching && <Loader2 size={14} className="animate-spin ml-2" />}
          </div>

          <div className="topbar-right">
            <div className="live-pill">
              <div className="live-dot" />
              Live
            </div>
            {isPartyMode && (
              <div className="room-tag">
                <div className="flex flex-col items-start -space-y-1">
                  <span className="room-label">Room ID</span>
                  <span className="font-mono text-[14px] font-bold tracking-tighter">{roomKey}</span>
                </div>
                <div className="w-px h-6 bg-white/10 mx-1" />
                {isHost ? (
                  <Crown size={14} className="text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                )}
              </div>
            )}
            <div className="flex -space-x-2">
              {[...Array(Math.min(peerCount + 1, 3))].map((_, i) => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-black bg-gradient-to-br from-purple-500 to-blue-500" />
              ))}
            </div>
          </div>
        </header>

        {/* ─── MAIN ─── */}
        <main className="main">
          {/* LEFT SIDEBAR */}
          <aside className="sidebar">
            {/* Now Playing */}
            <div className="sidebar-np">
              <motion.div
                layoutId="np-art"
                className="np-card"
              >
                {currentSong?.cover ? (
                  <img src={currentSong.cover} alt="" />
                ) : (
                  <div className="flex items-center justify-center h-full bg-white/5 opacity-20">🎵</div>
                )}
                {isPlaying && (
                  <div className="absolute bottom-4 right-4 flex items-end gap-1 h-4">
                    {[1, 2, 3, 4].map(i => (
                      <motion.span
                        key={i}
                        animate={{ height: ['20%', '100%', '40%', '80%', '20%'] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                        className="w-1 bg-secondary rounded-full"
                      />
                    ))}
                  </div>
                )}
              </motion.div>
              <div className="np-info">
                <h2>{currentSong?.title || 'No song selected'}</h2>
                <p>{currentSong?.artist || 'Select a vibe to start'}</p>
              </div>

              {!isPartyMode ? (
                <div className="flex flex-col gap-3 mt-6">
                  <button
                    onClick={createRoom}
                    className="w-full h-11 bg-primary text-white rounded-xl font-black text-[11px] uppercase tracking-[0.1em] flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)]"
                  >
                    <Users size={14} /> Start Private Party
                  </button>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter Room Code..."
                      value={joinRoomKey}
                      onChange={(e) => setJoinRoomKey(e.target.value.toUpperCase())}
                      className="flex-1 h-10 glass px-4 rounded-xl text-xs font-bold outline-none border border-white/10 focus:border-primary/50 transition-all uppercase"
                    />
                    <button
                      onClick={() => joinRoom()}
                      className="w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-xl flex items-center justify-center transition-all"
                      title="Join"
                    >
                      <LogIn size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 mt-6">
                  <div className="h-10 glass border border-primary/30 flex items-center justify-between px-4 rounded-xl">
                    <span className="text-[10px] font-black uppercase text-primary/70">Party Key</span>
                    <span className="font-mono text-sm font-black tracking-widest">{roomKey}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}?room=${roomKey}`)
                      }}
                      className="flex-1 h-10 glass flex items-center justify-center gap-2 rounded-xl hover:bg-white/10 transition-all font-bold text-[11px] uppercase tracking-wider"
                    >
                      <Link size={14} /> Copy Link
                    </button>
                    <button
                      onClick={() => {
                        setIsPartyMode(false)
                        setRoomKey('')
                        setIsHost(false)
                      }}
                      className="w-10 h-10 glass flex items-center justify-center rounded-xl hover:bg-rose-500/20 text-rose-400 border-rose-500/20 transition-all"
                      title="Close Party"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Social Feed / Chat */}
            <div className="sidebar-chat">
              <div className="chat-header">
                <span className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Social Hub
                </span>
              </div>
              <div className="chat-messages nano-scroll" ref={chatRef}>
                <div className="text-[10px] text-primary/60 font-bold mb-4">SYSTEM: Welcome to the party! 🎉</div>
                {messages.filter(m => m.user !== 'System').map(m => (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={m.id}
                    className="mb-4"
                  >
                    <span className="text-[10px] font-black uppercase text-secondary mb-1 block">{m.user}</span>
                    <p className="text-sm opacity-80 leading-relaxed">{m.text}</p>
                  </motion.div>
                ))}
              </div>

              <div className="chat-input-wrap">
                <form onSubmit={handleSendMessage}>
                  <input
                    type="text"
                    className="chat-input"
                    placeholder="Type a message..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    disabled={!isPartyMode}
                  />
                </form>
              </div>

              <div className="emoji-bar nano-scroll">
                {REACTIONS.map(e => (
                  <button key={e} className="emoji-btn" onClick={() => sendReaction(e)}>{e}</button>
                ))}
              </div>
            </div>
          </aside>

          {/* RIGHT CONTENT */}
          <section className="content">
            {/* Music Carousel */}
            <div className="carousel-wrap">
              <div className="px-4 mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold opacity-40 uppercase tracking-widest">Top Trending</h3>
                <div className="flex gap-2">
                  <button className="glass-pill p-1 opcaity-50 hover:opacity-100"><SkipBack size={12} /></button>
                  <button className="glass-pill p-1 opcaity-50 hover:opacity-100"><SkipForward size={12} /></button>
                </div>
              </div>
              <div className="carousel-row nano-scroll">
                {searchResults.map((s) => (
                  <motion.div
                    whileHover={{ y: -5 }}
                    key={s.id}
                    onClick={() => handleSongSelect(s)}
                    className={`music-card ${currentSong?.id === s.id ? 'active-glow' : ''}`}
                  >
                    <div className="music-card-art">
                      <img src={s.cover} alt="" loading="lazy" />
                      {currentSong?.id === s.id && isPlaying && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <Pause size={24} fill="currentColor" />
                        </div>
                      )}
                    </div>
                    <div className="px-1">
                      <h4 className="text-[11px] font-bold truncate">{s.title}</h4>
                      <p className="text-[9px] opacity-40 truncate">{s.artist}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Video Room Stage */}
            <div className="flex-1 px-3">
              {!isPartyMode ? (
                <div className="glass h-full flex items-center justify-center flex-col gap-6">
                  <div className="w-24 h-24 bg-gradient-to-br from-primary to-secondary rounded-full blur-3xl opacity-20 animate-pulse" />
                  <p className="text-sm font-bold opacity-30 uppercase tracking-[0.2em]">Start a room to enable video</p>
                </div>
              ) : (
                <CoControl
                  socket={socket}
                  roomKey={roomKey}
                  socketId={mySocketId}
                  userName={userName}
                  isHost={isHost}
                  coState={coState}
                  onCoStateChange={setCoState}
                  onPlayerAction={handleCoPlayerAction}
                  messages={messages}
                  preStream={cameraStream}
                />
              )}
            </div>
          </section>
        </main>

        {/* ─── PLAYER ─── */}
        <footer className="player">
          <div className="player-info">
            <div className="player-art">
              {currentSong?.cover && <img src={currentSong.cover} alt="" />}
            </div>
            <div className="player-meta">
              <h4>{currentSong?.title || 'No song selected'}</h4>
              <p>{currentSong?.artist || 'Ready to vibe'}</p>
            </div>
          </div>

          <div className="player-main">
            <div className="player-btns">
              <button onClick={handlePrevious} className="opacity-50 hover:opacity-100 transition-opacity">
                <SkipBack fill="currentColor" size={20} />
              </button>
              <button onClick={handlePlayPause} className="play-pause">
                {isPlaying ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} className="ml-1" />}
              </button>
              <button onClick={handleNext} className="opacity-50 hover:opacity-100 transition-opacity">
                <SkipForward fill="currentColor" size={20} />
              </button>
            </div>
            <div className="progress-wrap">
              <span className="player-time">{formatTime(currentTime)}</span>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                />
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  value={currentTime}
                  onChange={handleProgressChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
              <span className="player-time">{formatTime(duration)}</span>
            </div>
          </div>

          <div className="player-right">
            <button onClick={() => setIsMuted(!isMuted)} className="opacity-50 hover:opacity-100 transition-opacity">
              {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <div className="progress-bar w-24">
              <div className="progress-fill" style={{ width: `${volume}%` }} />
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={handleVolumeChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <button onClick={toggleShuffle} className={`p-2 rounded-full ${isShuffle ? 'text-primary' : 'opacity-30'}`}>
              <Shuffle size={14} />
            </button>
            <button onClick={toggleRepeat} className={`p-2 rounded-full ${isRepeat ? 'text-primary' : 'opacity-30'}`}>
              <Repeat size={14} />
            </button>
          </div>
        </footer >

        {/* Hidden Player Engine */}
        <div className="hidden">
          <Suspense fallback={null}>
            {currentSong?.videoId && (
              <YouTube
                videoId={currentSong.videoId}
                opts={{
                  playerVars: {
                    autoplay: 1,
                    controls: 0,
                    modestbranding: 1,
                    rel: 0,
                    showinfo: 0,
                    iv_load_policy: 3
                  }
                }}
                onReady={(e: any) => {
                  youtubePlayerRef.current = e.target
                  try {
                    const d = e.target.getDuration()
                    if (d > 0) setDuration(d)
                  } catch { /* */ }
                  e.target.setVolume(volume)
                  if (isPlaying) e.target.playVideo()
                }}
                onStateChange={(e: any) => {
                  // YT.PlayerState.ENDED = 0
                  if (e.data === 0) handleNext()
                  if (e.data === 1) setIsPlaying(true)
                  if (e.data === 2) setIsPlaying(false)
                }}
                onError={() => {
                  console.error('[YouTube] Error:', currentSong?.videoId)
                  handleNext()
                }}
              />
            )}
          </Suspense>
        </div>
      </div>
    </div>
  )
}

export default App
