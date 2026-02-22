import { create } from 'zustand'

export interface Song {
    id: string
    title: string
    artist: string
    duration?: string | number
    cover: string
    videoId?: string
}

export interface Participant {
    id: string
    name: string
    isMicOn: boolean
    isVideoOn: boolean
    isHost: boolean
}

export interface AppState {
    roomId: string | null
    isHost: boolean
    participants: Record<string, Participant>
    currentTrack: Song | null
    isPlaying: boolean
    currentTime: number
    volume: number
    isMuted: boolean
    isVideoVisible: boolean

    // Real data state
    searchResults: Song[]
    setSearchResults: (results: Song[]) => void

    // Actions
    setRoomId: (id: string | null) => void
    setIsHost: (isHost: boolean) => void
    addParticipant: (p: Participant) => void
    removeParticipant: (id: string) => void
    updateParticipant: (id: string, updates: Partial<Participant>) => void
    setCurrentTrack: (track: Song | null) => void
    setIsPlaying: (playing: boolean) => void
    setCurrentTime: (time: number) => void
    setVolume: (v: number) => void
    setIsMuted: (m: boolean) => void
    setIsVideoVisible: (isVisible: boolean) => void
}

export const useStore = create<AppState>((set) => ({
    roomId: null,
    isHost: false,
    participants: {},
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    volume: 80,
    isMuted: false,
    isVideoVisible: false,
    searchResults: [],

    setRoomId: (roomId) => set({ roomId }),
    setIsHost: (isHost) => set({ isHost }),
    addParticipant: (p) => set((s) => ({ participants: { ...s.participants, [p.id]: p } })),
    removeParticipant: (id) => set((s) => {
        const next = { ...s.participants }
        delete next[id]
        return { participants: next }
    }),
    updateParticipant: (id, updates) => set((s) => ({
        participants: { ...s.participants, [id]: { ...s.participants[id], ...updates } }
    })),
    setCurrentTrack: (currentTrack) => set({ currentTrack }),
    setIsPlaying: (isPlaying) => set({ isPlaying }),
    setCurrentTime: (currentTime) => set({ currentTime }),
    setVolume: (volume) => set({ volume }),
    setIsMuted: (isMuted) => set({ isMuted }),
    setIsVideoVisible: (isVideoVisible) => set({ isVideoVisible }),
    setSearchResults: (searchResults) => set({ searchResults })
}))
