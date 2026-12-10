const FADE_EVERY = 0.1; // seconds between fades; fading every frame costs more and looks the same

// The smells one colony leaves on the ground, kept on a grid of small cells: "food" marks the way
// to something to eat, laid by ants carrying it home; "home" marks the way back, laid by ants
// heading out.
export class Scent {
    #wait = 0;

    constructor(width, height, cell) {
        this.cell = cell;
        this.cols = Math.max(1, Math.ceil(width / cell));
        this.rows = Math.max(1, Math.ceil(height / cell));
        this.food = new Float32Array(this.cols * this.rows);
        this.home = new Float32Array(this.cols * this.rows);
    }

    // The grid cell under a point, or -1 off the grid.
    index(x, y) {
        const col = Math.floor(x / this.cell);
        const row = Math.floor(y / this.cell);
        if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return -1;
        return row * this.cols + col;
    }

    at(grid, x, y) {
        const i = this.index(x, y);
        return i < 0 ? 0 : grid[i];
    }

    lay(grid, x, y, amount) {
        const i = this.index(x, y);
        if (i >= 0) grid[i] = Math.min(1, grid[i] + amount);
    }

    // Smells fade by `rate` per second; rain makes them fade much faster.
    fade(seconds, rate) {
        this.#wait += seconds;
        if (this.#wait < FADE_EVERY) return;
        const keep = Math.exp(-this.#wait * rate);
        this.#wait = 0;
        for (let i = 0; i < this.food.length; i++) {
            this.food[i] *= keep;
            this.home[i] *= keep;
        }
    }
}
