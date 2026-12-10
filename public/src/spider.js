import { TAU, between } from "./maths.js";
import { ellipse, circle } from "./canvas.js";
import { Visitor } from "./visitor.js";

const BODY = "#3a3532";
const DARK = "#2e2a27";
const SCARY_UNTIL = 2; // ants hanging on before the others stop being afraid of it
const BITE_BACK = [0.6, 1.2]; // seconds between its bites at the ants holding it
const KILLS = 0.6; // chance each bite kills an ant
// Each leg: which way it points (0 = ahead) and how long it is, in px before scaling.
const LEGS = [
    [0.6, 20],
    [1.2, 17],
    [1.95, 16],
    [2.55, 20],
];

// A spider that scuttles in and lurks by the ants' roads. Ants keep away and drop what they
// carry if it comes close, until soldiers grab it; then everyone piles on, and it bites back.
export class Spider extends Visitor {
    #biteIn = BITE_BACK[0];

    constructor(options) {
        super({ ...options, name: "spider", speed: 55, radius: 9, tough: 30, stay: 22 });
        this.spot = null; // where it lurks
        this.dash = 0; // seconds until its next little dash
    }

    get scary() {
        return this.catchable && this.leaving === null && this.holders.length < SCARY_UNTIL;
    }

    // It stands and fights.
    flinch() {}

    act(seconds, world) {
        if (this.holders.length) return this.#fight(seconds, world);
        this.spot ??= world.busySpot();
        if ((this.dash -= seconds) <= 0) {
            // Every few seconds it darts a little way along, then waits again.
            this.dash = 2 + this.random() * 3;
            const a = this.random() * TAU;
            this.spot = { x: this.spot.x + Math.cos(a) * 30 * this.S, y: this.spot.y + Math.sin(a) * 30 * this.S };
        }
        if (Math.hypot(this.spot.x - this.x, this.spot.y - this.y) > 4 * this.S) this.walk(seconds, this.spot);
    }

    #fight(seconds, world) {
        this.step += seconds * 8;
        this.angle += (this.random() - 0.5) * seconds * 4;
        if ((this.#biteIn -= seconds) > 0) return;
        this.#biteIn = between(BITE_BACK, this.random);
        if (this.random() < KILLS) world.kill(this.holders[Math.floor(this.random() * this.holders.length)]);
    }

    shadow(ctx, x, y, angle) {
        const r = this.radius;
        ellipse(ctx, x + 3 * this.S, y + 4 * this.S, r * 1.5, r * 1.05, angle, "rgba(70,45,20,0.22)");
    }

    paint(ctx, dead) {
        const S = this.S;
        const r = this.radius;
        // Each leg rises to a knee further out to the side than its foot, so front legs bend
        // forwards and back legs backwards. A dead spider's legs curl in under it.
        ctx.strokeStyle = DARK;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = 1.5 * S;
        ctx.beginPath();
        LEGS.forEach(([ahead, length], i) => {
            for (const side of [-1, 1]) {
                const swing = dead ? 0 : Math.sin(this.step * 1.3 + i * 1.6 + (side > 0 ? Math.PI : 0)) * 0.12;
                const foot = ahead + swing;
                const knee = foot + (Math.PI / 2 - foot) * 0.35;
                const reach = length * S * (dead ? 0.5 : 1);
                const kneeReach = length * S * (dead ? 0.42 : 0.55);
                const x = r * 0.45;
                ctx.moveTo(x, 0);
                ctx.lineTo(x + Math.cos(knee) * kneeReach, side * Math.sin(knee) * kneeReach);
                if (dead) {
                    const curl = knee + (Math.PI / 2 - knee) * -0.6;
                    ctx.lineTo(x + Math.cos(curl) * reach * 0.6, side * Math.sin(curl) * reach * 0.6);
                } else ctx.lineTo(x + Math.cos(foot) * reach, side * Math.sin(foot) * reach);
            }
        });
        ctx.moveTo(r * 0.85, -r * 0.18);
        ctx.lineTo(r * 1.25, -r * 0.3);
        ctx.moveTo(r * 0.85, r * 0.18);
        ctx.lineTo(r * 1.25, r * 0.3);
        ctx.stroke();
        ellipse(ctx, -r * 0.7, 0, r * 0.95, r * 0.8, 0, BODY);
        ellipse(ctx, r * 0.45, 0, r * 0.55, r * 0.47, 0, DARK);
        for (const [x, y] of [
            [-0.95, -0.28],
            [-0.95, 0.28],
            [-0.5, 0],
            [-1.3, 0],
        ])
            circle(ctx, x * r, y * r, r * 0.13, "#8d8273");
    }
}
