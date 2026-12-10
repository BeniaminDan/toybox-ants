import { test } from "node:test";
import assert from "node:assert/strict";
import { Water } from "../public/src/water.js";
import { seeded } from "../public/src/random.js";

test("a puddle is wet in the middle and dries up in time", () => {
    const water = new Water(400, 300, 5, 1);
    water.puddle(200, 150, 12, seeded(1).next);
    assert.ok(water.any && water.wet(200, 150));
    assert.ok(!water.wet(20, 20));
    for (let i = 0; i < 1000; i++) water.update(0.1);
    assert.ok(!water.any && !water.wet(200, 150));
});

test("an ant in a puddle finds the way out, and the shore faces dry ground", () => {
    const water = new Water(400, 300, 5, 1);
    water.puddle(200, 150, 14, seeded(2).next);
    const out = water.wayOut(200, 150, 0);
    assert.notEqual(out, null);
    let x = 200;
    let y = 150;
    while (water.wet(x, y)) {
        x += Math.cos(out) * 2;
        y += Math.sin(out) * 2;
    }
    assert.ok(Math.hypot(x - 200, y - 150) < 40);
    assert.equal(water.wayOut(20, 20, 0), null);
});

test("lots of rain never piles up without end", () => {
    const water = new Water(400, 300, 5, 1);
    const random = seeded(4).next;
    for (let i = 0; i < 400; i++) water.puddle(random() * 400, random() * 300, 10, random);
    assert.ok(water.drops.length <= 500);
});
