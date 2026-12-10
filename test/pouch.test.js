import { test } from "node:test";
import assert from "node:assert/strict";
import { Pouch } from "../public/src/pouch.js";

test("food runs out and comes back one handful at a time", () => {
    const pouch = new Pouch();
    const seen = [];
    pouch.listen((left) => seen.push(left));
    while (pouch.take());
    assert.equal(pouch.left, 0);
    pouch.update(11);
    assert.equal(pouch.left, 0);
    assert.equal(pouch.nextIn, 1);
    pouch.update(1);
    assert.equal(pouch.left, 1);
    assert.deepEqual(seen, [6, 5, 4, 3, 2, 1, 0, 1]);
});

test("a full pouch doesn't overflow", () => {
    const pouch = new Pouch();
    pouch.update(1000);
    assert.equal(pouch.left, pouch.most);
});
