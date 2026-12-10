import { offscreen } from "./canvas.js";

const REDRAW_EVERY = 3; // frames between redraws; trails change slowly

// Shows a colony's food trails as worn, darker paths on the ground.
export class Trails {
    #frame = 0;

    constructor(scent, rgb) {
        this.scent = scent;
        this.rgb = rgb;
        const { canvas, ctx } = offscreen(scent.cols, scent.rows);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        canvas.width = scent.cols;
        canvas.height = scent.rows;
        this.canvas = canvas;
        this.ctx = ctx;
        this.image = ctx.createImageData(scent.cols, scent.rows);
    }

    draw(ctx) {
        if (this.#frame++ % REDRAW_EVERY === 0) this.#paint();
        const { cols, rows, cell } = this.scent;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.canvas, 0, 0, cols * cell, rows * cell);
    }

    #paint() {
        const pixels = this.image.data;
        const { food, home } = this.scent;
        const [r, g, b] = this.rgb;
        for (let i = 0; i < food.length; i++) {
            const strength = Math.min(1, food[i] * 2.5 + home[i] * 0.35);
            pixels[i * 4] = r;
            pixels[i * 4 + 1] = g;
            pixels[i * 4 + 2] = b;
            pixels[i * 4 + 3] = strength * 95;
        }
        this.ctx.putImageData(this.image, 0, 0);
    }
}
