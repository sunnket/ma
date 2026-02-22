export const renderNeonGrid = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Synthwave sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height / 2);
    skyGrad.addColorStop(0, '#10002b');
    skyGrad.addColorStop(1, '#ff007f');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height / 2);

    // Glowing sun
    ctx.save();
    ctx.translate(width / 2, height / 2);
    const sunGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, height / 4);
    sunGrad.addColorStop(0, '#ffbe0b');
    sunGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(0, 0, height / 4, 0, Math.PI, true);
    ctx.fill();
    ctx.restore();

    // Perspective grid floor
    ctx.fillStyle = '#10002b';
    ctx.fillRect(0, height / 2, width, height / 2);

    ctx.strokeStyle = '#ff00cc';
    ctx.lineWidth = 1;

    const horizon = height / 2;
    const speed = (time / 20) % 40;

    // Horizontal lines
    for (let y = 1; y < 10; y++) {
        const py = horizon + Math.pow(y + (speed / 40), 2) * 5;
        if (py < height) {
            ctx.beginPath();
            ctx.moveTo(0, py);
            ctx.lineTo(width, py);
            ctx.stroke();
        }
    }

    // Vertical vanishing lines
    for (let x = -10; x <= 10; x++) {
        const px = width / 2 + x * 40;
        ctx.beginPath();
        ctx.moveTo(width / 2, horizon);
        ctx.lineTo(px * 3 - width, height);
        ctx.stroke();
    }
};
