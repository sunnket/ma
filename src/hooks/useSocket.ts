import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useStore } from '@/store/useStore'

// Use existing server or fallback
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001'

let socket: Socket | null = null

export function useSocket() {
    const {
        setRoomId, setIsHost, roomId,
        setCurrentTime, setIsPlaying, currentTrack, isPlaying, currentTime
    } = useStore()

    useEffect(() => {
        if (!socket) {
            socket = io(SOCKET_URL)

            socket.on('connect', () => {
                console.log('[Socket] Connected', socket?.id)
            })

            socket.on('room_joined', (roomKey, members) => {
                console.log('[Socket] Joined room', roomKey, members)
                setRoomId(roomKey)
            })

            socket.on('room_sync', (data: any) => {
                if (data.songData && data.songData.id !== currentTrack?.id) {
                    useStore.getState().setCurrentTrack(data.songData)
                }
                if (data.isPlaying !== undefined && data.isPlaying !== useStore.getState().isPlaying) {
                    setIsPlaying(data.isPlaying)
                }
                if (data.currentTime !== undefined && Math.abs(data.currentTime - useStore.getState().currentTime) > 2) {
                    setCurrentTime(data.currentTime)
                }
            })

            // We maintain the existing WebRTC signaling compatibility here
        }

        return () => {
            // Don't disconnect heavily, we want persistent connections unless unmounting app
        }
    }, [setRoomId])

    const createRoom = () => {
        if (!socket) return
        const key = Math.random().toString(36).substring(2, 8).toUpperCase()
        setRoomId(key)
        setIsHost(true)
        socket.emit('join_room', key)
    }

    const joinRoom = (key: string) => {
        if (!socket || !key) return
        setRoomId(key.toUpperCase())
        setIsHost(false)
        socket.emit('join_room', key.toUpperCase())
    }

    const sendAction = (action: string, payload?: any) => {
        if (!socket || !roomId) return
        socket.emit('player_action', { action, payload, roomKey: roomId })
    }

    const syncWithRoom = (overrides: any = {}) => {
        if (!socket || !roomId) return
        socket.emit('room_sync', {
            roomKey: roomId,
            songId: currentTrack?.id,
            songData: currentTrack,
            currentTime,
            isPlaying,
            ...overrides
        })
    }

    return { socket, createRoom, joinRoom, sendAction, syncWithRoom }
}
