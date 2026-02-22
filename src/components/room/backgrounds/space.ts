export const renderSpace = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Deep space background
    const spaceGrad = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width);
    spaceGrad.addColorStop(0, '#1a0b2e');
    spaceGrad.addColorStop(1, '#000000');
    ctx.fillStyle = spaceGrad;
    ctx.fillRect(0, 0, width, height);

    // Stars
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 100; i++) {
        // pseudo-random using index and time
        const randX = Math.sin(i * 1234) * 10000;
        const randY = Math.cos(i * 5678) * 10000;

        const x = (randX + (time / (10 + i % 10))) % width;
        const boundedX = x < 0 ? x + width : x;
        const y = Math.abs(randY % height);

        const size = Math.abs(randX % 2) + 0.5;
        const flicker = Math.sin(time / 200 + i) * 0.5 + 0.5;

        ctx.globalAlpha = flicker;
        ctx.beginPath();
        ctx.arc(boundedX, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Rotating planet
    ctx.save();
    ctx.translate(width * 0.8, height * 0.3);
    ctx.rotate(time / 5000);

    const planetGrad = ctx.createLinearGradient(-30, -30, 30, 30);
    planetGrad.addColorStop(0, '#4facfe');
    planetGrad.addColorStop(1, '#00f2fe');

    ctx.fillStyle = planetGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();

    // Planet shadow for depth
    const shadowGrad = ctx.createRadialGradient(-10, -10, 0, 0, 0, 40);
    shadowGrad.addColorStop(0, 'transparent');
    shadowGrad.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = shadowGrad;
    ctx.fill();

    ctx.restore();
};
