// Sorts ants into a grid of square buckets each frame, so finding the ants near a point only
// looks at a few buckets instead of every ant on screen.
export class Neighbours {
    #heads = new Int32Array(0);
    #next = new Int32Array(0);
    #list = [];

    constructor(size) {
        this.size = size;
    }

    fill(ants, width, height) {
        this.cols = Math.ceil(width / this.size) + 1;
        this.rows = Math.ceil(height / this.size) + 1;
        if (this.#heads.length < this.cols * this.rows) this.#heads = new Int32Array(this.cols * this.rows);
        if (this.#next.length < ants.length) this.#next = new Int32Array(ants.length * 2);
        this.#heads.fill(-1);
        this.#list = ants;
        for (let i = 0; i < ants.length; i++) {
            const cell = this.#cell(ants[i].x, ants[i].y);
            this.#next[i] = this.#heads[cell];
            this.#heads[cell] = i;
        }
    }

    #cell(x, y) {
        const col = Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.size)));
        const row = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.size)));
        return row * this.cols + col;
    }

    // The first ant within `reach` of a point that passes `test`, or null.
    find(x, y, reach, test) {
        const col = Math.floor(x / this.size);
        const row = Math.floor(y / this.size);
        for (let r = row - 1; r <= row + 1; r++) {
            for (let c = col - 1; c <= col + 1; c++) {
                if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) continue;
                for (let i = this.#heads[r * this.cols + c]; i >= 0; i = this.#next[i]) {
                    const ant = this.#list[i];
                    if (Math.hypot(ant.x - x, ant.y - y) <= reach && test(ant)) return ant;
                }
            }
        }
        return null;
    }
}
