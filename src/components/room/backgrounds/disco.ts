export const renderDisco = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Dark club room
    ctx.fillStyle = '#050011';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'screen';

    // Rotating disco lights
    ctx.save();
    ctx.translate(width / 2, -20);
    ctx.rotate(Math.sin(time / 2000) * 0.5);

    for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ctx.save();
        ctx.rotate(angle);
        const lg = ctx.createLinearGradient(0, 0, 0, height * 1.5);
        const hue = (time / 20 + i * 45) % 360;
        lg.addColorStop(0, `hsla(${hue}, 90%, 60%, 0.3)`);
        lg.addColorStop(1, 'transparent');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(10, 0);
        ctx.lineTo(width / 2, height * 1.5);
        ctx.lineTo(-width / 2, height * 1.5);
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();

    // Glitter particles
    const timeScaled = time / 50;
    for (let i = 0; i < 40; i++) {
        const pRandomX = Math.sin(i * 123) * 10000;
        const pRandomY = Math.cos(i * 321) * 10000;

        const x = Math.abs(pRandomX % width);
        const y = Math.abs((pRandomY + timeScaled) % height);
        const size = Math.abs(pRandomX % 3) + 1;

        ctx.fillStyle = `hsla(${(timeScaled + i * 20) % 360}, 100%, 70%, ${Math.sin(timeScaled / 5 + i) * 0.5 + 0.5})`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
};
