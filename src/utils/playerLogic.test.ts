import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCollectionDuration, formatDuration } from './format.ts';
import { computeNextIndex, computePrevIndex, reorderList } from './playerLogic.ts';
import type { Track } from '../../lib/types.ts';

test('computeNextIndex handles off, all, one, and shuffle modes', () => {
  assert.equal(computeNextIndex(0, 3, 'off', false), 1);
  assert.equal(computeNextIndex(2, 3, 'off', false), -1);
  assert.equal(computeNextIndex(2, 3, 'all', false), 0);
  assert.equal(computeNextIndex(1, 3, 'one', false), 1);

  const shuffled = computeNextIndex(1, 3, 'off', true, () => 0.4);
  assert.notEqual(shuffled, 1);
  assert.ok(shuffled >= 0 && shuffled < 3);
});

test('computePrevIndex steps back or wraps on repeat all', () => {
  assert.equal(computePrevIndex(2, 4, 'off'), 1);
  assert.equal(computePrevIndex(0, 4, 'off'), 0);
  assert.equal(computePrevIndex(0, 4, 'all'), 3);
});

test('reorderList moves items cleanly without mutation', () => {
  const original = ['a', 'b', 'c', 'd'];
  const moved = reorderList(original, 3, 1);
  assert.deepEqual(moved, ['a', 'd', 'b', 'c']);
  assert.deepEqual(original, ['a', 'b', 'c', 'd']);
});

test('formatDuration and formatCollectionDuration format times accurately', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(234), '3:54');

  const sampleTracks: Track[] = [
    {
      id: '1',
      title: 'A',
      artist: 'X',
      album: 'Z',
      durationSec: 180,
      coverArt: '',
      accentColor: '#000',
      songPageUrl: 'isaimini-catalog://1',
      quality: '320kbps',
    },
    {
      id: '2',
      title: 'B',
      artist: 'Y',
      album: 'Z',
      durationSec: 240,
      coverArt: '',
      accentColor: '#000',
      songPageUrl: 'isaimini-catalog://2',
      quality: '320kbps',
    },
  ];
  assert.equal(formatCollectionDuration(sampleTracks), '7 min');
});
