import { test } from "node:test";
import assert from "node:assert/strict";
import { Beetle } from "../public/src/beetle.js";
import { Ladybug } from "../public/src/ladybug.js";
import { Spider } from "../public/src/spider.js";
import { seeded } from "../public/src/random.js";

const options = () => ({ width: 800, height: 600, S: 1, random: seeded(5).next });
const world = { foods: [], plants: [], busySpot: () => ({ x: 400, y: 300 }), kill() {} };

// Something shaped like an ant hanging on.
const holder = (visitor) => ({ state: "bite", prey: visitor, x: visitor.x + 10, y: visitor.y });

test("a bitten beetle runs for the edge, slowed by every ant on it", () => {
    const beetle = new Beetle(options());
    beetle.x = 400;
    beetle.y = 300;
    const one = holder(beetle);
    beetle.grab(one);
    assert.equal(beetle.leaving, "bitten");
    const start = { x: beetle.x, y: beetle.y };
    beetle.update(1, world);
    const alone = Math.hypot(beetle.x - start.x, beetle.y - start.y);
    for (let i = 0; i < 7; i++) beetle.grab(holder(beetle));
    const before = { x: beetle.x, y: beetle.y };
    beetle.update(1, world);
    assert.ok(Math.hypot(beetle.x - before.x, beetle.y - before.y) < alone / 2);
});

test("enough bites kill it, and it becomes food for the ants holding it", () => {
    const beetle = new Beetle(options());
    const ants = [holder(beetle), holder(beetle), holder(beetle)];
    for (const ant of ants) beetle.grab(ant);
    for (let i = 0; i < 100 && !beetle.dead; i++) beetle.bite(1);
    assert.ok(beetle.dead && !beetle.catchable);
    const food = beetle.toFood();
    assert.equal(food.kind, "beetle");
    assert.equal(food.body, beetle);
    assert.equal(food.team.length, 3);
    assert.ok(ants.every((ant) => ant.state === "team" && ant.food === food));
});

test("only so many ants fit on one creature", () => {
    const beetle = new Beetle(options());
    let grabbed = 0;
    while (beetle.grab(holder(beetle)) && grabbed < 100) grabbed++;
    assert.ok(grabbed > 3 && grabbed < 20);
});

test("a ladybird in the air can't be caught", () => {
    const ladybird = new Ladybug(options());
    assert.ok(ladybird.catchable);
    ladybird.leave("tapped");
    assert.ok(ladybird.flying > 0 && !ladybird.catchable && ladybird.high);
});

test("a spider is scary until soldiers have hold of it", () => {
    const spider = new Spider(options());
    assert.ok(spider.scary);
    spider.grab(holder(spider));
    spider.grab(holder(spider));
    assert.ok(!spider.scary);
    assert.equal(spider.leaving, null); // it stands and fights
});
