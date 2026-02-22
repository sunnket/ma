import { useEffect, useRef, useState } from 'react';
import { SelfieSegmentation, Results } from '@mediapipe/selfie_segmentation';

export function useSegmentation() {
    const [isReady, setIsReady] = useState(false);
    const segmenterRef = useRef<SelfieSegmentation | null>(null);

    useEffect(() => {
        const segmenter = new SelfieSegmentation({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
        });

        segmenter.setOptions({
            modelSelection: 1, // 1 = landscape/fast
            selfieMode: false,
        });

        segmenter.onResults((results) => {
            if (onResultsCallback.current) {
                onResultsCallback.current(results);
            }
        });

        segmenter.initialize().then(() => {
            setIsReady(true);
        });

        segmenterRef.current = segmenter;

        return () => {
            segmenter.close();
            segmenterRef.current = null;
        };
    }, []);

    const onResultsCallback = useRef<((results: Results) => void) | null>(null);

    const setOnResults = (callback: (results: Results) => void) => {
        onResultsCallback.current = callback;
    };

    const sendFrame = async (video: HTMLVideoElement) => {
        if (segmenterRef.current && video.readyState >= 2) {
            await segmenterRef.current.send({ image: video });
        }
    };

    return { isReady, setOnResults, sendFrame };
}
