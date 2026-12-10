import { TAU } from "./maths.js";
import { seeded } from "./random.js";
import { offscreen, ellipse } from "./canvas.js";

const SHADOW = "rgba(70,45,20,0.25)";
const SOIL = ["#8f6f47", "#9e7d52", "#ae8d62", "#c2a276"]; // fresh dug soil is damp, so darker than the top
const HOLE = ["#4a3826", "#2a1f15"];
const BOX = 120; // px each side of a nest's picture, before scaling

// A wobbly round outline, so nothing looks drawn with a compass.
function blob(ctx, x, y, r, squash, wobble, rng) {
    const a = rng.range(0, TAU);
    const b = rng.range(0, TAU);
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) {
        const t = (i / 28) * TAU;
        const d = r * (1 + wobble * (0.6 * Math.sin(3 * t + a) + 0.4 * Math.sin(5 * t + b)));
        const px = x + Math.cos(t) * d;
        const py = y + Math.sin(t) * d * squash;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

function hole(ctx, r, rng) {
    const seed = rng.int(0, 1e6);
    ctx.fillStyle = HOLE[0];
    blob(ctx, 0, 0, r, 0.8, 0.12, seeded(seed));
    ctx.fill();
    ctx.fillStyle = HOLE[1];
    blob(ctx, r * 0.08, r * 0.1, r * 0.72, 0.75, 0.12, seeded(seed));
    ctx.fill();
}

// Dug-out grains in a scatter: `count` of them between `inner` and `outer`, thickest at `inner`.
function grains(ctx, count, inner, outer, S, rng) {
    const list = [];
    for (let i = 0; i < count; i++) {
        const a = rng.range(0, TAU);
        const d = inner + (outer - inner) * rng.next() ** 1.8;
        list.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.9, r: rng.range(1.2, 2.3) * S, tone: rng.int(0, 3) });
    }
    for (const g of list) ellipse(ctx, g.x + 0.8 * S, g.y + 1.2 * S, g.r, g.r * 0.85, 0, SHADOW);
    for (const g of list) ellipse(ctx, g.x, g.y, g.r, g.r * 0.85, 0, SOIL[g.tone]);
}

// A low ring of loose grains round the hole, the commonest sight on a path.
function crater(ctx, S, size, rng) {
    const r = 9 * S;
    ctx.fillStyle = "rgba(143,111,71,0.35)";
    blob(ctx, 1 * S, 1.5 * S, r * (2 + size), 0.9, 0.14, rng);
    ctx.fill();
    grains(ctx, Math.round(30 + size * 50), r * 1.05, r * (2 + size * 1.2), S, rng);
    hole(ctx, r * 0.75, rng);
}

// Paints a nest's way in, once, into a little picture of its own. `size` 0 to 1 is how much soil
// has been dug out so far; `seed` keeps each nest's shape its own.
function paintNest(S, size, seed) {
    const box = BOX * S;
    const { canvas, ctx } = offscreen(box, box);
    ctx.translate(box / 2, box / 2);
    crater(ctx, S, size, seeded(seed));
    return { canvas, box };
}

// A door's picture is painted once, and again only as the dug-out soil round it grows.
export function drawDoor(ctx, door, colony, S) {
    const first = door === colony.doors[0];
    const size = Math.round(door.mound * Math.min(1, colony.size / (first ? 250 : 400)) * 5) / 5;
    if (door.art?.size !== size) {
        door.art = { size, ...paintNest(S, size, Math.round(door.x * 7 + door.y * 13)) };
    }
    const { canvas, box } = door.art;
    ctx.drawImage(canvas, door.x - box / 2, door.y - box / 2, box, box);
}
