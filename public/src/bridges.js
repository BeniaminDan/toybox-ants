const SPOT = 26; // px across the spots where blocked ants are counted, before scaling
const PUSHES = 5; // ants turned back at one spot before they start a bridge there
const LINK = 6.5; // px between ants in a bridge, before scaling
const LONGEST = 110; // px of water a bridge can span, before scaling
const UNUSED = 25; // seconds with no one crossing before a bridge comes apart
const JOIN = 0.3; // seconds between ants joining a bridge
const CALL = 70; // px from its end an ant can be called to join, before scaling

// A chain of ants holding on to each other across water, so the rest can walk over them.
class Bridge {
    constructor(colony, from, to, S) {
        this.colony = colony;
        this.from = from;
        this.to = to;
        this.angle = Math.atan2(to.y - from.y, to.x - from.x);
        this.length = Math.hypot(to.x - from.x, to.y - from.y);
        this.slots = Math.ceil(this.length / (LINK * S)) + 1;
        this.members = [];
        this.joinIn = 0;
        this.unused = 0;
        this.built = false;
    }

    place(slot) {
        const t = this.slots > 1 ? slot / (this.slots - 1) : 0;
        return { x: this.from.x + (this.to.x - this.from.x) * t, y: this.from.y + (this.to.y - this.from.y) * t };
    }

    // Is a point on the finished bridge?
    holds(x, y, S) {
        if (!this.built) return false;
        const dx = this.to.x - this.from.x;
        const dy = this.to.y - this.from.y;
        const t = Math.max(
            0,
            Math.min(1, ((x - this.from.x) * dx + (y - this.from.y) * dy) / (this.length * this.length)),
        );
        return Math.hypot(this.from.x + dx * t - x, this.from.y + dy * t - y) < 6 * S;
    }

    breakUp() {
        for (const ant of this.members) ant.letGo();
        this.members = [];
    }
}

// Where ants keep being turned back by water, they build bridges; unused bridges come apart.
export class Bridges {
    #spots = new Map();
    list = [];

    constructor(S) {
        this.S = S;
    }

    // An ant that wanted to go on was stopped by water here.
    blocked(ant) {
        const size = SPOT * this.S;
        const key = `${Math.floor(ant.x / size)},${Math.floor(ant.y / size)},${ant.colony.name}`;
        const spot = this.#spots.get(key) ?? { count: 0, dx: 0, dy: 0, x: ant.x, y: ant.y, colony: ant.colony };
        spot.count++;
        spot.dx += Math.cos(ant.angle);
        spot.dy += Math.sin(ant.angle);
        this.#spots.set(key, spot);
    }

    holds(x, y) {
        return this.list.some((bridge) => bridge.holds(x, y, this.S));
    }

    // The bridge someone is walking over, if any, marked as used so it stays up.
    crossing(x, y) {
        const bridge = this.list.find((one) => one.holds(x, y, this.S));
        if (bridge) bridge.unused = 0;
        return bridge ?? null;
    }

    clear() {
        for (const bridge of this.list) bridge.breakUp();
        this.list = [];
        this.#spots.clear();
    }

    // Returns the bridges finished this frame.
    update(seconds, water, random) {
        const finished = [];
        for (const [key, spot] of this.#spots) {
            spot.count *= Math.exp(-seconds * 0.4);
            if (spot.count < 0.5) this.#spots.delete(key);
            else if (spot.count >= PUSHES) {
                this.#spots.delete(key);
                this.#start(spot, water);
            }
        }
        for (const bridge of this.list) {
            bridge.unused += seconds;
            if (!bridge.built) this.#recruit(bridge, seconds);
            for (const ant of bridge.members) {
                const { x, y } = bridge.place(ant.slot);
                ant.x += (x - ant.x) * Math.min(1, seconds * 5);
                ant.y += (y - ant.y) * Math.min(1, seconds * 5);
                ant.angle = bridge.angle + (ant.slot % 2 ? 0.25 : -0.25);
                ant.step += seconds * (bridge.built ? 1 : 8) * random();
            }
            if (!bridge.built && bridge.members.length >= bridge.slots) {
                bridge.built = true;
                bridge.unused = 0;
                finished.push(bridge);
            }
        }
        // A bridge comes apart when it's no longer used, the water under it has dried up, or more
        // water has covered where it ends.
        const keep = (bridge) =>
            bridge.unused < UNUSED &&
            water.wet((bridge.from.x + bridge.to.x) / 2, (bridge.from.y + bridge.to.y) / 2) &&
            !water.wet(bridge.from.x, bridge.from.y) &&
            !water.wet(bridge.to.x, bridge.to.y);
        for (const bridge of this.list) if (!keep(bridge)) bridge.breakUp();
        this.list = this.list.filter(keep);
        return finished;
    }

    // Across the narrowest bit of water roughly the way the ants wanted to go.
    #start(spot, water) {
        const S = this.S;
        if (this.list.some((bridge) => Math.hypot(bridge.from.x - spot.x, bridge.from.y - spot.y) < 90 * S)) return;
        const wanted = Math.atan2(spot.dy, spot.dx);
        const back = 12 * S;
        let best = null;
        for (let turn = -1; turn <= 1; turn += 0.25) {
            const angle = wanted + turn;
            const crossing = water.crossing(
                spot.x - Math.cos(angle) * back,
                spot.y - Math.sin(angle) * back,
                angle,
                LONGEST * S + back,
            );
            if (crossing && crossing.length <= LONGEST * S && (!best || crossing.length < best.length)) best = crossing;
        }
        if (best) this.list.push(new Bridge(spot.colony, best.from, best.to, S));
    }

    #recruit(bridge, seconds) {
        if ((bridge.joinIn -= seconds) > 0) return;
        bridge.joinIn = JOIN;
        const end = bridge.members.length ? bridge.place(bridge.members.length - 1) : bridge.from;
        let best = null;
        let bestDistance = CALL * this.S;
        for (const ant of bridge.colony.ants) {
            if (!ant.free || ant.kind === "soldier") continue;
            const d = Math.hypot(ant.x - end.x, ant.y - end.y);
            if (d < bestDistance) {
                best = ant;
                bestDistance = d;
            }
        }
        if (!best) return;
        best.state = "bridge";
        best.slot = bridge.members.length;
        bridge.members.push(best);
    }
}
