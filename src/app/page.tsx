'use client'

import { useEffect } from 'react'
import { useStore } from '@/store/useStore'
import { curatedTrending, runDiagnostic } from '@/lib/youtubeService'
import TopControls from '@/components/dashboard/TopControls'
import NowPlayingCard from '@/components/dashboard/NowPlayingCard'
import SongGrid from '@/components/dashboard/SongGrid'
import VideoStage from '@/components/room/VideoStage'
import ChatPanel from '@/components/room/ChatPanel'

export default function Dashboard() {
  const { setSearchResults } = useStore()

  useEffect(() => {
    // Fire diagnostic and fetch actual data
    runDiagnostic()

    curatedTrending().then(res => {
      if (res.songs && res.songs.length > 0) {
        setSearchResults(res.songs)
      }
    }).catch(err => {
      console.error('Failed to load initial songs', err)
    })
  }, [setSearchResults])

  return (
    <div className="flex h-full w-full bg-[#f4f7fb]">

      {/* Scrollable Center Main Dashboard */}
      <div className="flex-1 overflow-y-auto nano-scroll p-6 md:p-10 flex flex-col pt-12 pb-32">

        {/* Good Morning / Create Join Room banner */}
        <TopControls />

        {/* The large Now Playing cover */}
        <NowPlayingCard />

        {/* Selectable Song Grid */}
        <SongGrid />

        {/* Video WebRTC Stage */}
        <VideoStage />

      </div>

      {/* Fixed Right Side Panel for Chat */}
      <ChatPanel />

    </div>
  )
}
