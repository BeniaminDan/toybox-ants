import { circle, ellipse } from "./canvas.js";
import { FOODS } from "./foods.js";

const SHADOW = "rgba(70,45,20,0.22)";
const GROW = 1.5; // food is drawn bigger than life, like the ants
const BLADES = ["#8cc56a", "#5d9448", "#b5dc7e"];
const SEED = "#efe3b0";

// Each food from above, flat and round like the rest of the toy, shrinking as it's carried off.
// Just dropped, it lands with a little bounce.
export function drawFood(ctx, food, S) {
    const size = food.shown;
    if (size < 0.03 && !food.grows) return;
    ctx.save();
    ctx.translate(food.x, food.y);
    if (food.fall) ctx.scale(1 + food.fall * food.fall * 0.8, 1 + food.fall * food.fall * 0.8);
    ctx.rotate(food.spin);
    PAINT[food.kind](ctx, S * GROW, size, food);
    ctx.restore();
}

const PAINT = {
    beetle: caught,
    spider: caught,
    ladybird: caught,
    crumbs(ctx, S, size, food) {
        // A little heap of crumbs; the outer ones go first.
        const count = Math.ceil(7 * size);
        for (let i = 0; i < count; i++) {
            const a = i * 2.4 + food.spin;
            const d = i === 0 ? 0 : (3 + (i % 3) * 2.2) * S;
            const r = (i === 0 ? 4.2 : 2.6 + ((i * 7) % 3) * 0.5) * S;
            const x = Math.cos(a) * d;
            const y = Math.sin(a) * d;
            ellipse(ctx, x + 1.2 * S, y + 1.8 * S, r, r * 0.85, a, SHADOW);
            ellipse(ctx, x, y, r, r * 0.85, a, "#c58b45");
            ellipse(ctx, x - r * 0.15, y - r * 0.2, r * 0.7, r * 0.55, a, "#dfae68");
        }
    },
    sugar(ctx, S, size) {
        const r = (3 + 6 * size) * S;
        roundRect(ctx, -r + 1.5 * S, -r + 2.2 * S, r * 2, r * 2, r * 0.3, SHADOW);
        roundRect(ctx, -r, -r, r * 2, r * 2, r * 0.3, "#ece4d6");
        roundRect(ctx, -r * 0.8, -r * 0.85, r * 1.5, r * 1.45, r * 0.25, "#fbf8f0");
        for (let i = 0; i < 5; i++)
            circle(ctx, r * 1.2 * Math.cos(i * 1.7), r * 1.25 * Math.sin(i * 2.3), 0.9 * S, "#fbf8f0");
    },
    berry(ctx, S, size) {
        const r = (3.5 + 7.5 * size) * S;
        ellipse(ctx, 1.5 * S, 2.4 * S, r, r * 0.92, 0, SHADOW);
        ctx.fillStyle = "#d2452f";
        ctx.beginPath();
        ctx.moveTo(0, r * 1.05);
        ctx.bezierCurveTo(-r * 1.25, r * 0.2, -r * 0.95, -r * 0.95, 0, -r * 0.8);
        ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.25, r * 0.2, 0, r * 1.05);
        ctx.fill();
        ellipse(ctx, -r * 0.35, -r * 0.2, r * 0.28, r * 0.42, 0.3, "#e46a4f");
        for (let i = 0; i < 9; i++) {
            const a = i * 2.1;
            const d = r * (0.2 + (i % 3) * 0.22);
            ellipse(ctx, Math.cos(a) * d * 0.8, Math.sin(a) * d * 0.8 + r * 0.15, 0.7 * S, 0.45 * S, a, "#f2c14e");
        }
        for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i - 2) * 0.55;
            ellipse(ctx, Math.cos(a) * r * 0.45, -r * 0.75 + Math.sin(a) * r * 0.25, r * 0.38, r * 0.16, a, "#4f854a");
        }
    },
    honey(ctx, S, size) {
        const r = (3 + 8 * size) * S;
        ellipse(ctx, 0, 0, r * 1.15, r, 0.3, "#d08a1c");
        ellipse(ctx, -r * 0.08, -r * 0.08, r * 0.95, r * 0.82, 0.3, "#e8a630");
        ellipse(ctx, -r * 0.35, -r * 0.35, r * 0.35, r * 0.22, -0.4, "#f8d982");
    },
    leaf(ctx, S, size) {
        const r = (6 + 12 * size) * S;
        ctx.fillStyle = SHADOW;
        leafPath(ctx, 1.5 * S, 2.4 * S, r);
        ctx.fill();
        ctx.fillStyle = "#79a85a";
        leafPath(ctx, 0, 0, r);
        ctx.fill();
        ctx.strokeStyle = "#5c8a44";
        ctx.lineWidth = 1.1 * S;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-r * 1.25, 0);
        ctx.lineTo(r * 0.85, 0);
        for (let i = -2; i <= 2; i++) {
            if (i === 0) continue;
            const x = (i / 3) * r * 0.9;
            ctx.moveTo(x - r * 0.1, 0);
            ctx.lineTo(x + r * 0.25, Math.sign(i) * r * 0.32);
            ctx.moveTo(x - r * 0.1, 0);
            ctx.lineTo(x + r * 0.25, -Math.sign(i) * r * 0.32);
        }
        ctx.stroke();
    },
    grass(ctx, S, size, food) {
        // Young grass, like the tufts on the ground: cut down to a stub by the ants and growing
        // back. Grown tall again, it goes to seed.
        ctx.lineCap = "round";
        ctx.lineWidth = 1.5 * S;
        for (const shadow of [true, false]) {
            const shift = shadow ? 1.2 * S : 0;
            for (let i = 0; i < 9; i++) {
                const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.2 + Math.sin(i * 5) * 0.15;
                const l = (2 + 14 * size) * S * (0.65 + 0.35 * Math.sin(i * 2.3 + 1) ** 2);
                const x = (i - 4) * 0.7 * S + shift;
                const y = shift;
                const tipX = x + Math.cos(a) * l;
                const tipY = y + Math.sin(a) * l;
                ctx.strokeStyle = shadow ? SHADOW : BLADES[i % 3];
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.6, tipX, tipY);
                ctx.stroke();
                if (!shadow && food.ripe && i % 3 === 1)
                    ellipse(ctx, tipX, tipY, 1.1 * S, 2 * S, a + Math.PI / 2, SEED);
            }
        }
    },
    cookie(ctx, S, size, food) {
        const r = (FOODS.cookie.radius / GROW) * S * (0.4 + 0.6 * size);
        ellipse(ctx, 2 * S, 3 * S, r, r * 0.95, 0, SHADOW);
        circle(ctx, 0, 0, r, "#b97f40");
        circle(ctx, -r * 0.06, -r * 0.08, r * 0.88, "#d39a58");
        for (let i = 0; i < 6; i++) {
            const a = i * 1.9 + food.spin;
            const d = r * (0.25 + (i % 3) * 0.2);
            ellipse(ctx, Math.cos(a) * d, Math.sin(a) * d, r * 0.13, r * 0.1, a, "#5a3a22");
        }
    },
};

// A creature the ants caught, legs curled up, as it was drawn alive.
function caught(ctx, S, size, food) {
    ctx.scale(size, size);
    food.body.drawDead(ctx);
}

function leafPath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.95, y);
    ctx.quadraticCurveTo(x - r * 0.2, y - r * 0.62, x + r, y);
    ctx.quadraticCurveTo(x - r * 0.2, y + r * 0.62, x - r * 0.95, y);
    ctx.moveTo(x - r * 0.95, y);
    ctx.lineTo(x - r * 1.3, y);
}

function roundRect(ctx, x, y, w, h, r, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
}
