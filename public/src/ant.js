import { TAU, turnTo } from "./maths.js";

const SPEED = 38; // px a second, before scaling
const SENSE = 10; // px ahead an ant smells
const SENSE_SIDE = 0.55; // radians between its feelers
const TURN = 7; // how hard it leans towards a smell
const WANDER = 6; // how much it wanders with no smell to go on
const FRESH = 16; // seconds a trip's smell takes to fade to a third
const SEE = 34; // px an ant can see food from
const SIP = 1.4; // seconds to drink a sip
const DIG = 0.3; // chance an ant leaving the nest carries out a grain of soil
const NEAR_DOOR = 40; // px from its door where a homing ant stops wandering and goes straight in
const CHASE = 170; // px a soldier will go after a visitor or a raider from
const HUNT = 60; // px a worker will go after a visitor from

// What each kind of ant is like: how fast, how big, how long it searches before heading home.
export const KINDS = {
    worker: { speed: 1, size: 1, giveUp: 30 },
    soldier: { speed: 0.85, size: 1.3, giveUp: 14 },
    scout: { speed: 1.35, size: 0.95, giveUp: 60 },
};

// One ant. It searches, follows smells, remembers where it found food, takes food home and rests
// inside for a bit. Workers and soldiers go for any creature that comes near; soldiers from
// further off, and they take on raiders too. Scouts range far and lay strong trails.
// States: "out" searching, "back" heading home, "sip" drinking, "team" pulling a cookie or a catch,
// "bridge" holding on in a living bridge, "fight" locked with a raider, "bite" hanging on to a
// creature, "dig" carrying soil out of the nest, "tidy" carrying a fallen ant to the rubbish heap,
// "inside" resting in the nest.
export class Ant {
    constructor(colony, x, y, angle, random, kind = "worker") {
        this.colony = colony;
        this.kind = kind;
        this.x = x;
        this.y = y;
        this.angle = angle; // where it's heading
        this.facing = angle; // where it's drawn facing: eases after the heading, so turns never snap
        this.state = "out";
        this.load = null; // the kind of food it carries
        this.memory = null; // where it last found food, { x, y }
        this.trip = 0; // seconds since it last left something
        this.rest = 0;
        this.pause = 0; // seconds standing still, greeting another ant
        this.calm = 0; // seconds before it can meet another ant again
        this.step = random() * TAU; // where its legs are in their swing
        this.size = KINDS[kind].size * (1 + random() * 0.2);
        this.slot = 0; // its place round a cookie or along a bridge
        this.food = null; // the cookie it's pulling
        this.prey = null; // the creature it's hanging on to
        this.target = null; // where it's taking soil or a fallen ant
        this.carried = null; // the colour of the fallen ant it carries
    }

    get visible() {
        return this.state !== "inside";
    }

    // Free to be asked to do something else: walking about, not carrying, not holding on.
    get free() {
        return (this.state === "out" || this.state === "back") && !this.load;
    }

    update(seconds, world) {
        this.#act(seconds, world);
        this.facing += turnTo(this.facing, this.angle) * Math.min(1, seconds * 14);
    }

    #act(seconds, world) {
        this.calm = Math.max(0, this.calm - seconds);
        if (this.state === "inside") return this.#wait(seconds, world);
        if (this.state === "bite") return this.#bite(seconds, world);
        if (this.state === "dig" || this.state === "tidy") return this.#errand(seconds, world);
        if (this.state === "team" || this.state === "bridge" || this.state === "fight") return;
        if (this.state === "sip") {
            this.rest -= seconds;
            if (this.rest <= 0) this.#turnHome("honey");
            return;
        }
        if (this.pause > 0) {
            this.pause -= seconds;
            this.step += seconds * 3; // feelers still twitch
            return;
        }
        this.trip += seconds;
        if (world.raining && this.state === "out") this.state = "back";
        const soldier = this.kind === "soldier";
        const hunts = this.kind !== "scout" && !this.load;
        const target = hunts ? world.targetNear(this, (soldier ? CHASE : HUNT) * world.S, soldier) : null;
        if (target) this.#chase(target, seconds, world);
        else if (this.state === "out") this.#search(seconds, world);
        else this.#goHome(seconds, world);
        this.#walk(seconds, world);
    }

    // Lets go of a cookie, a bridge or a creature and goes back to searching.
    letGo() {
        this.food = null;
        this.prey = null;
        if (this.state === "dig" || this.state === "tidy") this.load = null;
        this.state = "out";
        this.trip = 0;
        this.angle += Math.PI;
    }

    // Drops what it carries, after a scare or a scuffle.
    drop() {
        if (this.state === "dig" || this.state === "tidy") {
            this.load = null; // soil and the fallen aren't food: just let go
            this.state = "out";
            return null;
        }
        const load = this.load;
        this.load = null;
        if (this.state === "back") this.state = "out";
        return load;
    }

    // Stands still for a moment, facing another ant, feelers touching.
    greet(other, random) {
        this.pause = 0.35 + random() * 0.25;
        this.calm = 3;
        this.angle = Math.atan2(other.y - this.y, other.x - this.x);
    }

    // Steps out of the nest straight away, heading for a spot another ant just told it about.
    callOut(memory, random) {
        this.rest = Math.min(this.rest, 0.2 + random() * 0.6);
        this.memory = memory;
    }

    #wait(seconds, world) {
        this.rest -= seconds;
        if (this.rest > 0) return;
        if (world.raining) {
            this.rest = 0.5 + world.random() * 5; // so they trickle out once it stops, not all at once
            return;
        }
        const door = this.colony.anyDoor();
        const angle = this.memory ? Math.atan2(this.memory.y - door.y, this.memory.x - door.x) : world.random() * TAU;
        this.x = door.x + Math.cos(angle) * door.r * 0.5;
        this.y = door.y + Math.sin(angle) * door.r * 0.5;
        this.angle = this.facing = angle;
        this.state = "out";
        this.trip = 0;
        if (world.raining || world.random() > DIG) return;
        // Brings out a grain of soil from the digging below and drops it a little way off.
        const a = angle + (world.random() - 0.5) * 0.8;
        const d = door.r + (4 + world.random() * 14) * world.S;
        this.state = "dig";
        this.load = "grain";
        this.target = { x: door.x + Math.cos(a) * d, y: door.y + Math.sin(a) * d };
    }

    // Takes soil or a fallen ant to where it goes, puts it down there and goes off searching.
    #errand(seconds, world) {
        const { x, y } = this.target;
        this.angle += turnTo(this.angle, Math.atan2(y - this.y, x - this.x)) * Math.min(1, seconds * 6);
        this.angle += (world.random() - 0.5) * seconds * 2;
        this.#walk(seconds, world);
        if (Math.hypot(x - this.x, y - this.y) > 3 * world.S) return;
        world.putDown(this);
        this.load = null;
        this.carried = null;
        this.state = "out";
        this.trip = 0;
    }

    // Picks up a fallen ant to take to the rubbish heap.
    tidy(colour, heap) {
        this.state = "tidy";
        this.load = "body";
        this.carried = colour;
        this.target = heap;
    }

    // Runs at a creature or a raider. Touching a creature, it grabs hold; raiders it meets are
    // dealt with by the raid.
    #chase(target, seconds, world) {
        this.angle += turnTo(this.angle, Math.atan2(target.y - this.y, target.x - this.x)) * Math.min(1, seconds * 8);
        const touching = Math.hypot(target.x - this.x, target.y - this.y) < target.radius + 4 * world.S;
        if (!touching || !target.grab?.(this)) return;
        this.state = "bite";
        this.prey = target;
        this.slot = Math.atan2(this.y - target.y, this.x - target.x) - target.angle;
    }

    // Hangs on to a creature, wherever it goes, biting; lets go if it gets away.
    #bite(seconds, world) {
        const prey = this.prey;
        if (prey.dead) return; // the yard turns it into food, and this ant into one of its team
        if (!prey.catchable || prey.gone) return this.letGo();
        const a = prey.angle + this.slot;
        const d = prey.radius * 0.9 + 3 * world.S * this.size;
        this.x = prey.x + Math.cos(a) * d;
        this.y = prey.y + Math.sin(a) * d;
        this.angle = a + Math.PI;
        this.step += seconds * 14;
        prey.bite(seconds * (this.kind === "soldier" ? 2 : 1));
    }

    #search(seconds, world) {
        const scent = this.colony.scent;
        const scout = this.kind === "scout" && !this.memory; // scouts ignore trails to find new food
        const lean = scout ? null : this.#sniff(scent, scent.food, world.S);
        if (lean !== null) this.angle += lean * seconds * TURN;
        else if (this.memory) this.#remember(seconds, world);
        this.angle += (world.random() - 0.5) * seconds * (lean === null && !this.memory ? WANDER : 2.5);
        if (this.trip > KINDS[this.kind].giveUp) this.state = "back";

        const food = world.foodNear(this, SEE * world.S * (this.kind === "scout" ? 1.5 : 1));
        if (food) {
            const dx = food.x - this.x;
            const dy = food.y - this.y;
            this.angle += turnTo(this.angle, Math.atan2(dy, dx)) * Math.min(1, seconds * 6);
            if (Math.hypot(dx, dy) < food.reach(world.S)) this.#eat(food, world);
        } else if (this.kind === "worker") {
            const body = world.fallenNear(this, SEE * world.S);
            if (body) {
                this.angle +=
                    turnTo(this.angle, Math.atan2(body.y - this.y, body.x - this.x)) * Math.min(1, seconds * 6);
                if (Math.hypot(body.x - this.x, body.y - this.y) < 4 * world.S) world.pickUp(this, body);
            }
        }
        scent.lay(scent.home, this.x, this.y, this.#strength() * seconds * 0.7);
    }

    // Heads back to where it found food before; forgets it if there's nothing left there.
    #remember(seconds, world) {
        const { x, y } = this.memory;
        this.angle += turnTo(this.angle, Math.atan2(y - this.y, x - this.x)) * seconds * 2.5;
        if (Math.hypot(x - this.x, y - this.y) < 14 * world.S) this.memory = null;
    }

    #eat(food, world) {
        if (food.canJoin() && this.kind !== "scout") {
            this.state = "team";
            this.food = food;
            this.slot = Math.atan2(this.y - food.y, this.x - food.x);
            food.team.push(this);
            return;
        }
        if (!food.take()) return;
        this.memory = { x: food.x, y: food.y };
        if (food.sipped) {
            this.state = "sip";
            this.rest = SIP * (0.7 + world.random() * 0.6);
            this.load = null;
            this.sipping = food.sipped;
            return;
        }
        this.#turnHome(food.kind);
    }

    #turnHome(load) {
        this.load = this.sipping ?? load;
        this.sipping = null;
        this.state = "back";
        this.trip = 0;
        this.angle += Math.PI;
    }

    #goHome(seconds, world) {
        const scent = this.colony.scent;
        const lean = this.#sniff(scent, scent.home, world.S);
        if (lean !== null) this.angle += lean * seconds * TURN;
        this.angle += (world.random() - 0.5) * seconds * 2.5;

        // Ants also remember roughly which way home is.
        const door = this.colony.nearestDoor(this.x, this.y);
        const home = Math.atan2(door.y - this.y, door.x - this.x);
        const d = Math.hypot(door.x - this.x, door.y - this.y);
        // Close to the door it heads straight in; a gentle turn there would leave it circling.
        const pull = d < NEAR_DOOR * world.S ? Math.min(1, seconds * 12) : seconds * (lean === null ? 2.4 : 1.2);
        this.angle += turnTo(this.angle, home) * pull;
        if (d < door.r) {
            if (this.load) world.delivered(this);
            this.load = null;
            this.state = "inside";
            this.rest = world.raining ? 0.5 : 0.6 + world.random() * 2.4;
            return;
        }
        const strength = this.#strength() * (this.kind === "scout" ? 1.6 : 1);
        if (this.load) scent.lay(scent.food, this.x, this.y, strength * seconds * 0.9);
    }

    // Smells left, ahead and right and returns the turn towards the strongest, or null for nothing.
    #sniff(scent, grid, S) {
        const reach = SENSE * S;
        let best = 0.02;
        let pick = null;
        for (const turn of [-SENSE_SIDE, 0, SENSE_SIDE]) {
            const a = this.angle + turn;
            const v = scent.at(grid, this.x + Math.cos(a) * reach, this.y + Math.sin(a) * reach);
            if (v > best) {
                best = v;
                pick = turn;
            }
        }
        return pick;
    }

    // A fresh trip leaves a strong smell; a long wander leaves almost none.
    #strength() {
        return Math.exp(-this.trip / FRESH);
    }

    #walk(seconds, world) {
        const speed = SPEED * world.S * KINDS[this.kind].speed * (this.load ? 0.85 : 1) * (world.raining ? 1.5 : 1);
        this.lastX = this.x;
        this.lastY = this.y;
        this.x += Math.cos(this.angle) * speed * seconds;
        this.y += Math.sin(this.angle) * speed * seconds;
        this.step += seconds * speed * 0.55;
        world.collide(this);
    }
}
