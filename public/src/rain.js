const SHOWER = 12; // seconds a shower lasts
const DROPS = 0.00012; // splashes per px² per second at the height of the shower

// A summer shower: splashes everywhere, the ground darkens, smells wash away and the ants run in.
export class Rain {
    #left = 0;
    #wet = 0; // 0 dry to 1 soaked, drying slowly after

    get falling() {
        return this.#left > 0;
    }

    start() {
        this.#left = SHOWER;
    }

    stop() {
        this.#left = 0;
    }

    // How hard it's raining right now, 0 to 1, easing in and out.
    get strength() {
        if (this.#left <= 0) return 0;
        return Math.min(1, (SHOWER - this.#left) / 1.5, this.#left / 2);
    }

    update(seconds, width, height, effects, random) {
        this.#left = Math.max(0, this.#left - seconds);
        this.#wet = this.falling ? Math.min(1, this.#wet + seconds * 0.5) : Math.max(0, this.#wet - seconds * 0.12);
        if (!effects) return; // no splashes
        const count = width * height * DROPS * this.strength * seconds;
        for (let i = 0; i < count || (i === 0 && random() < count); i++) {
            effects.add(
                "splash",
                random() * width,
                random() * height,
                (5 + random() * 6) * (width > 700 ? 1.2 : 1),
                0.45,
            );
        }
    }

    // A cool, dark wash over everything while the ground is wet.
    draw(ctx, width, height) {
        if (this.#wet <= 0) return;
        ctx.fillStyle = `rgba(40,58,78,${this.#wet * 0.2})`;
        ctx.fillRect(0, 0, width, height);
    }
}
