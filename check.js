// Run: node check.js
const assert = require('node:assert');
const { DECKS, FORFEITS } = require('./www/decks.js');
const { draw, fill, slices, spinTo } = require('./www/app.js');

for (const mode of ['party', 'couples'])
  for (const level of ['mild', 'spicy', 'extreme'])
    for (const type of ['truth', 'dare'])
      assert(DECKS[mode]?.[level]?.[type]?.length >= 15, `${mode}.${level}.${type} needs 15+ prompts`);

const all = [...Object.values(DECKS).flatMap((m) => Object.values(m).flatMap((l) => Object.values(l).flat())), ...FORFEITS];
const dupes = all.filter((p, i) => all.indexOf(p) !== i);
assert.deepEqual(dupes, [], 'duplicate prompts');
for (const p of all) {
  const bad = (p.match(/\{[^}]*\}/g) || []).filter((t) => t !== '{name}' && t !== '{other}');
  assert.deepEqual(bad, [], `bad placeholder in: ${p}`);
}

// Shuffle bag: n draws give n different prompts.
const deck = DECKS.party.mild.truth;
const bags = {};
assert.equal(new Set(deck.map(() => draw(bags, 'k', deck))).size, deck.length);

// fill: same {other} within one prompt, never the current player.
assert.equal(fill('{name} + {other} + {other}', ['A', 'B'], 0), 'A + B + B');
for (let k = 0; k < 50; k++) assert(!fill('{other}', ['A', 'B', 'C'], 1).includes('B'));

// Wheel: at least 6 slices, every player equally often; the chosen slice ends up under the top pointer.
for (let n = 2; n <= 12; n++) {
  const sl = slices(n);
  assert(sl.length >= 6 && sl.length % n === 0, `slices(${n})`);
  let rot = 0;
  for (let k = 0; k < 200; k++) {
    const t = Math.floor(Math.random() * sl.length);
    const a = 360 / sl.length;
    const next = spinTo(rot, sl.length, t, (Math.random() - 0.5) * a * 0.7);
    assert(next >= rot + 5 * 360, 'wheel must spin forward at least 5 turns');
    rot = next;
    const underPointer = Math.floor(((360 - (rot % 360)) % 360) / a);
    assert.equal(underPointer, t, `n=${n} landed on ${underPointer}, wanted ${t}`);
  }
}

console.log(`ok — ${all.length} prompts`);
