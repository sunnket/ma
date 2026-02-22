export const renderBeach = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    const horizon = height * 0.55;

    // Sunset Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
    skyGrad.addColorStop(0, '#ff512f');
    skyGrad.addColorStop(1, '#f09819');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizon);

    // Sun
    ctx.fillStyle = '#fff9d2';
    ctx.beginPath();
    ctx.arc(width / 2, horizon - 20, 60, Math.PI, 0);
    ctx.fill();

    // Ocean
    const oceanGrad = ctx.createLinearGradient(0, horizon, 0, height);
    oceanGrad.addColorStop(0, '#1a2a6c');
    oceanGrad.addColorStop(1, '#b21f1f');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, horizon, width, height - horizon);

    // Waves (animated)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const yBase = horizon + (height - horizon) * (i / 4) + Math.sin(time / 500 + i) * 10;
        ctx.moveTo(0, yBase);

        for (let x = 0; x <= width; x += 20) {
            const wave = Math.sin((x / 50) + (time / 300) + i) * 5;
            ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.fill();
    }
};
