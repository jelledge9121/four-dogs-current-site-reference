import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import deck from '../src/data/january-bingo.json' with { type: 'json' };

test('January Bingo has ten balanced layouts and 120 distinct winning lines', () => {
  const { cards, sightings } = deck;
  assert.equal(cards.length, 10);
  assert.equal(new Set(sightings.map(s => s.label)).size, 24);
  const hard = new Set([
    'Volkswagen Beetle', 'Red and yellow Little Tikes Cozy Coupe',
    'School photo with a cloudy blue or gray backdrop', 'Child wearing light-up sneakers'
  ]);
  assert.equal(sightings.filter(s => hard.has(s.label)).length, 4);
  // The approved order groups town, neighborhood, home, out and about, lunchbox.
  const category = i => [5,9,14,21,24].findIndex(end => i < end);
  const moderate = new Set([2,3,6,9,12,15,16,18]);
  const distinct = new Set();
  for (const card of cards) {
    assert.deepEqual([...card].sort((a,b) => a-b), Array.from({length:25}, (_,i) => i-1));
    assert.equal(card[12], -1);
    const rows = Array.from({length:5}, (_,i) => card.slice(i*5, i*5+5));
    const columns = rows.map((_,j) => rows.map(row => row[j]));
    const diagonals = [rows.map((row,i) => row[i]), rows.map((row,i) => row[4-i])];
    let noHardOrLunch = 0;
    for (const line of [...rows, ...columns, ...diagonals]) {
      const ids = line.filter(i => i >= 0);
      const tough = ids.filter(i => hard.has(sightings[i].label)).length;
      const lunch = ids.filter(i => i >= 21).length;
      const mid = ids.filter(i => moderate.has(i)).length;
      assert.equal(tough, line.includes(-1) ? 0 : 1);
      assert.ok(lunch <= 1 && mid >= 1 && mid <= 2 && ids.length - mid - tough >= 2);
      assert.ok(new Set(ids.map(category)).size >= 4);
      if (!tough && !lunch) noHardOrLunch++;
      distinct.add(ids.sort((a,b) => a-b).join(','));
    }
    assert.ok(noHardOrLunch >= 2);
  }
  assert.equal(distinct.size, 120);
});

test('January image exports have the same dimensions as the approved phone grid', () => {
  for (let n=1; n<=10; n++) {
    const number = String(n).padStart(2,'0');
    const image = readFileSync(new URL('../public/downloads/january-bingo/Spot-It-' + number + '.png', import.meta.url));
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)], [1530,2550]);
  }
});
