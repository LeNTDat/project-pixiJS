import test from "node:test";
import assert from "node:assert/strict";
import { EnemySkillController } from "../src/pixi/enemySkillCore.ts";
const def = (over = {}) => ({
  id: "a",
  classes: ["warrior"],
  ranks: ["normal"],
  weapons: ["sword"],
  target: "enemy",
  mpCost: 3,
  staminaCost: 2,
  cooldownMs: 1000,
  castMs: 250,
  minRange: 1,
  maxRange: 5,
  score: () => 1,
  ...over,
});
const ctx = (over = {}) => ({
  classId: "warrior",
  rank: "normal",
  weapon: "sword",
  tier: 1,
  distance: 3,
  targetKind: "enemy",
  targetValid: true,
  ready: true,
  resources: { mp: 10, stamina: 10 },
  ...over,
});
test("rejects malformed and duplicate definitions", () => {
  for (const d of [
    def({ id: "" }),
    def({ mpCost: -1 }),
    def({ castMs: NaN }),
    def({ minRange: 6 }),
  ])
    assert.throws(() => new EnemySkillController([d]));
  assert.throws(() => new EnemySkillController([def(), def()]));
});
test("eligibility gates", () => {
  const k = new EnemySkillController([def()]);
  assert.equal(k.canStart("a", ctx(), 0), true);
  for (const o of [
    { ready: false },
    { targetValid: false },
    { targetKind: "ally" },
    { classId: "mage" },
    { rank: "elite" },
    { weapon: "bow" },
    { distance: 0 },
    { distance: 6 },
    { resources: { mp: 2, stamina: 10 } },
    { resources: { mp: 10, stamina: 1 } },
  ])
    assert.equal(k.canStart("a", ctx(o), 0), false);
  assert.equal(k.canStart("missing", ctx(), 0), false);
  assert.equal(k.canStart("a", ctx(), NaN), false);
});
test("selection ignores invalid scores and ineligible skills, ties by order", () => {
  const k = new EnemySkillController([
    def({ id: "bad", score: () => NaN }),
    def({ id: "b", score: () => 2 }),
    def({ id: "c", score: () => 2 }),
    def({ id: "d", score: () => 99, condition: () => false }),
  ]);
  assert.equal(k.select(ctx(), 0)?.id, "b");
});
test("cast consumes resources, finishes once and observes cooldown", () => {
  const k = new EnemySkillController([def()]),
    c = ctx();
  const cast = k.start("a", c, 100);
  assert.deepEqual(cast, { id: "a", startedAt: 100, finishAt: 350 });
  assert.deepEqual(c.resources, { mp: 7, stamina: 8 });
  assert.equal(k.start("a", c, 100), undefined);
  assert.equal(k.advance(349), undefined);
  assert.deepEqual(k.advance(350), cast);
  assert.equal(k.advance(350), undefined);
  assert.equal(k.canStart("a", c, 1099), false);
  assert.equal(k.canStart("a", c, 1100), true);
});
test("cancel keeps cost and cooldown per controller", () => {
  const a = new EnemySkillController([def()]),
    b = new EnemySkillController([def()]),
    c = ctx();
  const cast = a.start("a", c, 0);
  assert.deepEqual(a.cancel(), cast);
  assert.equal(a.advance(250), undefined);
  assert.equal(a.canStart("a", c, 999), false);
  assert.equal(b.canStart("a", ctx(), 0), true);
  assert.deepEqual(c.resources, { mp: 7, stamina: 8 });
});
