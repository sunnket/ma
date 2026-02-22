'use client'

import { useStore } from '@/store/useStore'
import { Video, VideoOff, MicOff, Mic, Settings2 } from 'lucide-react'
import { useWebRTC } from '@/hooks/useWebRTC'
import { VideoFilterProcessor } from './VideoFilterProcessor'

export default function VideoStage() {
    const { roomId, isHost } = useStore() // Also subscribe to participants via WebRTC later
    const { localVideoRef, remoteVideoRef, peerConnection, remotePeerId, isAudioEnabled, isVideoEnabled, toggleAudio, toggleVideo } = useWebRTC()

    return (
        <div className="mt-8 flex flex-col gap-4">
            <div className="flex items-center justify-between ml-1">
                <h2 className="text-sm font-bold tracking-tight text-slate-800">Video Room</h2>
                <div className="flex gap-2">
                    <button className="w-8 h-8 rounded-full neu-card flex items-center justify-center text-slate-400 hover:text-slate-800 transition-colors shadow-sm">
                        <Settings2 size={14} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-6 pr-4">

                {/* Local Video Card */}
                <div className="relative aspect-video neu-card overflow-hidden bg-slate-200/50 flex flex-col items-center justify-center group shadow-[0_15px_30px_rgba(0,0,0,0.06)] border border-slate-100/50">
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent z-10" />

                    <video ref={localVideoRef} className="w-full h-full object-cover z-0" autoPlay playsInline muted />

                    {/* NEW: Canvas Stream Pipeline Processor */}
                    <VideoFilterProcessor
                        displayVideoRef={localVideoRef}
                        peerConnectionRef={peerConnection}
                    />

                    {/* Status Label */}
                    <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2">
                        <div className="bg-white/90 backdrop-blur pb-px px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800 shadow-sm">
                            You {isHost ? '(Host)' : ''}
                        </div>
                    </div>

                    <div className="absolute top-4 right-4 z-20 flex gap-2">
                        <button
                            onClick={toggleAudio}
                            className={`w-8 h-8 backdrop-blur rounded-full flex items-center justify-center shadow-sm border transition-colors ${!isAudioEnabled ? 'bg-rose-500/90 border-rose-400 text-white' : 'bg-black/40 border-white/10 text-white/90'}`}
                        >
                            {isAudioEnabled ? <Mic size={14} /> : <MicOff size={14} />}
                        </button>
                        <button
                            onClick={toggleVideo}
                            className={`w-8 h-8 backdrop-blur rounded-full flex items-center justify-center shadow-sm border transition-colors ${!isVideoEnabled ? 'bg-rose-500/90 border-rose-400 text-white' : 'bg-black/40 border-white/10 text-white/90'}`}
                        >
                            {isVideoEnabled ? <Video size={14} /> : <VideoOff size={14} />}
                        </button>
                    </div>

                    {/* Fallback avatar if video off */}
                    {!isVideoEnabled && (
                        <div className="absolute inset-0 flex items-center justify-center z-[5] bg-slate-200/90 backdrop-blur-sm">
                            <div className="w-24 h-24 rounded-full bg-slate-300 shadow-inner flex items-center justify-center text-white">
                                <VideoOff size={32} />
                            </div>
                        </div>
                    )}
                </div>

                {/* Remote Video Card */}
                <div className="relative aspect-video neu-card overflow-hidden bg-slate-200/50 flex flex-col items-center justify-center shadow-[0_15px_30px_rgba(0,0,0,0.06)] border border-slate-100/50">
                    {!roomId ? (
                        <div className="flex flex-col items-center gap-3 text-slate-400 opacity-60">
                            <VideoOff size={32} />
                            <span className="text-xs font-semibold tracking-wide">Waiting for peer...</span>
                        </div>
                    ) : (
                        <>
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent z-10 pointer-events-none" />
                            <video ref={remoteVideoRef} className="w-full h-full object-cover z-0" autoPlay playsInline muted />

                            {/* Sync peer filter (metadata only, no extra stream processing needed) */}
                            <VideoFilterProcessor
                                displayVideoRef={remoteVideoRef}
                                peerConnectionRef={peerConnection}
                                peerId={remotePeerId}
                            />

                            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2">
                                <div className="bg-white/90 backdrop-blur pb-px px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800 shadow-sm">
                                    Remote Guest
                                </div>
                            </div>

                            <div className="absolute top-4 right-4 z-20 flex gap-2">
                            </div>
                        </>
                    )}
                </div>

            </div>
        </div>
    )
}
