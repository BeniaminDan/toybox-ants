import { TAU } from "./maths.js";

const MAX = 160; // effects at once; the oldest go first

// Short-lived marks: a ring where an ant hatches, a puff of dust when two colonies bump into each
// other or ants fight, a raindrop's splash.
export class Effects {
    #list = [];

    add(kind, x, y, size, life) {
        if (this.#list.length >= MAX) this.#list.shift();
        this.#list.push({ kind, x, y, size, life, age: 0 });
    }

    update(seconds) {
        for (const effect of this.#list) effect.age += seconds;
        this.#list = this.#list.filter((effect) => effect.age < effect.life);
    }

    clear() {
        this.#list = [];
    }

    draw(ctx, S) {
        for (const { kind, x, y, size, life, age } of this.#list) {
            const t = age / life;
            const fade = 1 - t;
            if (kind === "ring" || kind === "splash") {
                ctx.strokeStyle =
                    kind === "ring" ? `rgba(255,248,230,${fade * 0.8})` : `rgba(235,245,255,${fade * 0.55})`;
                ctx.lineWidth = (kind === "ring" ? 1.6 : 1.1) * S;
                ctx.beginPath();
                ctx.arc(x, y, size * (0.3 + t), 0, TAU);
                ctx.stroke();
            } else if (kind === "puff") {
                ctx.fillStyle = `rgba(245,235,215,${fade * 0.6})`;
                ctx.beginPath();
                for (let i = 0; i < 4; i++) {
                    const a = i * 1.7 + size;
                    const d = (2 + t * 7) * S;
                    ctx.moveTo(x + Math.cos(a) * d + 2 * S, y + Math.sin(a) * d);
                    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (1.6 + t * 1.5) * S, 0, TAU);
                }
                ctx.fill();
            }
        }
    }
}
