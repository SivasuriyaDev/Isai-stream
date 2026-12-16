import type { RepeatMode } from '../../lib/types.ts';

export function computeNextIndex(
  currentIndex: number,
  queueLength: number,
  repeatMode: RepeatMode,
  shuffle: boolean,
  randomFn: () => number = Math.random
): number {
  if (queueLength <= 0) return -1;
  if (repeatMode === 'one') return Math.max(0, currentIndex);

  if (shuffle && queueLength > 1) {
    let candidate = Math.floor(randomFn() * queueLength);
    if (candidate === currentIndex) {
      candidate = (candidate + 1) % queueLength;
    }
    return candidate;
  }

  const next = currentIndex + 1;
  if (next < queueLength) return next;
  return repeatMode === 'all' ? 0 : -1;
}

export function computePrevIndex(
  currentIndex: number,
  queueLength: number,
  repeatMode: RepeatMode
): number {
  if (queueLength <= 0) return -1;
  if (currentIndex > 0) return currentIndex - 1;
  return repeatMode === 'all' ? queueLength - 1 : 0;
}

export function reorderList<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}
