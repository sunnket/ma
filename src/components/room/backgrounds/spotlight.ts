export const renderSpotlight = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    // Solid pitch black stage
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Moving spotlight
    const spotX = width / 2 + Math.sin(time / 1500) * (width / 4);
    const spotY = height / 3 + Math.cos(time / 1000) * (height / 6);
    const radius = Math.min(width, height) / 1.5;

    const spotlight = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, radius);
    spotlight.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    spotlight.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
    spotlight.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = spotlight;
    ctx.beginPath();
    ctx.arc(spotX, spotY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
};
