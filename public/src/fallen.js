import { ellipse } from "./canvas.js";

const LAST = 60; // seconds a fallen ant lies there if nobody carries it off

// Ants that lost a fight, curled up where they fell, until a worker carries them to the rubbish
// heap or they fade away.
export class Fallen {
    constructor() {
        this.list = [];
    }

    add(ant, colour) {
        this.list.push({ x: ant.x, y: ant.y, angle: ant.facing, colour, size: ant.size, age: 0 });
    }

    // The nearest one within reach, for a worker to pick up.
    near(x, y, reach) {
        let best = null;
        let bestDistance = reach;
        for (const body of this.list) {
            const d = Math.hypot(body.x - x, body.y - y);
            if (d < bestDistance) {
                best = body;
                bestDistance = d;
            }
        }
        return best;
    }

    take(body) {
        this.list = this.list.filter((one) => one !== body);
    }

    update(seconds) {
        for (const body of this.list) body.age += seconds;
        this.list = this.list.filter((body) => body.age < LAST);
    }

    clear() {
        this.list = [];
    }

    draw(ctx, S) {
        for (const body of this.list) {
            ctx.globalAlpha = Math.min(1, (LAST - body.age) / 3) * 0.85;
            const k = S * body.size;
            const c = Math.cos(body.angle);
            const s = Math.sin(body.angle);
            ellipse(ctx, body.x - c * 2.2 * k, body.y - s * 2.2 * k, 2.6 * k, 2 * k, body.angle, body.colour);
            ellipse(ctx, body.x + c * 1.6 * k, body.y + s * 1.6 * k, 1.7 * k, 1.5 * k, body.angle, body.colour);
        }
        ctx.globalAlpha = 1;
    }
}
