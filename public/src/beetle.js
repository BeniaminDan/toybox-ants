import { ellipse, circle } from "./canvas.js";
import { Visitor } from "./visitor.js";

const SHELL = "#2d3142";
const DARK = "#1f222c";
const EAT_EVERY = 1.2; // seconds between bites of the food
// Each leg: where it joins the body (x, of r) and which way it points (0 = ahead).
const LEGS = [
    [0.35, 0.75],
    [0.05, 1.5],
    [-0.25, 2.3],
];

// A big shiny beetle that walks up to the ants' food and helps itself. Bitten, it runs for the
// edge, but every ant hanging on slows it down.
export class Beetle extends Visitor {
    #eatIn = EAT_EVERY;

    constructor(options) {
        super({ ...options, name: "beetle", speed: 20, radius: 11, tough: 20, stay: 40 });
    }

    act(seconds, world) {
        const food = world.foods.find((f) => !f.team && f.edible);
        if (!food) return this.wander(seconds);
        if (Math.hypot(food.x - this.x, food.y - this.y) > this.radius + 8 * this.S) {
            this.walk(seconds, food);
            return;
        }
        this.step += seconds * 4;
        if ((this.#eatIn -= seconds) > 0) return;
        this.#eatIn = EAT_EVERY;
        food.take();
    }

    shadow(ctx, x, y, angle) {
        const r = this.radius;
        ellipse(ctx, x + 2.5 * this.S, y + 3.5 * this.S, r * 1.3, r * 0.85, angle, "rgba(70,45,20,0.25)");
    }

    paint(ctx, dead) {
        const S = this.S;
        const r = this.radius;
        ctx.strokeStyle = DARK;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = 1.6 * S;
        ctx.beginPath();
        LEGS.forEach(([x, ahead], i) => {
            for (const side of [-1, 1]) {
                const swing = dead ? 0 : Math.sin(this.step + i * 2 + (side > 0 ? Math.PI : 0)) * 0.2;
                const foot = ahead + swing;
                const knee = foot + (Math.PI / 2 - foot) * 0.5;
                const reach = r * (dead ? 0.75 : 1.15);
                ctx.moveTo(x * r, side * r * 0.3);
                ctx.lineTo(x * r + Math.cos(knee) * r * 0.7, side * (r * 0.3 + Math.sin(knee) * r * 0.7));
                if (dead) ctx.lineTo(x * r + Math.cos(knee) * r * 0.35, side * r * 0.75);
                else ctx.lineTo(x * r + Math.cos(foot) * reach, side * (r * 0.3 + Math.sin(foot) * reach));
            }
        });
        // Feelers, and the jaws it eats with.
        const feel = dead ? 0.3 : 1;
        ctx.moveTo(r * 1.25, -r * 0.2);
        ctx.quadraticCurveTo(r * 1.6, -r * 0.3, r * (1.25 + 0.55 * feel), -r * (0.2 + 0.45 * feel));
        ctx.moveTo(r * 1.25, r * 0.2);
        ctx.quadraticCurveTo(r * 1.6, r * 0.3, r * (1.25 + 0.55 * feel), r * (0.2 + 0.45 * feel));
        ctx.stroke();
        circle(ctx, r * 1.08, 0, r * 0.32, DARK);
        ellipse(ctx, r * 0.62, 0, r * 0.36, r * 0.55, 0, SHELL);
        ellipse(ctx, -r * 0.3, 0, r * 0.95, r * 0.7, 0, SHELL);
        ellipse(ctx, -r * 0.35, -r * 0.34, r * 0.55, r * 0.13, -0.08, "#4b5470");
        ctx.strokeStyle = DARK;
        ctx.lineWidth = 1 * S;
        ctx.beginPath();
        ctx.moveTo(r * 0.6, 0);
        ctx.lineTo(-r * 1.2, 0);
        ctx.stroke();
    }
}
