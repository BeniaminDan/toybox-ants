const MOST = 6; // handfuls of food you can hold
const REFILL = 12; // seconds for one more handful

// The food you have to give. It runs out and comes back slowly, so the ants have to find most of
// their food themselves.
export class Pouch {
    #wait = 0;
    #listeners = new Set();

    constructor() {
        this.left = MOST;
        this.most = MOST;
    }

    get nextIn() {
        return Math.max(1, Math.ceil(REFILL - this.#wait));
    }

    take() {
        if (this.left <= 0) return false;
        this.left--;
        this.#tell();
        return true;
    }

    update(seconds) {
        if (this.left >= MOST) {
            this.#wait = 0;
            return;
        }
        if ((this.#wait += seconds) < REFILL) return;
        this.#wait = 0;
        this.left++;
        this.#tell();
    }

    // Calls `fn` now and on every change; returns a function that stops it.
    listen(fn) {
        this.#listeners.add(fn);
        fn(this.left);
        return () => this.#listeners.delete(fn);
    }

    #tell() {
        for (const fn of this.#listeners) fn(this.left);
    }
}
