export const renderClouds = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Soft sky background
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#a1c4fd');
    bgGrad.addColorStop(1, '#c2e9fb');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Render multiple clouds moving horizontally
    const drawCloud = (x: number, y: number, scale: number, opacity: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;

        ctx.beginPath();
        ctx.arc(0, 0, 30, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(35, -20, 35, Math.PI * 1, Math.PI * 2);
        ctx.arc(75, -10, 25, Math.PI * 1.2, Math.PI * 2);
        ctx.arc(90, 10, 20, Math.PI * 1.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    };

    for (let i = 0; i < 5; i++) {
        const offset = (time / (20 + i * 5)) % (width + 300);
        drawCloud(width + 100 - offset, i * 60 + 50, 1 + i * 0.2, 0.6 + i * 0.1);
    }

    // Pink/blue lighting overlay
    ctx.globalCompositeOperation = 'overlay';
    const lightGrad = ctx.createLinearGradient(0, 0, width, 0);
    lightGrad.addColorStop(0, 'rgba(255, 105, 180, 0.4)');
    lightGrad.addColorStop(1, 'rgba(135, 206, 235, 0.4)');
    ctx.fillStyle = lightGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
};
