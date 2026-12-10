// What can be dropped for the ants. `bits` is how many trips it takes to carry it all home;
// `carry` is how: a bit in the jaws, a piece of leaf held up high, a sip of honey, or the whole
// thing dragged home by a team. Team food also says how many ants it takes to get it moving and
// how big it is (px before scaling). Hidden ones are never dropped by you: the grass that grows
// on the ground, and the creatures the ants catch.
export const FOODS = {
    crumbs: { label: "Crumbs", note: "Carried off bit by bit", bits: 30, carry: "bit", colour: "#d9a55b" },
    sugar: { label: "Sugar", note: "A sweet lump", bits: 36, carry: "bit", colour: "#fbf8f0" },
    berry: { label: "Berry", note: "Lasts a long time", bits: 40, carry: "bit", colour: "#d2452f" },
    honey: { label: "Honey", note: "They drink it", bits: 36, carry: "sip", colour: "#e8a630" },
    leaf: { label: "Leaf", note: "Cut up and carried", bits: 18, carry: "leaf", colour: "#79a85a" },
    cookie: { label: "Cookie", note: "Needs a team", bits: 40, carry: "team", team: 8, radius: 19, colour: "#c8904e" },
    grass: { label: "Grass", bits: 5, carry: "leaf", colour: "#8cc56a", hidden: true },
    beetle: { label: "Beetle", bits: 30, carry: "team", team: 6, radius: 15, colour: "#2d3142", hidden: true },
    spider: { label: "Spider", bits: 26, carry: "team", team: 5, radius: 14, colour: "#3a3532", hidden: true },
    ladybird: { label: "Ladybird", bits: 16, carry: "team", team: 3, radius: 11, colour: "#d2452f", hidden: true },
};

// The foods a player can drop.
export const FOOD_NAMES = Object.keys(FOODS).filter((kind) => !FOODS[kind].hidden);

const TEAM_ROOM = 2.75; // ants that fit round team food, per ant it needs

// One thing to eat lying on the ground.
export class Food {
    constructor(kind, x, y, spin = 0) {
        const { bits, carry } = FOODS[kind];
        this.kind = kind;
        this.x = x;
        this.y = y;
        this.bits = bits;
        this.full = bits;
        this.spin = spin;
        this.shown = 0; // how big it's drawn, easing after `left` so bites shrink it smoothly
        this.team = carry === "team" ? [] : null;
        this.stuck = 0; // seconds a team has pulled without getting anywhere
        this.fall = 0; // 1 just dropped, easing to 0 as it lands
        this.taken = 0; // bits carried off so far
        this.wild = false; // turned up by itself rather than dropped by you
        this.body = null; // the creature this is, for one the ants caught
        this.grows = false; // grass: never used up, grows back a bit at a time
        this.growth = 0; // towards the next bit growing back, 0 to 1
        this.ripe = false; // grass that has grown tall again, ready to cut
    }

    // How big team food is, in px before scaling.
    get radius() {
        return FOODS[this.kind].radius;
    }

    // What an ant carries home after drinking here, or null if this isn't drunk.
    get sipped() {
        return FOODS[this.kind].carry === "sip" ? "honey" : null;
    }

    get left() {
        return this.bits / this.full;
    }

    // Eaten up and shrunk away.
    get gone() {
        return !this.grows && this.bits <= 0 && this.shown < 0.03;
    }

    // Something an ant can take from now. Grass is left alone until it has grown tall again.
    get edible() {
        return this.bits > 0 && (!this.grows || this.ripe);
    }

    // Grass grows back: `amount` is how much of a bit grew this frame.
    grow(amount) {
        if (this.bits >= this.full) return;
        this.growth += amount;
        if (this.growth < 1) return;
        this.growth = 0;
        if (++this.bits === this.full) this.ripe = true;
    }

    // How close an ant must get to take some.
    reach(S) {
        return (this.team ? this.radius + 2 : 8 + this.shown * 11) * S;
    }

    canJoin() {
        return this.team !== null && this.bits > 0 && this.team.length < Math.round(FOODS[this.kind].team * TEAM_ROOM);
    }

    // Takes one bit, or nothing if it's all gone.
    take() {
        if (!this.edible || this.team) return false;
        if (--this.bits === 0) this.ripe = false; // cut right down: it has to grow back first
        this.taken++;
        return true;
    }

    ease(seconds) {
        this.shown += (Math.sqrt(this.left) - this.shown) * Math.min(1, seconds * 6);
    }

    // Where the team pulls, as a step for this frame: each ant pulls towards its own nest, so
    // two colonies on one cookie have a tug of war.
    pull(seconds, speed, homeOf) {
        const need = FOODS[this.kind].team;
        if (!this.team || this.team.length < need / 2) return { x: 0, y: 0 };
        let x = 0;
        let y = 0;
        for (const ant of this.team) {
            const home = homeOf(ant);
            const d = Math.hypot(home.x - this.x, home.y - this.y) || 1;
            x += (home.x - this.x) / d;
            y += (home.y - this.y) / d;
        }
        const strength = Math.min(1, Math.hypot(x, y) / need);
        const d = Math.hypot(x, y) || 1;
        return { x: (x / d) * speed * strength * seconds, y: (y / d) * speed * strength * seconds };
    }
}
