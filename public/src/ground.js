import { TAU } from "./maths.js";
import { offscreen, circle, ellipse } from "./canvas.js";

const GREENS = ["#4f854a", "#2f5d37", "#6a9a55"];
const FLOWERS = ["rgba(244,239,230,0.8)", "rgba(242,193,78,0.85)"];

// The ground seen from above, painted once: bare soil, or a patch of grass with a picnic blanket.
// `clear` is where the nest is, kept free of grass. Gives back the picture, and where the
// blanket is, if there's room for one.
export function paintGround(look, width, height, S, clear, random) {
    const { canvas, ctx } = offscreen(width, height);
    if (look !== "picnic") {
        paintSoil(ctx, width, height, S, random);
        return { canvas, blanket: null };
    }
    paintGrass(ctx, width, height, S, clear, random);
    return { canvas, blanket: paintBlanket(ctx, width, height, S, clear) };
}

function paintSoil(g, W, H, S, random) {
    const soil = g.createLinearGradient(0, 0, W, H);
    soil.addColorStop(0, "#d2b98d");
    soil.addColorStop(1, "#bfa074");
    g.fillStyle = soil;
    g.fillRect(0, 0, W, H);
    speckle(g, W, H, S, random, ["rgba(140,105,64,0.22)", "rgba(250,240,220,0.35)"], 260);
    for (let i = 0; i < (W * H) / 9000; i++) {
        const r = (0.8 + random() * 1.8) * S;
        ellipse(g, random() * W, random() * H, r, r * 0.8, random() * TAU, random() < 0.5 ? "#c4a678" : "#dcc69e");
    }
    for (let i = 0; i < Math.max(4, (W * H) / 60000); i++) tuft(g, ...edgePoint(W, H, random), S, random);
    for (let i = 0; i < (W * H) / 140000; i++) clover(g, random() * W, random() * H, S, random);
    for (let i = 0; i < (W * H) / 200000; i++) twig(g, random() * W, random() * H, S, random);
}

function paintGrass(g, W, H, S, clear, random) {
    const grass = g.createLinearGradient(0, 0, W, H);
    grass.addColorStop(0, "#4b7a52");
    grass.addColorStop(1, "#365e43");
    g.fillStyle = grass;
    g.fillRect(0, 0, W, H);
    g.lineWidth = 1.2;
    for (let i = 0; i < (W * H) / 700; i++) {
        const x = random() * W;
        const y = random() * H;
        const blade = (3 + random() * 5) * S;
        g.strokeStyle = random() < 0.5 ? "rgba(127,176,105,0.22)" : "rgba(20,40,28,0.22)";
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (random() - 0.5) * 3, y - blade);
        g.stroke();
    }
    for (let i = 0; i < (W * H) / 9000; i++) circle(g, random() * W, random() * H, 1.4 * S, FLOWERS[i % 2]);

    // A worn, bare patch round the nest.
    const r = clear.r;
    ellipse(g, clear.x, clear.y, r * 1.08, r * 0.92, 0.2, "#8f7650");
    ellipse(g, clear.x, clear.y, r, r * 0.85, 0.2, "#c8ad80");
    speckle(g, W, H, S, random, ["rgba(140,105,64,0.25)"], 900, clear);
}

// A gingham blanket in a corner of the field, clear of the nest.
function paintBlanket(g, W, H, S, clear) {
    const landscape = W >= H;
    const w = landscape ? Math.min(clear.x - clear.r * 1.4, 400 * S) : Math.min(W * 0.8, 360 * S);
    const h = landscape ? Math.min(H * 0.45, 300 * S) : Math.min(clear.y - clear.r * 1.3 - 70 * S, 240 * S);
    if (w < 120 * S || h < 100 * S) return null;
    const x = landscape ? -w * 0.1 : W - w * 0.9;
    const y = landscape ? H - h - 120 * S : 70 * S;
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(landscape ? 0.05 : -0.05);
    g.fillStyle = "rgba(20,40,28,0.3)";
    g.fillRect(-w / 2 + 5 * S, -h / 2 + 7 * S, w, h);
    g.fillStyle = "#f4efe6";
    g.fillRect(-w / 2, -h / 2, w, h);
    const check = 26 * S;
    g.fillStyle = "rgba(200,85,61,0.45)";
    for (let i = 0; i * check < w; i += 2) g.fillRect(-w / 2 + i * check, -h / 2, check, h);
    for (let j = 0; j * check < h; j += 2) g.fillRect(-w / 2, -h / 2 + j * check, w, check);
    g.restore();
    return { x, y, w, h };
}

function speckle(g, W, H, S, random, colours, per, inside) {
    for (let i = 0; i < ((W * H) / per) * 4; i++) {
        const x = random() * W;
        const y = random() * H;
        if (inside && Math.hypot(x - inside.x, y - inside.y) > inside.r * 0.85) continue;
        g.fillStyle = colours[i % colours.length];
        g.fillRect(x, y, S, S);
    }
}

// A point near one of the edges, where grass grows thicker.
function edgePoint(W, H, random) {
    const side = Math.floor(random() * 4);
    const along = random();
    const inset = random() * 40;
    if (side === 0) return [along * W, inset];
    if (side === 1) return [W - inset, along * H];
    if (side === 2) return [along * W, H - inset];
    return [inset, along * H];
}

function tuft(g, x, y, S, random) {
    g.lineCap = "round";
    for (let i = 0; i < 14; i++) {
        const a = -Math.PI / 2 + (random() - 0.5) * 2.2;
        const length = (8 + random() * 14) * S;
        g.strokeStyle = GREENS[i % 3];
        g.lineWidth = 2.2 * S;
        g.beginPath();
        g.moveTo(x + (random() - 0.5) * 8 * S, y);
        g.quadraticCurveTo(
            x + Math.cos(a) * length * 0.5,
            y + Math.sin(a) * length * 0.6,
            x + Math.cos(a) * length,
            y + Math.sin(a) * length,
        );
        g.stroke();
    }
}

function clover(g, x, y, S, random) {
    for (let i = 0; i < 4; i++) {
        const cx = x + (random() - 0.5) * 30 * S;
        const cy = y + (random() - 0.5) * 30 * S;
        const turn = random() * TAU;
        for (let leaf = 0; leaf < 3; leaf++) {
            const a = turn + (leaf * TAU) / 3;
            circle(g, cx + Math.cos(a) * 2.6 * S, cy + Math.sin(a) * 2.6 * S, 2.8 * S, leaf ? "#6a9a55" : "#5d8c4b");
        }
    }
}

function twig(g, x, y, S, random) {
    const a = random() * TAU;
    const length = (20 + random() * 30) * S;
    g.lineCap = "round";
    g.strokeStyle = "rgba(70,45,20,0.18)";
    g.lineWidth = 3 * S;
    g.beginPath();
    g.moveTo(x + 1.5 * S, y + 2 * S);
    g.lineTo(x + Math.cos(a) * length + 1.5 * S, y + Math.sin(a) * length + 2 * S);
    g.stroke();
    g.strokeStyle = "#8a6440";
    g.lineWidth = 2.6 * S;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * length, y + Math.sin(a) * length);
    g.moveTo(x + Math.cos(a) * length * 0.5, y + Math.sin(a) * length * 0.5);
    g.lineTo(x + Math.cos(a + 0.6) * length * 0.75, y + Math.sin(a + 0.6) * length * 0.75);
    g.stroke();
}
