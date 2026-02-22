import { useRef } from 'react';

export function useWebRTCReplaceTrack(pcRef: React.RefObject<RTCPeerConnection | null>) {
    const lastTrackRef = useRef<MediaStreamTrack | null>(null);

    const replaceVideoTrack = async (newStream: MediaStream) => {
        const pc = pcRef.current;
        if (!pc) return;

        const newVideoTrack = newStream.getVideoTracks()[0];
        if (!newVideoTrack || lastTrackRef.current === newVideoTrack) return;

        const sender = pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) {
            try {
                await sender.replaceTrack(newVideoTrack);
                lastTrackRef.current = newVideoTrack;
            } catch (err) {
                console.error('Failed to replace video track', err);
            }
        }
    };

    return { replaceVideoTrack };
}
