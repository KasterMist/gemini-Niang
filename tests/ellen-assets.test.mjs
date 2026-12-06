import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createHash } from 'node:crypto';

test('Ellen variants are distinct, transparent, padded 512px desktop sprites', async () => {
  const hashes = new Set();
  for (const view of ['bust', 'full', 'chibi']) {
    const { data, info } = await sharp(`assets/characters/ellen/png/${view}.png`).raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height, info.channels], [512, 512, 4]);
    let opaque = 0, left = 512, top = 512, right = -1, bottom = -1;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const a = data[(y * 512 + x) * 4 + 3];
      if (a > 10) { left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); }
      if (a > 250) opaque++;
    }
    assert.ok(opaque > 45_000 && opaque < 210_000);
    assert.ok(left >= 10 && right <= 501 && top >= 12 && bottom <= 490, `${view} has safe transparent margins`);
    hashes.add(createHash('sha256').update(data).digest('hex'));
  }
  assert.equal(hashes.size, 3);
});
