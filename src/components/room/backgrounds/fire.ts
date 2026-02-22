export const renderFire = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Dark background
    ctx.fillStyle = '#0a0000';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'screen';

    // Draw flames
    for (let i = 0; i < 30; i++) {
        const pRandomX = Math.sin(i * 987) * 10000;

        const basePathX = Math.abs(pRandomX % width);
        const wave = Math.sin(time / 300 + i) * 20;
        const x = basePathX + wave;

        const speed = 2 + (Math.abs(pRandomX % 3));
        const pRandomY = Math.cos(i * 321) * 10000;
        const yOffset = (time / 10 * speed + pRandomY) % (height * 1.5);
        const y = height + 50 - yOffset;

        if (y < 0) continue; // Off screen

        const size = Math.max(10, 40 - (height - y) / 10);

        const fireGrad = ctx.createRadialGradient(x, y, 0, x, y, size);
        fireGrad.addColorStop(0, 'rgba(255, 200, 0, 0.8)');
        fireGrad.addColorStop(0.5, 'rgba(255, 50, 0, 0.5)');
        fireGrad.addColorStop(1, 'rgba(255, 0, 0, 0)');

        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
};
