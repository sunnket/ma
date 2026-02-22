export interface StrokePoint {
    x: number;
    y: number;
}

export interface Stroke {
    id: string;
    points: StrokePoint[];
    color: string;
    createdAt: number; // Timestamp for age calculation
    state: 'static' | 'falling';
    vx: number;
    vy: number;
    opacity: number;
    isRemote?: boolean;
}

const GRAVITY = 0.5;
const STATIC_DURATION = 3000; // 3 seconds stay static
const FALLING_DURATION = 2000; // 2 seconds falling/fading
const TOTAL_LIFETIME = STATIC_DURATION + FALLING_DURATION;

/**
 * Updates an array of strokes applying gravity and lifetime logic.
 * Returns a new array with dead strokes removed.
 */
export const updateStrokesPhysics = (strokes: Stroke[], currentTime: number): Stroke[] => {
    return strokes
        .map(stroke => {
            const age = currentTime - stroke.createdAt;

            if (age < STATIC_DURATION) {
                // Static phase
                return stroke;
            }

            if (age >= TOTAL_LIFETIME) {
                // Dead phase, will be filtered out
                return { ...stroke, opacity: 0 };
            }

            // Falling phase (age between 3s and 5s)
            const fallProgress = (age - STATIC_DURATION) / FALLING_DURATION;
            const newVy = stroke.vy + GRAVITY;

            return {
                ...stroke,
                state: 'falling' as const,
                vy: newVy,
                // Apply velocity to all points
                points: stroke.points.map(p => ({
                    x: p.x + stroke.vx,
                    y: p.y + newVy
                })),
                // Fade out linearly during the falling phase
                opacity: 1 - fallProgress
            };
        })
        .filter(stroke => stroke.opacity > 0);
};

/**
 * Draws all active strokes onto the provided canvas 2D context.
 */
export const drawStrokes = (ctx: CanvasRenderingContext2D, strokes: Stroke[]) => {
    strokes.forEach(stroke => {
        if (stroke.points.length === 0 || stroke.opacity <= 0) return;

        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4;

        // Handle opacity with the stroke's color
        ctx.globalAlpha = stroke.opacity;
        ctx.strokeStyle = stroke.color;

        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

        // Use quadratic curves for smoother lines
        for (let i = 1; i < stroke.points.length - 1; i++) {
            const p1 = stroke.points[i];
            const p2 = stroke.points[i + 1];
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
        }

        // Connect the last point
        if (stroke.points.length > 1) {
            const last = stroke.points[stroke.points.length - 1];
            ctx.lineTo(last.x, last.y);
        }

        ctx.stroke();
    });

    // Reset alpha
    ctx.globalAlpha = 1.0;
};
