import { TAU, between } from "./maths.js";
import { ellipse } from "./canvas.js";

export const FLIGHT_FROM = 80; // ants a colony needs before it raises winged young
const WINGED = [14, 26]; // how many fly, for a small and a big colony
const EMERGE = 7; // seconds they keep coming out
const CRAWL = [0.8, 1.6]; // seconds each one walks out from the door
const BUZZ = [0.5, 1.1]; // seconds it tries its wings before taking off
const CLIMB = 0.4; // how fast it rises, in "heights" a second
const DRIFT = [22, 40]; // px a second it drifts on the breeze, before scaling
const WING = "rgba(240,244,248,0.55)";
const LEGS = [
    [0.6, 0.8],
    [0, 1.6],
    [-0.6, 2.4],
]; // where each pair joins and which way it points

// A wedding flight: after rain, a big colony's winged young queens and males walk out of the
// nest, buzz their wings for a moment and rise up into the air, drifting off on the breeze.
export class Flight {
    #waiting = []; // { at, colony }
    #clock = 0;

    constructor(S, random) {
        this.S = S;
        this.random = random;
        this.list = [];
        this.wind = 0; // the way the breeze blows them
    }

    start(colony) {
        const big = Math.min(1, (colony.size - FLIGHT_FROM) / 160);
        const count = Math.round(WINGED[0] + (WINGED[1] - WINGED[0]) * big);
        this.wind = this.random() * TAU;
        for (let i = 0; i < count; i++) this.#waiting.push({ at: this.#clock + this.random() * EMERGE, colony });
    }

    update(seconds, width, height) {
        this.#clock += seconds;
        for (const { at, colony } of this.#waiting) if (at <= this.#clock) this.#emerge(colony);
        this.#waiting = this.#waiting.filter(({ at }) => at > this.#clock);
        const S = this.S;
        for (const one of this.list) {
            one.age += seconds;
            one.flap += seconds * (one.age > one.buzz ? 40 : 4);
            if (one.age < one.crawl) {
                one.x += Math.cos(one.angle) * 14 * S * seconds;
                one.y += Math.sin(one.angle) * 14 * S * seconds;
            } else if (one.age > one.buzz) {
                one.z += CLIMB * seconds * (1 + one.z);
                const a = this.wind + Math.sin(one.age * 1.7 + one.seed) * 0.6;
                one.x += Math.cos(a) * one.drift * seconds * (0.3 + one.z);
                one.y += Math.sin(a) * one.drift * seconds * (0.3 + one.z);
                one.angle += Math.sin(one.age * 2.3 + one.seed) * seconds;
            }
        }
        const m = 80 * S;
        this.list = this.list.filter(
            (one) => one.z < 3.2 && one.x > -m && one.y > -m && one.x < width + m && one.y < height + m,
        );
    }

    #emerge(colony) {
        const door = colony.doors[Math.floor(this.random() * colony.doors.length)];
        const angle = this.random() * TAU;
        const queen = this.random() < 0.35;
        const crawl = between(CRAWL, this.random);
        this.list.push({
            x: door.x + Math.cos(angle) * door.r * 0.5,
            y: door.y + Math.sin(angle) * door.r * 0.5,
            angle,
            z: 0, // how high: 0 on the ground
            age: 0,
            crawl,
            buzz: crawl + between(BUZZ, this.random),
            flap: 0,
            seed: this.random() * TAU,
            drift: between(DRIFT, this.random) * this.S,
            size: queen ? 1.5 : 1.05,
            colour: colony.colour,
        });
    }

    clear() {
        this.list = [];
        this.#waiting = [];
    }

    draw(ctx) {
        const S = this.S;
        for (const one of this.list) {
            const fade = Math.min(1, (3.2 - one.z) / 1.2);
            const k = S * one.size * (1 + one.z * 0.9);
            ctx.globalAlpha = fade * Math.max(0, 0.22 - one.z * 0.06) * 4;
            ellipse(
                ctx,
                one.x + (1 + one.z * 16) * S,
                one.y + (2 + one.z * 22) * S,
                5 * k,
                2.6 * k,
                one.angle,
                "rgba(70,45,20,0.25)",
            );
            ctx.globalAlpha = fade;
            this.#body(ctx, one, k);
        }
        ctx.globalAlpha = 1;
    }

    // A winged ant: long clear wings lying over its back on the ground, spread and blurred in the air.
    #body(ctx, one, k) {
        const c = Math.cos(one.angle);
        const s = Math.sin(one.angle);
        const at = (along, side) => [one.x + c * along * k - s * side * k, one.y + s * along * k + c * side * k];
        const [body, light] = one.colour;
        if (one.z < 0.3) {
            ctx.strokeStyle = body;
            ctx.lineWidth = 0.7 * k;
            ctx.lineCap = "round";
            ctx.beginPath();
            for (const [along, reach] of LEGS) {
                for (const side of [-1, 1]) {
                    const swing = Math.sin(one.age * 18 + along + side) * (one.age < one.crawl ? 0.25 : 0);
                    const [x, y] = at(0.4, 0);
                    const a = one.angle + side * (reach + swing);
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + Math.cos(a) * 4.2 * k, y + Math.sin(a) * 4.2 * k);
                }
            }
            ctx.stroke();
        }
        const [gx, gy] = at(-3.6, 0);
        ellipse(ctx, gx, gy, 3.4 * k, 2.3 * k, one.angle, body);
        const [tx, ty] = at(0.4, 0);
        ellipse(ctx, tx, ty, 1.9 * k, 1.4 * k, one.angle, body);
        const [hx, hy] = at(2.9, 0);
        ellipse(ctx, hx, hy, 1.3 * k, 1.2 * k, one.angle, body);
        const [sx, sy] = at(-4.2, -0.9);
        ellipse(ctx, sx, sy, 1.4 * k, 0.6 * k, one.angle, light);
        const flying = one.age > one.buzz;
        const open = one.age < one.crawl ? 0.1 : 0.4 + Math.sin(one.flap) * (flying ? 0.35 : 0.12);
        const [wx, wy] = at(0.6, 0);
        for (const side of [-1, 1]) {
            for (const [length, spread] of [
                [8, 0],
                [6, 0.25],
            ]) {
                const a = one.angle + Math.PI + side * (open + spread);
                const x = wx + Math.cos(a) * length * 0.5 * k;
                const y = wy + Math.sin(a) * length * 0.5 * k;
                ellipse(ctx, x, y, length * 0.55 * k, 1.6 * k, a, WING);
            }
        }
    }
}
