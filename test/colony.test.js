import { test } from "node:test";
import assert from "node:assert/strict";
import { Colony, Door } from "../public/src/colony.js";
import { seeded } from "../public/src/random.js";

const make = (options = {}) =>
    new Colony({
        name: "Test",
        colour: ["#000", "#111"],
        scent: null,
        door: new Door(50, 50, 7),
        start: 10,
        max: 40,
        random: seeded(3).next,
        ...options,
    });

test("food brought home hatches new ants after a while", () => {
    const colony = make();
    for (let i = 0; i < 8; i++) colony.deliver(null);
    assert.equal(colony.update(1).length, 0);
    const hatched = colony.update(20);
    assert.equal(hatched.length, 2);
    assert.equal(colony.size, 12);
});

test("a full colony stops growing", () => {
    const colony = make({ max: 12 });
    for (let i = 0; i < 40; i++) colony.deliver(null);
    colony.update(30);
    assert.equal(colony.size, 12);
});

test("raiders steal what's stored and the eggs it was paying for", () => {
    const colony = make();
    for (let i = 0; i < 4; i++) colony.deliver(null);
    assert.equal(colony.steal(10), 4);
    assert.equal(colony.stored, 0);
    assert.equal(colony.update(30).length, 0);
});

test("soldiers only hatch when asked for", () => {
    const colony = make({ start: 200, max: 400 });
    colony.raise = "workers";
    for (let i = 0; i < 400; i++) colony.deliver(null);
    colony.update(30);
    assert.equal(colony.count("soldier") + colony.count("scout") > 0, true); // from the starting mix
    const before = colony.count("soldier");
    for (let i = 0; i < 400; i++) colony.deliver(null);
    colony.update(30);
    assert.equal(colony.count("soldier"), before);
});

test("the nearest door is the nearest", () => {
    const colony = make();
    colony.doors.push(new Door(300, 50, 7));
    assert.equal(colony.nearestDoor(280, 60).x, 300);
    assert.equal(colony.nearestDoor(0, 0).x, 50);
});
