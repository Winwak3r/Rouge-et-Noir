import { test } from "node:test";
import assert from "node:assert/strict";
import { groupPoints, rangeLabel } from "../src/lib/rulesText.ts";

test("regroupement des positions de même valeur", () => {
  assert.deepEqual(groupPoints([5, 4, 4, 3, 3, 2, 2, 2, 2, 2]), [
    { from: 1, to: 1, points: 5 }, { from: 2, to: 3, points: 4 }, { from: 4, to: 5, points: 3 }, { from: 6, to: 10, points: 2 },
  ]);
  assert.deepEqual(groupPoints([5, 3, 2]).map((g) => [g.from, g.to]), [[1, 1], [2, 2], [3, 3]]);
  assert.deepEqual(groupPoints([3, 3, 3]), [{ from: 1, to: 3, points: 3 }]);
  assert.deepEqual(groupPoints([]), []);
});
test("libellés de positions", () => {
  assert.equal(rangeLabel(1, 1), "1re place");
  assert.equal(rangeLabel(3, 3), "3e place");
  assert.equal(rangeLabel(2, 3), "2e et 3e place");
  assert.equal(rangeLabel(6, 10), "6e à 10e place");
});
