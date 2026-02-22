export const renderLiquid = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Dark fluid base
    ctx.fillStyle = '#110022';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'screen';

    const drawBlob = (x: number, y: number, radius: number, hue: number) => {
        const radGrad = ctx.createRadialGradient(x, y, 0, x, y, radius);
        radGrad.addColorStop(0, `hsla(${hue}, 80%, 60%, 0.8)`);
        radGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    };

    // Flowing blobs
    for (let i = 0; i < 5; i++) {
        const hue = (time / 30 + i * 60) % 360;
        const x = width / 2 + Math.sin(time / (1000 + i * 200)) * (width / 2);
        const y = height / 2 + Math.cos(time / (800 + i * 300)) * (height / 2);
        const radius = width * 0.4 + Math.sin(time / 500 + i) * 50;
        drawBlob(x, y, radius, hue);
    }

    ctx.globalCompositeOperation = 'source-over';
};
