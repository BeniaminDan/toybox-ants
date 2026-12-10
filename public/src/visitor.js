import { turnTo } from "./maths.js";
import { Food } from "./foods.js";

const MOST_HOLDING = 12; // ants that can hang on to one visitor at once
const DRAG = 0.22; // how much each ant hanging on slows it down

// What every visitor shares: it walks in from an edge, goes about its business, and leaves for
// the nearest edge when its time is up or it's tapped. Ants that catch it hang on and bite, and
// once it has had enough bites it dies and they drag it home.
export class Visitor {
    constructor({ width, height, S, random, name, speed, radius, tough, stay }) {
        Object.assign(this, { width, height, S, random, name, tough });
        const side = Math.floor(random() * 4);
        const along = random();
        const starts = [
            [along * width, -30 * S],
            [width + 30 * S, along * height],
            [along * width, height + 30 * S],
            [-30 * S, along * height],
        ];
        [this.x, this.y] = starts[side];
        this.angle = Math.atan2(height / 2 - this.y, width / 2 - this.x);
        this.speed = speed * S;
        this.radius = radius * S;
        this.stay = stay;
        this.step = 0;
        this.hurt = 0; // bites so far, in ant-seconds
        this.holders = []; // ants hanging on to it
        this.dead = false;
        this.leaving = null; // why it left: "time", "tapped" or "bitten"
    }

    get gone() {
        const m = 60 * this.S;
        const out = this.x < -m || this.y < -m || this.x > this.width + m || this.y > this.height + m;
        return out && this.leaving !== null;
    }

    // Whether ants can go for it at all.
    get catchable() {
        return !this.dead;
    }

    // Ants won't go near it on their own (a spider nobody has hold of yet).
    get scary() {
        return false;
    }

    // Whether there's room for one more ant to hang on.
    get roomy() {
        return this.catchable && this.holders.length < MOST_HOLDING;
    }

    // Drawn above the ants (a ladybird in the air).
    get high() {
        return false;
    }

    touched(x, y) {
        return this.catchable && Math.hypot(x - this.x, y - this.y) < this.radius * 2.4;
    }

    leave(why) {
        if (this.leaving !== null) return;
        this.leaving = why;
        const { x, y, width: W, height: H } = this;
        const exits = [
            [-Math.PI / 2, y],
            [0, W - x],
            [Math.PI / 2, H - y],
            [Math.PI, x],
        ];
        exits.sort((a, b) => a[1] - b[1]);
        this.angle = exits[0][0];
    }

    // An ant takes hold. Returns false if there's no room.
    grab(ant) {
        if (!this.roomy) return false;
        this.holders.push(ant);
        this.flinch();
        return true;
    }

    // What it does when first bitten; most try to get away.
    flinch() {
        this.leave("bitten");
    }

    bite(seconds) {
        this.hurt += seconds;
        if (this.hurt >= this.tough) this.dead = true;
    }

    // Walks on, turning towards a point if given; returns true once there. Ants hanging on slow it.
    walk(seconds, target, hurry = 1) {
        if (target)
            this.angle +=
                turnTo(this.angle, Math.atan2(target.y - this.y, target.x - this.x)) * Math.min(1, seconds * 3);
        const speed = this.speed * Math.max(0, hurry - this.holders.length * DRAG);
        this.x += Math.cos(this.angle) * speed * seconds;
        this.y += Math.sin(this.angle) * speed * seconds;
        this.step += seconds * Math.max(speed, this.holders.length ? this.speed : 0) * 0.6;
        return target ? Math.hypot(target.x - this.x, target.y - this.y) < this.radius : false;
    }

    // Strolls about, drifting back towards the middle near the edges.
    wander(seconds) {
        const { x, y, width: W, height: H } = this;
        const near = x < 80 || y < 80 || x > W - 80 || y > H - 120;
        const back = Math.atan2(H / 2 - y, W / 2 - x);
        this.angle += (this.random() - 0.5) * seconds * 3 + (near ? turnTo(this.angle, back) * seconds * 2 : 0);
        this.walk(seconds, null);
    }

    update(seconds, world) {
        if (this.dead) return;
        this.holders = this.holders.filter((ant) => ant.state === "bite" && ant.prey === this);
        if (this.leaving !== null) return this.walk(seconds, null, this.leaving === "time" ? 1 : 2);
        if (!this.holders.length) this.stay -= seconds; // it won't wander off while held
        if (this.stay <= 0) return this.leave("time");
        this.act(seconds, world);
    }

    // Dead, it becomes food where it fell, and the ants still holding it start dragging it home.
    toFood() {
        const food = new Food(this.name, this.x, this.y, this.angle);
        food.body = this;
        for (const ant of this.holders) {
            if (ant.state !== "bite") continue; // killed while holding on
            if (!food.canJoin()) {
                ant.letGo();
                continue;
            }
            ant.state = "team";
            ant.prey = null;
            ant.food = food;
            ant.slot = Math.atan2(ant.y - food.y, ant.x - food.x);
            food.team.push(ant);
        }
        return food;
    }

    // Drawn where it stands; `dead` curls its legs up, for when it's food.
    draw(ctx) {
        this.shadow(ctx, this.x, this.y, this.angle);
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        this.paint(ctx, false);
        ctx.restore();
    }

    // Drawn as food, already moved and turned into place.
    drawDead(ctx) {
        this.shadow(ctx, 0, 0, 0);
        this.paint(ctx, true);
    }
}
