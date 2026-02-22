export type Landmark = { x: number; y: number; z: number; visibility?: number };
export type NormalizedLandmarkList = Landmark[];

export type GestureType = 'none' | 'draw' | 'clear' | 'color_change';

const COLORS = ['#10B981', '#3B82F6', '#EF4444', '#F59E0B', '#8B5CF6'];

export const getFingerCount = (landmarks: NormalizedLandmarkList): number => {
    // MediaPipe Hands Landmark mapping:
    // Thumb: [1, 2, 3, 4]
    // Index: [5, 6, 7, 8]
    // Middle: [9, 10, 11, 12]
    // Ring: [13, 14, 15, 16]
    // Pinky: [17, 18, 19, 20]

    let count = 0;

    // Thumb is a bit tricky, relying on x-coordinate relative to base
    if (landmarks[4].x < landmarks[3].x) count++;

    // For other fingers, tip y must be higher (less than) than PIP joint y
    if (landmarks[8].y < landmarks[6].y) count++;
    if (landmarks[12].y < landmarks[10].y) count++;
    if (landmarks[16].y < landmarks[14].y) count++;
    if (landmarks[20].y < landmarks[18].y) count++;

    return count;
};

let lastSwipeTime = 0;
let swipeStartX = 0;

export const detectGesture = (
    landmarks: NormalizedLandmarkList,
    currentColorIndex: number
): { gesture: GestureType, newColorIndex: number, tip?: Landmark } => {
    const activeFingers = getFingerCount(landmarks);

    // 5 Fingers -> CLEAR
    if (activeFingers === 5) {
        return { gesture: 'clear', newColorIndex: currentColorIndex };
    }

    // 1 Finger (Index) -> DRAW
    if (activeFingers === 1 || activeFingers === 2) {
        // Index finger tip is index 8
        const indexTip = landmarks[8];
        return { gesture: 'draw', newColorIndex: currentColorIndex, tip: indexTip };
    }

    // 3 Fingers -> SWIPE TO CHANGE COLOR
    if (activeFingers === 3) {
        const now = Date.now();
        // Index MCP as center reference for swiping
        const currentX = landmarks[5].x;

        if (now - lastSwipeTime > 1000) {
            // Register start of swipe
            swipeStartX = currentX;
            lastSwipeTime = now;
        } else if (now - lastSwipeTime > 300) {
            // Check delta
            const delta = currentX - swipeStartX;
            if (Math.abs(delta) > 0.15) { // Swipe threshold
                lastSwipeTime = now; // Reset cooldown
                const direction = delta > 0 ? 1 : -1;
                let nextCode = currentColorIndex + direction;
                if (nextCode >= COLORS.length) nextCode = 0;
                if (nextCode < 0) nextCode = COLORS.length - 1;

                return { gesture: 'color_change', newColorIndex: nextCode };
            }
        }
    }

    return { gesture: 'none', newColorIndex: currentColorIndex };
};

export const getHexColor = (index: number) => {
    return COLORS[index] || COLORS[0];
};
