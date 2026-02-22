export const renderDarkClub = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Dark animated gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#0a0a1a');
    gradient.addColorStop(1, '#000000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Slow moving light beams
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
        ctx.save();
        const angle = Math.sin(time / 2000 + i) * 0.4 + (Math.PI / 6) * (i - 1);
        ctx.translate(width / 2, height);
        ctx.rotate(angle);

        const beamGrad = ctx.createLinearGradient(0, 0, 0, -height);
        const hue = (time / 40 + i * 50) % 360;
        beamGrad.addColorStop(0, `hsla(${hue}, 80%, 50%, 0.4)`);
        beamGrad.addColorStop(1, 'transparent');

        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-width / 6, 0);
        ctx.lineTo(width / 6, 0);
        ctx.lineTo(width / 3, -height);
        ctx.lineTo(-width / 3, -height);
        ctx.fill();
        ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
};
