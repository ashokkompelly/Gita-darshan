import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_VERSE_COUNTS,
  getTotalVerseCount,
  isValidChapterVerse,
  getVerseId,
  parseVerseId,
  getNextVerse,
  getPrevVerse,
  getRandomVerse,
  getGlobalVerseIndex,
  getSceneKeyForVerse,
  calculateStreak,
  calculateChapterProgress,
  calculateTotalProgress,
  sanitizeBookmarkNote,
  MAX_NOTE_LENGTH,
} from './gitaLogic';

test('catalog contains all 18 chapters totaling exactly 700 verses', () => {
  assert.equal(CHAPTER_VERSE_COUNTS.length, 18);
  assert.equal(getTotalVerseCount(), 700);
});

test('validates canonical chapter and verse boundaries', () => {
  assert.equal(isValidChapterVerse(1, 1), true);
  assert.equal(isValidChapterVerse(1, 47), true);
  assert.equal(isValidChapterVerse(1, 48), false);
  assert.equal(isValidChapterVerse(18, 78), true);
  assert.equal(isValidChapterVerse(18, 79), false);
  assert.equal(isValidChapterVerse(0, 1), false);
  assert.equal(isValidChapterVerse(19, 1), false);
});

test('formats and parses verse IDs accurately', () => {
  assert.equal(getVerseId(2, 47), '2_47');
  assert.deepEqual(parseVerseId('11_32'), { chapter: 11, verse: 32 });
  assert.equal(parseVerseId('19_1'), null);
  assert.equal(parseVerseId('bad_id'), null);
});

test('navigates next and previous verses across chapter boundaries', () => {
  assert.deepEqual(getNextVerse(1, 47), { chapter: 2, verse: 1 });
  assert.deepEqual(getNextVerse(18, 78), { chapter: 1, verse: 1 });
  assert.deepEqual(getPrevVerse(2, 1), { chapter: 1, verse: 47 });
  assert.deepEqual(getPrevVerse(1, 1), { chapter: 18, verse: 78 });
  assert.equal(getGlobalVerseIndex(1, 1), 1);
  assert.equal(getGlobalVerseIndex(18, 78), 700);
});

test('maps narrative scenes for every chapter meaningfully', () => {
  assert.equal(getSceneKeyForVerse(1, 1), 'kurukshetra_conch');
  assert.equal(getSceneKeyForVerse(2, 47), 'eternal_counsel');
  assert.equal(getSceneKeyForVerse(3, 19), 'karma_yoga');
  assert.equal(getSceneKeyForVerse(4, 7), 'sacred_knowledge');
  assert.equal(getSceneKeyForVerse(5, 10), 'lotus_renunciation');
  assert.equal(getSceneKeyForVerse(6, 5), 'dhyana_serenity');
  assert.equal(getSceneKeyForVerse(7, 7), 'cosmic_pearls');
  assert.equal(getSceneKeyForVerse(9, 26), 'devotion_offering');
  assert.equal(getSceneKeyForVerse(11, 32), 'vishwaroopa_cosmic');
  assert.equal(getSceneKeyForVerse(12, 13), 'bhakti_compassion');
  assert.equal(getSceneKeyForVerse(15, 1), 'ashvattha_banyan');
  assert.equal(getSceneKeyForVerse(18, 66), 'surrender_dawn');
});

test('calculates daily streaks correctly across consecutive, same-day, and missed days', () => {
  // First read ever
  const first = calculateStreak('', 0, 0, '2026-12-26');
  assert.equal(first.currentStreak, 1);
  assert.equal(first.longestStreak, 1);
  assert.equal(first.streakIncreased, true);

  // Consecutive day extends streak
  const next = calculateStreak('2026-12-25', 4, 6, '2026-12-26');
  assert.equal(next.currentStreak, 5);
  assert.equal(next.longestStreak, 6);
  assert.equal(next.streakIncreased, true);

  // Same day does not double count
  const same = calculateStreak('2026-12-26', 5, 6, '2026-12-26');
  assert.equal(same.currentStreak, 5);
  assert.equal(same.streakIncreased, false);

  // Missed day resets current streak but keeps longestStreak
  const reset = calculateStreak('2026-12-23', 5, 10, '2026-12-26');
  assert.equal(reset.currentStreak, 1);
  assert.equal(reset.longestStreak, 10);
});

test('calculates chapter and total progress percentages accurately', () => {
  const readSet = new Set(['2_47', '2_20', '18_66', 'invalid']);
  assert.deepEqual(calculateChapterProgress(2, readSet), {
    read: 2,
    total: 72,
    percent: 3,
  });
  assert.deepEqual(calculateTotalProgress(readSet), {
    read: 3,
    total: 700,
    percent: 0.4,
  });
});

test('sanitizes bookmark notes within blueprint max length', () => {
  const longText = '  ' + 'a'.repeat(MAX_NOTE_LENGTH + 50) + '  ';
  const result = sanitizeBookmarkNote(longText);
  assert.equal(result.length, MAX_NOTE_LENGTH);
});

test('picks valid random verses across all 700 shlokas and avoids current verse', () => {
  const first = getRandomVerse(undefined, undefined, () => 0);
  assert.deepEqual(first, { chapter: 1, verse: 1 });

  const last = getRandomVerse(undefined, undefined, () => 0.99999);
  assert.deepEqual(last, { chapter: 18, verse: 78 });

  // Excluding 1.1 with random=0 skips ahead to 1.2
  const skipped = getRandomVerse(1, 1, () => 0);
  assert.deepEqual(skipped, { chapter: 1, verse: 2 });

  // Spot-check canonical boundaries across random picks
  for (let i = 0; i < 20; i++) {
    const pick = getRandomVerse(2, 47, () => i / 20);
    assert.equal(isValidChapterVerse(pick.chapter, pick.verse), true);
    assert.notDeepEqual(pick, { chapter: 2, verse: 47 });
  }
});
