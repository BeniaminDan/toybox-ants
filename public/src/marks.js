import { ellipse } from "./canvas.js";

const MOST = 1600; // marks kept to paint again; older ones are only on the picture
const SOIL = ["#9a7448", "#a98257", "#8a6640", "#b38d60"];

// What ants leave on the ground for good: grains of soil dug out of the nest, and the fallen
// they've laid on the rubbish heap. Each is painted once onto the ground picture as it lands.
export class Marks {
    constructor() {
        this.list = [];
    }

    // `kind` is "soil" or a fallen ant's colour.
    add(ctx, S, x, y, angle, kind) {
        const mark = { x, y, angle, kind, shade: Math.abs(Math.round(x * 7 + y * 13)) % SOIL.length };
        this.list.push(mark);
        if (this.list.length > MOST) this.list.shift();
        paint(ctx, S, mark);
    }

    paintAll(ctx, S) {
        for (const mark of this.list) paint(ctx, S, mark);
    }

    clear() {
        this.list = [];
    }
}

function paint(ctx, S, { x, y, angle, kind, shade }) {
    if (kind === "soil") {
        ellipse(ctx, x, y, 1.7 * S, 1.4 * S, angle, SOIL[shade]);
        return;
    }
    // A fallen ant on the heap: curled up and faded into the ground.
    ctx.globalAlpha = 0.55;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    ellipse(ctx, x - c * 2.2 * S, y - s * 2.2 * S, 2.6 * S, 2 * S, angle, kind);
    ellipse(ctx, x + c * 1.6 * S, y + s * 1.6 * S, 1.7 * S, 1.5 * S, angle, kind);
    ctx.globalAlpha = 1;
}
