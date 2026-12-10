import { TAU } from "./maths.js";

const DRY = 0.35; // px a second a drop's edge creeps in as it soaks away, before scaling
const MOST = 500; // drops kept at once; the oldest go first
const WATER = "#7fb0cf";
const SHINE = "#a3c9df";
const DAMP = "rgba(90,60,30,0.16)"; // wet soil round the edge

// Water on the ground: puddles made of round drops that slowly shrink as they soak
// in. A coarse grid answers "is this spot wet?" quickly; it's rebuilt whenever the drops change.
export class Water {
    #wait = 0;

    constructor(width, height, cell, S) {
        this.cell = cell;
        this.S = S;
        this.cols = Math.ceil(width / cell);
        this.rows = Math.ceil(height / cell);
        this.grid = new Uint16Array(this.cols * this.rows); // drop index + 1, or 0 for dry
        this.drops = [];
    }

    get any() {
        return this.drops.length > 0;
    }

    // The drop covering a spot, or null.
    dropAt(x, y) {
        const col = Math.floor(x / this.cell);
        const row = Math.floor(y / this.cell);
        if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return null;
        const i = this.grid[row * this.cols + col];
        return i ? this.drops[i - 1] : null;
    }

    wet(x, y) {
        return this.dropAt(x, y) !== null;
    }

    // Which way the nearest dry ground is from here, looking out in rings; null if it's dry here.
    wayOut(x, y, heading = 0) {
        if (!this.wet(x, y)) return null;
        for (let d = this.cell; d < 200; d += this.cell) {
            for (let i = 0; i < 16; i++) {
                // Look ahead first, then further and further round to each side.
                const turn = ((i + 1) >> 1) * (i % 2 ? 1 : -1) * (TAU / 16);
                const a = heading + turn;
                if (!this.wet(x + Math.cos(a) * d, y + Math.sin(a) * d)) return a;
            }
        }
        return null;
    }

    // Roughly which way the shore faces near a spot at the water's edge: towards the dry side.
    shore(x, y) {
        let ox = 0;
        let oy = 0;
        const d = this.cell * 2;
        for (let i = 0; i < 12; i++) {
            const a = (i * TAU) / 12;
            if (this.wet(x + Math.cos(a) * d, y + Math.sin(a) * d)) continue;
            ox += Math.cos(a);
            oy += Math.sin(a);
        }
        return ox || oy ? Math.atan2(oy, ox) : null;
    }

    // A puddle of rain: a few drops in a lumpy blob.
    puddle(x, y, r, random) {
        const count = 3 + Math.floor(random() * 3);
        for (let i = 0; i < count; i++) {
            const a = random() * TAU;
            const d = i === 0 ? 0 : r * (0.3 + random() * 0.4);
            this.drops.push({
                x: x + Math.cos(a) * d,
                y: y + Math.sin(a) * d,
                r: r * (i === 0 ? 1 : 0.5 + random() * 0.35),
            });
        }
        if (this.drops.length > MOST) this.drops.splice(0, this.drops.length - MOST);
        this.#rebuild();
    }

    clear() {
        this.drops = [];
        this.grid.fill(0);
    }

    update(seconds) {
        if (!this.any) return;
        const shrink = DRY * this.S * seconds;
        for (const drop of this.drops) drop.r -= shrink;
        // The grid only needs to follow the edges every so often.
        if ((this.#wait += seconds) < 0.4) return;
        this.#wait = 0;
        this.drops = this.drops.filter((drop) => drop.r > 3 * this.S);
        this.#rebuild();
    }

    #rebuild() {
        const { cell, cols, rows, grid } = this;
        grid.fill(0);
        this.drops.forEach((drop, index) => {
            const { x, y, r } = drop;
            for (
                let row = Math.max(0, Math.floor((y - r) / cell));
                row <= Math.min(rows - 1, Math.floor((y + r) / cell));
                row++
            ) {
                for (
                    let col = Math.max(0, Math.floor((x - r) / cell));
                    col <= Math.min(cols - 1, Math.floor((x + r) / cell));
                    col++
                ) {
                    if (Math.hypot((col + 0.5) * cell - x, (row + 0.5) * cell - y) < r)
                        grid[row * cols + col] = index + 1;
                }
            }
        });
    }

    // Walks a line and returns where it first goes into water and where it comes out again, or null.
    crossing(x, y, angle, reach) {
        const step = this.cell * 0.5;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        let start = null;
        for (let d = 0; d <= reach; d += step) {
            const wet = this.wet(x + dx * d, y + dy * d);
            if (wet && !start) start = d;
            if (!wet && start !== null) {
                const from = start - step * 2;
                const to = d + step * 2;
                return {
                    from: { x: x + dx * from, y: y + dy * from },
                    to: { x: x + dx * to, y: y + dy * to },
                    length: to - from,
                };
            }
        }
        return null;
    }

    // Flat and round: damp soil round the edge, the water, then a lighter middle.
    draw(ctx) {
        if (!this.any) return;
        const S = this.S;
        this.#fill(ctx, DAMP, 3 * S, 0, 0);
        this.#fill(ctx, WATER, 0, 0, 0);
        this.#fill(ctx, SHINE, -5 * S, -1.5 * S, -2 * S);
    }

    // One path for all the drops, so overlapping drops read as one puddle.
    #fill(ctx, colour, grow, dx, dy) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        for (const drop of this.drops) {
            const r = drop.r + grow;
            if (r <= 0) continue;
            ctx.moveTo(drop.x + dx + r, drop.y + dy);
            ctx.arc(drop.x + dx, drop.y + dy, r, 0, TAU);
        }
        ctx.fill();
    }
}
