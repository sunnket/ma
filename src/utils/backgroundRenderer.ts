import { renderDarkClub } from '../components/room/backgrounds/darkClub';
import { renderNeonGrid } from '../components/room/backgrounds/neonGrid';
import { renderClouds } from '../components/room/backgrounds/clouds';
import { renderSpace } from '../components/room/backgrounds/space';
import { renderFire } from '../components/room/backgrounds/fire';
import { renderMatrix } from '../components/room/backgrounds/matrix';
import { renderSpotlight } from '../components/room/backgrounds/spotlight';
import { renderBeach } from '../components/room/backgrounds/beach';
import { renderLiquid } from '../components/room/backgrounds/liquid';
import { renderDisco } from '../components/room/backgrounds/disco';

export type BackgroundRendererFn = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => void;

export const backgroundRenderers: Record<string, BackgroundRendererFn> = {
    'darkClub': renderDarkClub,
    'neonGrid': renderNeonGrid,
    'clouds': renderClouds,
    'space': renderSpace,
    'fire': renderFire,
    'matrix': renderMatrix,
    'spotlight': renderSpotlight,
    'beach': renderBeach,
    'liquid': renderLiquid,
    'disco': renderDisco,
};
