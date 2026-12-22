const assert = require("node:assert/strict");
const { plan, damageLabel } = require("../src/engine.js");
const cards = require("./test-evolution.cjs");

for (const mode of ["Dokkan", "Pettan"]) {
  const groups = new Map();
  for (const card of cards.filter(card => card.mode === mode)) {
    if (!groups.has(card.atk)) groups.set(card.atk, []);
    groups.get(card.atk).push(card);
  }
  let checked = 0;
  for (const group of groups.values()) {
    for (const [i, a] of group.entries()) {
      for (const b of group.slice(i + 1)) {
        for (const typeAdv of [true, false]) {
          const forward = plan(a, b, { typeAdv });
          const swapped = plan(b, a, { typeAdv });
          assert.equal(forward.winner, swapped.winner === null ? null : 1 - swapped.winner);
          assert.deepEqual(forward.events.map(event => event.hp),
            swapped.events.map(event => event.hp.slice().reverse()));
          checked++;
        }
      }
    }
  }
  console.log(mode, checked, "equal-attack checks passed");
}

const [goku, vegeta] = cards.filter(card => ["1244", "1245"].includes(card.id));
const result = plan(goku, vegeta, { typeAdv: true });
const last = result.events.at(-1);
assert.deepEqual(last.hpLost, [763, 0]);
assert.deepEqual(last.overkill, [2667, 0]);
assert.equal(damageLabel(last, n => n.toLocaleString("en-US")),
  "3,430 damage · 763 HP lost · 2,667 overkill");
const mirror = plan(goku, goku);
assert.equal(mirror.winner, null);
assert.equal(mirror.events.at(-1).move, "Power clash");
const saga = cards.find(card => card.mode === "Saga Power");
const equalPower = plan(saga, saga);
assert.equal(equalPower.events[0].damage, 19);
assert.equal(equalPower.winner, null);
