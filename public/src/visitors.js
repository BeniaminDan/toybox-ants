import { Ladybug } from "./ladybug.js";
import { Beetle } from "./beetle.js";
import { Spider } from "./spider.js";
import { turnTo, between } from "./maths.js";

const FIRST = [18, 28]; // seconds before the first visitor
const EVERY = [30, 60]; // seconds between visitors after that
const MOST = 2; // visitors at once
const SCARE = 45; // px from a spider nobody holds at which ants drop everything and run, before scaling

// Who comes to visit and when: a beetle if there's food lying about, otherwise a ladybird or a
// spider, as the ground suits them. Those the ants kill become food; those that get away are gone.
export class Visitors {
    #nextIn;

    constructor(random) {
        this.random = random;
        this.list = [];
        this.#nextIn = between(FIRST, random);
    }

    update(seconds, world) {
        for (const visitor of this.list) visitor.update(seconds, world);
        for (const visitor of this.list) {
            if (visitor.dead) this.#caught(visitor, world);
            else if (visitor.gone && visitor.leaving === "bitten") world.news(`The ${visitor.name} got away`);
        }
        this.list = this.list.filter((visitor) => !visitor.dead && !visitor.gone);
        if ((this.#nextIn -= seconds) > 0 || this.list.length >= MOST || world.raining) return;
        this.#nextIn = between(EVERY, this.random);
        this.list.push(this.#pick(world));
    }

    #caught(visitor, world) {
        const food = visitor.toFood();
        world.foods.push(food);
        world.stats.caught++;
        world.effects.add("ring", food.x, food.y, 34 * world.S, 0.9);
        world.news(`The ants caught a ${visitor.name}!`);
    }

    #pick(world) {
        const options = { width: world.width, height: world.height, S: world.S, random: this.random };
        if (world.foods.some((food) => !food.team && food.edible) && this.random() < 0.45) return new Beetle(options);
        return this.random() < world.traits.ladybirds ? new Ladybug(options) : new Spider(options);
    }

    // The nearest visitor an ant could go for. Only the bold go for a spider nobody holds yet.
    preyNear(x, y, reach, bold) {
        let best = null;
        let bestDistance = reach;
        for (const visitor of this.list) {
            if (!visitor.roomy || (visitor.scary && !bold)) continue;
            const d = Math.hypot(visitor.x - x, visitor.y - y);
            if (d < bestDistance) {
                best = visitor;
                bestDistance = d;
            }
        }
        return best;
    }

    // Until soldiers have hold of a spider, other ants keep away and drop everything if it comes close.
    scare(ant, world) {
        for (const visitor of this.list) {
            if (!visitor.scary || Math.hypot(ant.x - visitor.x, ant.y - visitor.y) > SCARE * world.S) continue;
            ant.angle += turnTo(ant.angle, Math.atan2(ant.y - visitor.y, ant.x - visitor.x)) * 0.5;
            world.spill(ant);
        }
    }

    // A tap on a visitor sends it off.
    shoo(x, y) {
        const visitor = this.list.find((v) => v.touched(x, y));
        visitor?.leave("tapped");
        return visitor ?? null;
    }

    clear() {
        for (const visitor of this.list) visitor.leave("time");
    }

    draw(ctx, high) {
        for (const visitor of this.list) if (visitor.high === high) visitor.draw(ctx);
    }
}
