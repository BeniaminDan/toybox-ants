import { test } from "node:test";
import assert from "node:assert/strict";
import { FOODS, FOOD_NAMES, Food } from "../public/src/foods.js";

test("you can only drop real foods, not the creatures ants catch", () => {
    assert.ok(FOOD_NAMES.includes("crumbs") && FOOD_NAMES.includes("cookie"));
    for (const kind of ["beetle", "spider", "ladybird"]) assert.ok(!FOOD_NAMES.includes(kind));
    for (const kind of FOOD_NAMES) assert.ok(FOODS[kind].note, kind);
});

test("food is carried off bit by bit until it's gone", () => {
    const food = new Food("crumbs", 0, 0);
    let trips = 0;
    while (food.take()) trips++;
    assert.equal(trips, FOODS.crumbs.bits);
    for (let i = 0; i < 100; i++) food.ease(0.1);
    assert.ok(food.gone);
});

test("a cookie is never nibbled, only dragged by a team that has room", () => {
    const cookie = new Food("cookie", 0, 0);
    assert.equal(cookie.take(), false);
    let joined = 0;
    while (cookie.canJoin()) {
        cookie.team.push({});
        joined++;
    }
    assert.ok(joined >= FOODS.cookie.team && joined < 40);
});

test("a team pulls towards its nest, and not at all when too few", () => {
    const cookie = new Food("cookie", 0, 0);
    const home = () => ({ x: 100, y: 0 });
    cookie.team.push({}, {});
    assert.deepEqual(cookie.pull(1, 10, home), { x: 0, y: 0 });
    for (let i = 0; i < 10; i++) cookie.team.push({});
    const step = cookie.pull(1, 10, home);
    assert.ok(step.x > 9 && Math.abs(step.y) < 1e-9);
});

test("grass is left to grow tall, cut right down, then grows back and is never gone", () => {
    assert.ok(!FOOD_NAMES.includes("grass"));
    const grass = new Food("grass", 0, 0);
    grass.grows = true;
    grass.bits = 0;
    assert.equal(grass.take(), false);
    grass.grow(2.5);
    assert.equal(grass.bits, 1);
    assert.equal(grass.take(), false, "not cut while it's still short");
    for (let i = 0; i < 10; i++) grass.grow(1);
    assert.equal(grass.bits, FOODS.grass.bits);
    let cut = 0;
    while (grass.take()) {
        cut++;
        grass.grow(0.5); // it grows on slowly while the ants cut it
    }
    assert.ok(cut >= FOODS.grass.bits);
    for (let i = 0; i < 100; i++) grass.ease(0.1);
    assert.ok(!grass.gone);
    grass.grow(1);
    assert.equal(grass.take(), false, "grows tall again before the next cut");
});
