import { useState, useEffect, useRef } from 'react'
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Heart, 
  Repeat, 
  Shuffle,
  Music,
  ListMusic
} from 'lucide-react'
import './App.css'

interface Song {
  id: number
  title: string
  artist: string;
  album: string;
  duration: string;
  cover: string;
  audioUrl: string;
}

// Use a beautiful SVG music visual for all songs
const defaultCover = "/music-visual.svg";
// TODO: Place your real mp3 files in the public folder and update each song's audioUrl
const defaultAudio = "/Prateek_Kuhad_-_cold_mess_(mp3.pm).mp3";
const songs: Song[] = [
  {
    id: 1,
    title: "cold/mess",
    artist: "Prateek Kuhad",
    album: "cold/mess",
    duration: "4:32",
    cover: defaultCover,
    audioUrl: "/Prateek_Kuhad_-_cold_mess_(mp3.pm).mp3"
  },
  {
    id: 2,
    title: "co2",
    artist: "Prateek Kuhad",
    album: "The Way That Lovers Do",
    duration: "3:45",
    cover: defaultCover,
    audioUrl: "/Prateek Kuhad - Co2 (Official Audio).mp3"
  },
  {
    id: 3,
    title: "The Night We Met",
    artist: "Lord Huron",
    album: "Strange Trails",
    duration: "3:28",
    cover: defaultCover,
    audioUrl: "/Coldplay - Yellow (Official Video).mp3"
  },
  {
    id: 4,
    title: "I Love You So",
    artist: "The Walters",
    album: "Songs for Dads",
    duration: "2:52",
    cover: defaultCover,
    audioUrl: "/The Walters -- I Love You So.mp3"
  },
  {
    id: 5,
    title: "Kasoor",
    artist: "Prateek Kuhad",
    album: "Kasoor",
    duration: "3:56",
    cover: defaultCover,
    audioUrl: defaultAudio
  },
  {
    id: 6,
    title: "Tum Jab Paas",
    artist: "Prateek Kuhad",
    album: "Baar Baar Dekho",
    duration: "4:08",
    cover: defaultCover,
    audioUrl: defaultAudio
  },
  {
    id: 7,
    title: "Into the Night",
    artist: "Prateek Kuhad",
    album: "In Tokens and Charms",
    duration: "3:34",
    cover: defaultCover,
    audioUrl: defaultAudio
  },
  {
    id: 8,
    title: "Tune Kaha",
    artist: "Prateek Kuhad",
    album: "Tune Kaha",
    duration: "3:22",
    cover: defaultCover,
    audioUrl: defaultAudio
  }
]

function App() {
  console.log('App component rendered');

  const [currentSong, setCurrentSong] = useState<Song>(songs[0])
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [volume, setVolume] = useState(70)
  const [isMuted, setIsMuted] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState(false)
  const [showPlaylist, setShowPlaylist] = useState(true)
  const [autoplayBlocked, setAutoplayBlocked] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Remove mock duration, use real audio duration
  const [duration, setDuration] = useState(0)

  // Play/pause logic
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    // Ensure audio src is current
    const desiredSrc = currentSong.audioUrl || defaultAudio;
    if (!audio.src || !audio.src.endsWith(desiredSrc)) {
      audio.src = desiredSrc;
      try { audio.load(); } catch {}
    }
    if (isPlaying) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.warn('Play prevented by browser autoplay policy or error:', err);
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
      }
    } else {
      audio.pause();
    }
  }, [isPlaying, currentSong]);

  // Volume/mute logic
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume / 100;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  // Seek logic
  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setCurrentTime(value);
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = value;
    }
  };

  // When song changes, reset time and duration
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    const audio = audioRef.current;
    if (audio) {
      audio.src = currentSong.audioUrl || defaultAudio;
      try { audio.load(); } catch {}
      // attempt to autoplay only if user triggered play
      if (isPlaying) {
        audio.play().catch(() => setIsPlaying(false));
      }
    }
  }, [currentSong]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handlePlayPause = () => {
    // toggle; user interaction should allow play
    setIsPlaying(prev => !prev)
  }

  const handlePrevious = () => {
    const currentIndex = songs.findIndex(s => s.id === currentSong.id)
    const previousIndex = currentIndex === 0 ? songs.length - 1 : currentIndex - 1
    setCurrentSong(songs[previousIndex])
    setCurrentTime(0)
  }

  const handleNext = () => {
    const currentIndex = songs.findIndex(s => s.id === currentSong.id)
    const nextIndex = currentIndex === songs.length - 1 ? 0 : currentIndex + 1
    setCurrentSong(songs[nextIndex])
    setCurrentTime(0)
  }

  const handleSongSelect = (song: Song) => {
    setCurrentSong(song)
    setCurrentTime(0)
    setIsPlaying(true)
  }

  // Remove duplicate handleProgressChange

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(Number(e.target.value))
    setIsMuted(Number(e.target.value) === 0)
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-[#07080a] to-[#0f1115] relative pb-12">
      <div className="player-shell">
        <div className="card flex gap-8">
          <div>
            <div className="art">
              {currentSong.cover === defaultCover ? (
                <div className="art-placeholder">
                  <div className="inner-square" />
                  <div className="shine" />
                </div>
              ) : (
                <img src={currentSong.cover} alt={currentSong.album} style={{width:'100%', height:'100%', objectFit:'cover'}} />
              )}
            </div>
          </div>
          <div style={{flex:1}}>
            <div className="track-info">
              <h1>{currentSong.title}</h1>
              <p>{currentSong.artist} · {currentSong.album}</p>
            </div>

            <div style={{height:18}} />

            <div className="progress-wrap">
              <span style={{width:54, textAlign:'right', color:'var(--muted)'}}>{formatTime(currentTime)}</span>
              {/** progress percent for range track fill */}
              {(() => {
                const pct = duration > 0 ? Math.round((currentTime / duration) * 100) : 0;
                return (
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, Math.floor(duration))}
                    value={Math.floor(currentTime)}
                    onChange={handleProgressChange}
                    style={{
                      background: `linear-gradient(90deg, var(--accent) ${pct}%, rgba(255,255,255,0.06) ${pct}%)`
                    }}
                  />
                )
              })()}
              <span style={{width:54, color:'var(--muted)'}}>{formatTime(duration)}</span>
            </div>

            <div style={{height:18}} />

            <div className="center-controls">
              <div className="controls">
                <button onClick={() => setIsShuffle(!isShuffle)} title="Shuffle" className="rounded-full p-2 bg-transparent text-white/80"><Shuffle /></button>
                <button onClick={handlePrevious} title="Prev" className="rounded-full p-2 text-white/80"><SkipBack /></button>
                <button onClick={handlePlayPause} title={isPlaying ? 'Pause' : 'Play'} className="big-play">
                  {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
                </button>
                <button onClick={handleNext} title="Next" className="rounded-full p-2 text-white/80"><SkipForward /></button>
                <button onClick={() => setIsRepeat(!isRepeat)} title="Repeat" className="rounded-full p-2 text-white/80"><Repeat /></button>
              </div>
              <div className="volume-row">
                <button onClick={toggleMute} className="text-white/80">{isMuted || volume === 0 ? <VolumeX /> : <Volume2 />}</button>
                {(() => {
                  const vp = Math.round((isMuted ? 0 : volume) );
                  return (
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      style={{ background: `linear-gradient(90deg, var(--accent) ${vp}%, rgba(255,255,255,0.06) ${vp}%)` }}
                    />
                  )
                })()}
              </div>
            </div>

            <div style={{height:14}} />

            <div style={{display:'flex', gap:12, alignItems:'center'}}>
              <button onClick={() => setShowPlaylist(s => !s)} className="rounded px-3 py-1 text-sm bg-white/3">{showPlaylist ? 'Hide' : 'Show'} Playlist</button>
              <div style={{color:'var(--muted)', fontSize:13}}>{songs.length} songs</div>
            </div>
          </div>
        </div>

        {showPlaylist && (
          <div className="playlist card" style={{height: 'fit-content'}}>
            {songs.map(s => (
              <div key={s.id} onClick={() => handleSongSelect(s)} className={`playlist-item ${currentSong.id===s.id? 'active':''}`}>
                {s.cover === defaultCover ? (
                  <div className="playlist-art-placeholder">
                    <div className="inner-square" />
                  </div>
                ) : (
                  <img src={s.cover} alt={s.title} style={{width:56, height:56, borderRadius:8, objectFit:'cover'}} />
                )}
                <div style={{flex:1}}>
                  <div style={{fontWeight:600}}>{s.title}</div>
                  <div style={{fontSize:12, color:'var(--muted)'}}>{s.artist}</div>
                </div>
                <div style={{color:'var(--muted)', fontFamily:'monospace'}}>{s.duration}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Audio Element */}
      <audio
        ref={audioRef}
        src={currentSong.audioUrl || defaultAudio}
        controls={autoplayBlocked}
        onError={e => console.error('Audio failed to load:', (e.target as HTMLAudioElement).src)}
        onTimeUpdate={e => setCurrentTime(Math.floor((e.target as HTMLAudioElement).currentTime))}
        onLoadedMetadata={e => setDuration(Math.floor((e.target as HTMLAudioElement).duration || 0))}
        onEnded={() => {
          if (isRepeat) {
            setCurrentTime(0);
            setIsPlaying(true);
          } else {
            handleNext();
          }
        }}
        style={{ display: autoplayBlocked ? 'block' : 'none' }}
      />
      
      {/* Footer */}
      <footer className="w-full py-6 mt-auto">
        <div className="max-w-4xl mx-auto text-center site-note">
          <span className="cursive">the place where i find my concious self beyond everything</span>
        </div>
      </footer>
      {/* Background Orbs: keep a single subtle glow at bottom-right */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute w-[380px] h-[380px] bg-gradient-to-br from-cyan-400/18 to-purple-400/14 rounded-full blur-3xl bottom-[-120px] right-[-120px]" />
      </div>
    </div>
  )
}

export default App
