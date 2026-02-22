import { useEffect, useRef, useState } from 'react';
import { ImageSegmenter, FilesetResolver, MPMask } from '@mediapipe/tasks-vision';

export function useSelfieSegmentation(videoRef: React.RefObject<HTMLVideoElement>) {
    const [isReady, setIsReady] = useState(false);
    const segmenterRef = useRef<ImageSegmenter | null>(null);

    useEffect(() => {
        let active = true;

        const initSegmenter = async () => {
            try {
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
                );

                if (!active) return;

                const segmenter = await ImageSegmenter.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.task",
                        delegate: "GPU"
                    },
                    runningMode: "VIDEO",
                    outputCategoryMask: true,
                    outputConfidenceMasks: false
                });

                if (!active) {
                    segmenter.close();
                    return;
                }

                segmenterRef.current = segmenter;
                setIsReady(true);
            } catch (err) {
                console.error("Failed to initialize Selfie Segmenter:", err);
            }
        };

        if (typeof window !== 'undefined') {
            initSegmenter();
        }

        return () => {
            active = false;
            setIsReady(false);
            if (segmenterRef.current) {
                try {
                    segmenterRef.current.close();
                } catch (e) {
                    console.error(e);
                }
                segmenterRef.current = null;
            }
        };
    }, []);

    const segmentFrame = (timestamp: number): MPMask | null => {
        if (!segmenterRef.current || !videoRef.current || videoRef.current.readyState < 2) {
            return null;
        }

        try {
            const results = segmenterRef.current.segmentForVideo(videoRef.current, timestamp);
            if (results && results.categoryMask) {
                return results.categoryMask; // Return the whole MPMask object with width/height
            }
        } catch (e) {
            // Processing error, usually video not ready
        }
        return null;
    };

    return { isReady, segmentFrame };
}
