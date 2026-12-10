import { circle, ellipse } from "./canvas.js";
import { Visitor } from "./visitor.js";

const RED = "#d2452f";
const SHINE = "#e5694f";
const BLACK = "#1d1a17";
const WING = "rgba(238,240,244,0.62)";
const VEIN = "rgba(120,110,100,0.35)";
// Seven spots: one on the seam just behind its neck, three down each side. [x, y, size] of r.
const SPOTS = [
    [0.14, 0.5, 0.17],
    [-0.32, 0.24, 0.15],
    [-0.62, 0.52, 0.12],
];
const HOLD_ON = 3; // ants it takes to keep a ladybird from flying off
const ESCAPE = 0.25; // chance a second that it flies off while fewer ants hold it

// A ladybird out for a stroll. Ants that catch it have to hold on together, or it flies away.
// Tap it and it flies too.
export class Ladybug extends Visitor {
    constructor(options) {
        super({ ...options, name: "ladybird", speed: 16, radius: 9, tough: 7, stay: 24 + options.random() * 12 });
        this.flying = 0; // seconds since it took off
    }

    get catchable() {
        return super.catchable && this.flying === 0;
    }

    get high() {
        return this.flying > 0;
    }

    leave(why) {
        super.leave(why);
        if (why === "tapped") this.flying = 0.001;
    }

    // It doesn't run: it stays put and tries to fly off.
    flinch() {}

    act(seconds) {
        if (this.holders.length) {
            this.step += seconds * 6; // struggling
            if (this.holders.length < HOLD_ON && this.random() < seconds * ESCAPE) {
                this.leave("bitten");
                this.flying = 0.001;
            }
            return;
        }
        this.wander(seconds);
    }

    update(seconds, world) {
        if (this.flying > 0) {
            this.holders = [];
            this.flying += seconds;
            const speed = 60 * this.S * Math.min(3, this.flying * 2);
            this.x += Math.cos(this.angle) * speed * seconds;
            this.y += Math.sin(this.angle) * speed * seconds - 20 * this.S * seconds;
            return;
        }
        super.update(seconds, world);
    }

    get #lift() {
        return Math.min(1, this.flying * 2);
    }

    shadow(ctx, x, y, angle) {
        const lift = this.#lift;
        const S = this.S;
        const r = this.radius * (1 + lift * 0.3);
        ellipse(
            ctx,
            x + (2 + lift * 14) * S,
            y + (3 + lift * 20) * S,
            r,
            r * 0.9,
            angle,
            `rgba(70,45,20,${0.24 - lift * 0.1})`,
        );
    }

    paint(ctx, dead) {
        const lift = this.#lift;
        const r = this.radius * (1 + lift * 0.5); // nearer the eye in the air
        if (lift === 0) this.#legs(ctx, r, dead);
        circle(ctx, r * 1.0, 0, r * 0.3, BLACK);
        circle(ctx, r * 1.12, -r * 0.16, r * 0.07, "#f4efe6");
        circle(ctx, r * 1.12, r * 0.16, r * 0.07, "#f4efe6");
        if (lift > 0) {
            this.#wings(ctx, r, lift);
        } else {
            ellipse(ctx, -r * 0.12, 0, r * 0.88, r * 0.86, 0, dead ? "#b9412f" : RED);
            ellipse(ctx, -r * 0.1, -r * 0.46, r * 0.36, r * 0.14, -0.12, SHINE);
            for (const side of [-1, 1])
                for (const [x, y, size] of SPOTS) circle(ctx, x * r, side * y * r, size * r, BLACK);
            ctx.strokeStyle = BLACK;
            ctx.lineWidth = r * 0.08;
            ctx.beginPath();
            ctx.moveTo(r * 0.6, 0);
            ctx.lineTo(-r * 0.98, 0);
            ctx.stroke();
            circle(ctx, r * 0.5, 0, r * 0.2, BLACK);
        }
        // The black shield behind its head, with its two white patches.
        ellipse(ctx, r * 0.7, 0, r * 0.28, r * 0.58, 0, BLACK);
        ellipse(ctx, r * 0.74, -r * 0.38, r * 0.13, r * 0.11, 0, "#f4efe6");
        ellipse(ctx, r * 0.74, r * 0.38, r * 0.13, r * 0.11, 0, "#f4efe6");
    }

    // Short legs peeping out from under the shell; tucked in when it's dead.
    #legs(ctx, r, dead) {
        ctx.strokeStyle = BLACK;
        ctx.lineWidth = r * 0.12;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = -1; i <= 1; i++) {
            for (const side of [-1, 1]) {
                const swing = dead ? 0 : Math.sin(this.step + i * 2 + (side > 0 ? Math.PI : 0)) * r * 0.14;
                const x = i * r * 0.38;
                if (dead) {
                    ctx.moveTo(x, side * r * 0.6);
                    ctx.lineTo(x + r * 0.15, side * r * 0.98);
                    ctx.lineTo(x - r * 0.05, side * r * 1.05);
                    continue;
                }
                ctx.moveTo(x, side * r * 0.5);
                ctx.lineTo(x + i * r * 0.18 + swing, side * r * 1.02);
                ctx.lineTo(x + i * r * 0.36 + swing * 1.4, side * r * 1.22);
            }
        }
        ctx.stroke();
    }

    // In the air, from above: the thin wings spread out sideways from the shoulders, beating
    // fast, and the red wing cases tilt up and out over them in a V, with the body showing between.
    #wings(ctx, r, lift) {
        const beat = Math.sin(this.flying * 55) * 0.22 * lift;
        for (const side of [-1, 1]) {
            const a = side * (Math.PI / 2 + 0.3 + beat);
            const x = r * 0.3 + Math.cos(a) * r * 0.95 * lift;
            const y = side * r * 0.2 + Math.sin(a) * r * 0.95 * lift;
            ellipse(ctx, x, y, r * (0.4 + 0.65 * lift), r * 0.42, a, WING);
            ctx.strokeStyle = VEIN;
            ctx.lineWidth = r * 0.05;
            ctx.beginPath();
            ctx.moveTo(r * 0.3, side * r * 0.2);
            ctx.lineTo(r * 0.3 + Math.cos(a) * r * 1.7 * lift, side * r * 0.2 + Math.sin(a) * r * 1.7 * lift);
            ctx.stroke();
        }
        ellipse(ctx, -r * 0.2, 0, r * 0.72, r * 0.46, 0, BLACK);
        const open = lift * 0.5;
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(r * 0.55, side * r * 0.06);
            ctx.rotate(-side * open);
            ctx.translate(-r * 0.55, -side * r * 0.06);
            ctx.fillStyle = RED;
            ctx.beginPath();
            ctx.ellipse(-r * 0.12, 0, r * 0.88, r * 0.8, 0, side < 0 ? Math.PI : 0, side < 0 ? 2 * Math.PI : Math.PI);
            ctx.closePath();
            ctx.fill();
            ellipse(ctx, -r * 0.1, side * r * 0.44, r * 0.34, r * 0.13, side * 0.12, SHINE);
            for (const [x, y, size] of SPOTS) circle(ctx, x * r, side * y * r * 0.93, size * r, BLACK);
            ctx.restore();
        }
    }
}
