// Simple matrix rain implementation
const columns: number[] = [];

export const renderMatrix = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Dark background with slight fade effect for trail
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fillRect(0, 0, width, height);

    const fontSize = 16;
    const colCount = Math.floor(width / fontSize) + 1;

    // Initialize columns if not done
    if (columns.length !== colCount) {
        columns.length = 0;
        for (let i = 0; i < colCount; i++) {
            columns[i] = Math.random() * height;
        }
    }

    ctx.fillStyle = '#0F0';
    ctx.font = `${fontSize}px monospace`;
    ctx.textAlign = 'center';

    for (let i = 0; i < columns.length; i++) {
        // Random character
        const char = String.fromCharCode(0x30A0 + Math.random() * 96);
        const x = i * fontSize;
        const y = columns[i] * fontSize;

        ctx.fillText(char, x, y);

        if (y > height && Math.random() > 0.975) {
            columns[i] = 0;
        }
        columns[i]++;
    }
};
