import { useState, useEffect, useRef, lazy, Suspense, useCallback } from 'react'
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
  MessageSquare,
  Users,
  Loader2,
  Lock,
  Crown,
  Copy,
  RefreshCw,
  X,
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
  const [searchError, setSearchError] = useState<string | null>(null)

  // ─── Party / Chat State ─────────────────────────────────
  const [coState, setCoState] = useState<CoState>({
    controllerId: null,
    isScreenSharing: false,
    drawStrokes: [],
    hostId: null,
    stageMode: 'camera',
  })
  const [userName] = useState('Sanket')
  const [chatMessage, setChatMessage] = useState('')
  const [messages, setMessages] = useState<Array<{ id: number; user: string; text: string; roomKey?: string }>>([
    { id: 1, user: 'System', text: 'Welcome to the party! 🎉' }
  ])
  const [isPartyMode, setIsPartyMode] = useState(false)
  const [isHost, setIsHost] = useState(false)
  const [roomKey, setRoomKey] = useState('')
  const [joinRoomKey, setJoinRoomKey] = useState('')
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([])
  const [peerCount, setPeerCount] = useState(0)
  const [mySocketId, setMySocketId] = useState('')
  const youtubePlayerRef = useRef<any>(null)
  const chatRef = useRef<HTMLDivElement | null>(null)
  const lastSongIdRef = useRef<string | null>(null)
  const currentTimeRef = useRef(0)
  const currentSongIdRef = useRef(currentSong?.id || '')
  const isPlayingRef = useRef(isPlaying)

  useEffect(() => { currentSongIdRef.current = currentSong?.id || '' }, [currentSong?.id])
  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])

  // ─── Startup: Curated trending (NO autoplay) ────────────
  useEffect(() => {
    runDiagnostic()
    curatedTrending().then((res) => {
      if (res.songs.length > 0) {
        setSearchResults(res.songs)
      } else if (res.error) {
        setSearchError(res.error)
      }
    })
  }, [])

  // ─── Debounced Search ───────────────────────────────────
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim()) {
        setIsSearching(true)
        setSearchError(null)
        try {
          const res = await searchYouTube(searchQuery)
          if (res.songs.length > 0) {
            setSearchResults(res.songs)
            setSearchError(null)
          } else if (res.error) {
            setSearchError(res.error)
          } else {
            setSearchError('No results found')
          }
        } catch {
          setSearchError('Search failed (Network error)')
        }
        setIsSearching(false)
      } else if (searchQuery === '') {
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
      setJoinRoomKey(roomFromUrl)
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
    socket.on('connect', () => setMySocketId(socket.id || ''))

    const handleSync = (data: any) => {
      if (isHost) return

      const isNewSong = data.songId !== currentSongIdRef.current && data.songData
      if (isNewSong) {
        setCurrentSong(data.songData)
      }

      const player = youtubePlayerRef.current
      if (!player) return

      try {
        const ct = player.getCurrentTime?.() || 0
        const targetTime = data.currentTime + (Date.now() - data.sentAt) / 1000
        const drift = ct - targetTime

        // If it's a new song, wait a moment for mount before sync (or rely on next sync)
        if (isNewSong) {
          setTimeout(() => {
            const p = youtubePlayerRef.current
            if (p) {
              p.seekTo(targetTime, true)
              if (data.isPlaying) p.playVideo()
              else p.pauseVideo()
            }
          }, 1000)
          return
        }

        // Tighter drift threshold for lower latency
        if (Math.abs(drift) > 0.5 || data.isTrigger) {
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
    }

    const onCoSnapshot = (data: CoState) => {
      setCoState({ ...data, stageMode: data.isScreenSharing ? 'screen' : 'camera' })
    }

    const onScreenShareStarted = () => {
      setCoState(prev => ({ ...prev, isScreenSharing: true, stageMode: 'screen' }))
    }

    const onScreenShareStopped = () => {
      setCoState(prev => ({ ...prev, isScreenSharing: false, stageMode: 'camera' }))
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
    socket.on('co_state_snapshot', onCoSnapshot)
    socket.on('screen_share_started', onScreenShareStarted)
    socket.on('screen_share_stopped', onScreenShareStopped)
    socket.on('control_granted', onControlGranted)
    socket.on('control_revoked', onControlRevoked)

    const keepAlive = setInterval(() => socket.emit('heartbeat'), 25000)

    return () => {
      socket.off('room_sync', handleSync)
      socket.off('host_changed', handleHostChanged)
      socket.off('receive_message')
      socket.off('receive_reaction')
      socket.off('peer_count')
      socket.off('co_state_snapshot', onCoSnapshot)
      socket.off('screen_share_started', onScreenShareStarted)
      socket.off('screen_share_stopped', onScreenShareStopped)
      socket.off('control_granted', onControlGranted)
      socket.off('control_revoked', onControlRevoked)
      clearInterval(keepAlive)
      socket.disconnect()
    }
  }, [isHost])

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
    if (isPartyMode && isHost && roomKey) {
      const player = youtubePlayerRef.current
      socket.emit('room_sync', {
        roomKey,
        songId: currentSongIdRef.current,
        songData: currentSong,
        currentTime: player?.getCurrentTime?.() || currentTime,
        isPlaying: isPlayingRef.current,
        sentAt: Date.now(),
        ...overrides
      })
    }
  }, [isPartyMode, isHost, roomKey, currentSong, currentTime])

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

  const handleJoinRoom = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!joinRoomKey.trim()) return
    setRoomKey(joinRoomKey.toUpperCase())
    setIsPartyMode(true)
    setIsHost(false)
    socket.emit('join_room', joinRoomKey.toUpperCase())
    setMessages([{ id: Date.now(), user: 'System', text: 'Joined the party! Syncing...' }])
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
    <div className="app">
      {/* Floating Reactions */}
      <div className="reactions-layer">
        {floatingReactions.map(r => (
          <div key={r.id} className="floating-emoji" style={{ left: `${r.x}%` }}>{r.emoji}</div>
        ))}
      </div>

      {/* ─── TOP BAR ─── */}
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-logo-wrap">
            <svg viewBox="0 0 40 40" fill="none" className="brand-icon-star">
              <defs>
                <linearGradient id="starTrailGrad" x1="0" y1="40" x2="40" y2="0">
                  <stop offset="0%" stopColor="white" stopOpacity="0" />
                  <stop offset="70%" stopColor="white" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="white" stopOpacity="1" />
                </linearGradient>
                <filter id="starGlow">
                  <feGaussianBlur stdDeviation="1.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>
              <path d="M5 35 L35 5" stroke="url(#starTrailGrad)" strokeWidth="0.8" strokeLinecap="round" />
              <circle cx="35" cy="5" r="1.2" fill="white" filter="url(#starGlow)" />
              <circle cx="35" cy="5" r="3" fill="white" fillOpacity="0.1" />
            </svg>
          </div>
          <span className="brand-text">myatmos</span>
        </div>
        <div className="topbar-search">
          <Search size={14} />
          <input
            type="text"
            placeholder="Search for songs, artists..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {isSearching && <Loader2 size={13} className="spin" />}
        </div>
        {isPartyMode && (
          <div className="topbar-room">
            <div className="topbar-room-dot" />
            <span>{roomKey}</span>
            {isHost && <Crown size={11} />}
            {peerCount > 0 && <span className="topbar-peers"><Users size={10} /> {peerCount + 1}</span>}
          </div>
        )}
      </header>

      {/* ─── MAIN ─── */}
      <main className="main">
        {/* LEFT: Now Playing + Room + VC */}
        <aside className="sidebar">
          {/* Now Playing */}
          <div className="np">
            <div className="np-art">
              {currentSong?.cover ? (
                <img src={currentSong.cover} alt="" />
              ) : (
                <div className="np-art-empty">
                  <span>🎵</span>
                </div>
              )}
              {isPlaying && (
                <div className="np-eq">
                  <span /><span /><span /><span />
                </div>
              )}
            </div>
            <div className="np-meta">
              <h2>{currentSong?.title || 'Select a song'}</h2>
              <p>{currentSong?.artist || 'Browse or search above'}</p>
            </div>
          </div>

          {/* Room Controls */}
          <div className="room">
            {!isPartyMode ? (
              <div className="room-join">
                <button onClick={createRoom} className="btn btn-white">
                  <Users size={13} /> Create Room
                </button>
                <div className="room-join-row">
                  <input
                    type="text"
                    placeholder="Room code..."
                    value={joinRoomKey}
                    onChange={(e) => setJoinRoomKey(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                  />
                  <button onClick={() => handleJoinRoom()} className="btn btn-ghost">Join</button>
                </div>
              </div>
            ) : (
              <div className="room-active">
                <div className="room-active-info">
                  <div className="room-dot-live" />
                  <span className="room-code">{roomKey}</span>
                  {isHost ? <span className="badge badge-host">HOST</span>
                    : <span className="badge badge-listener"><Lock size={8} /> LISTENER</span>}
                </div>
                <div className="room-actions">
                  <button onClick={() => navigator.clipboard.writeText(roomKey)} className="room-action" title="Copy">
                    <Copy size={11} />
                  </button>
                  <button onClick={() => syncWithRoom()} className="room-action" title="Sync">
                    <RefreshCw size={11} />
                  </button>
                  <button onClick={() => { setIsPartyMode(false); setIsHost(false) }} className="room-action room-action-x" title="Leave">
                    <X size={11} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Chat + Reactions (Moved to Sidebar) */}
          <div className="chat">
            <div className="chat-head">
              <MessageSquare size={12} />
              <span>Chat</span>
              {isPartyMode && <div className="chat-dot" />}
            </div>
            <div className="chat-msgs" ref={chatRef}>
              {messages.map(m => (
                <div key={m.id} className="chat-msg">
                  <span className="chat-user">{m.user}</span>
                  <span className="chat-text">{m.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="chat-form">
              <input
                type="text"
                placeholder={isPartyMode ? 'Type a message...' : 'Join a room to chat'}
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                disabled={!isPartyMode}
              />
            </form>
            <div className="reactions">
              {REACTIONS.map(e => (
                <button key={e} className="react-btn" onClick={() => sendReaction(e)}>{e}</button>
              ))}
            </div>
          </div>
        </aside>

        {/* RIGHT: Playlist + VideoChat (The big space) */}
        <section className="content">
          {/* Horizontal Playlist */}
          <div className="playlist playlist-horizontal">
            {searchError && searchResults.length === 0 && (
              <div className="playlist-empty">{searchError}</div>
            )}
            <div className="playlist-scroll">
              {searchResults.map((s) => (
                <div
                  key={s.id}
                  onClick={() => handleSongSelect(s)}
                  className={`track-card ${currentSong?.id === s.id ? 'track-card-active' : ''} ${!canControl ? 'track-card-locked' : ''}`}
                >
                  <div className="track-card-art">
                    <img src={s.cover} alt="" loading="lazy" />
                    {currentSong?.id === s.id && isPlaying && <div className="track-card-play-overlay">▶</div>}
                    {!canControl && <div className="track-card-lock-overlay"><Lock size={16} /></div>}
                  </div>
                  <div className="track-card-info">
                    <h4>{s.title}</h4>
                    <p>{s.artist}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Co-Control Mode (Main Center Stage) */}
          <div className="vc-main">
            {!isPartyMode ? (
              <div className="vc-empty">
                <div className="music-orb"></div>
                <p>Host a session to start the party</p>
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
              />
            )}
          </div>
        </section>
      </main>

      {/* ─── DOCK ─── */}
      <footer className="dock">
        <div className="dock-song">
          {currentSong?.cover ? (
            <img src={currentSong.cover} className="dock-art" alt="" />
          ) : (
            <div className="dock-art dock-art-empty" />
          )}
          <div className="dock-meta">
            <h4>{currentSong?.title || 'No song'}</h4>
            <p>{currentSong?.artist || ''}</p>
          </div>
        </div>

        <div className="dock-controls">
          <div className="dock-btns">
            <Shuffle size={14} className={`dock-icon ${isShuffle ? 'on' : ''} ${!canControl ? 'off' : ''}`} onClick={toggleShuffle} />
            <SkipBack size={18} className={`dock-icon ${!canControl ? 'off' : ''}`} onClick={handlePrevious} />
            <button className={`dock-play ${!canControl ? 'off' : ''}`} onClick={handlePlayPause}>
              {isPlaying ? <Pause size={18} fill="black" /> : <Play size={18} fill="black" />}
            </button>
            <SkipForward size={18} className={`dock-icon ${!canControl ? 'off' : ''}`} onClick={handleNext} />
            <Repeat size={14} className={`dock-icon ${isRepeat ? 'on' : ''} ${!canControl ? 'off' : ''}`} onClick={toggleRepeat} />
          </div>
          <div className="dock-bar">
            <span className="dock-time">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step="0.01"
              value={currentTime}
              onChange={handleProgressChange}
              disabled={!canControl}
            />
            <span className="dock-time">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="dock-vol">
          {isMuted ? <VolumeX size={14} className="dock-vol-ic" onClick={() => setIsMuted(false)} />
            : <Volume2 size={14} className="dock-vol-ic" onClick={() => setIsMuted(true)} />}
          <input type="range" min={0} max={100} value={isMuted ? 0 : volume} onChange={handleVolumeChange} />
        </div>
      </footer>

      {/* YOUTUBE PLAYER (hidden, NO autoplay) */}
      {currentSong?.videoId && (
        <Suspense fallback={null}>
          <div style={{ position: 'absolute', top: -9999, left: -9999, width: 1, height: 1, overflow: 'hidden' }}>
            <YouTube
              videoId={currentSong.videoId}
              opts={{
                height: '1',
                width: '1',
                playerVars: { autoplay: 1, controls: 0 },
              }}
              onReady={(event: any) => {
                youtubePlayerRef.current = event.target
                event.target.setVolume(isMuted ? 0 : volume)
                // Sync: only play if state says playing
                if (isPlayingRef.current) event.target.playVideo()
                else event.target.pauseVideo()
              }}
              onStateChange={(event: any) => {
                // YT.PlayerState: 1=PLAYING, 2=PAUSED, 0=ENDED
                if (event.data === 1) {
                  // Player started playing — sync our state
                  if (!isPlayingRef.current) setIsPlaying(true)
                } else if (event.data === 2) {
                  // Player paused
                  if (isPlayingRef.current && !currentSong?.videoId) setIsPlaying(false)
                } else if (event.data === 0) {
                  // Ended
                  if (isRepeat) event.target.playVideo()
                  else handleNext()
                }
                try {
                  const d = event.target.getDuration()
                  if (d > 0) setDuration(d)
                } catch { /* */ }
              }}
              onError={() => {
                console.error('[YouTube] Error:', currentSong.videoId)
                handleNext()
              }}
            />
          </div>
        </Suspense>
      )}
    </div>
  )
}

export default App
