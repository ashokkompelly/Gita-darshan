import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSpeechText } from './speechText.ts';

test('preserves Sanskrit line breaks and danda pauses while removing verse numbers', () => {
  assert.equal(
    normalizeSpeechText('  धर्मक्षेत्रे कुरुक्षेत्रे ।  \r\n\nसमवेता युयुत्सवः ॥ १ ॥  ', 'sanskrit'),
    'धर्मक्षेत्रे कुरुक्षेत्रे ।\nसमवेता युयुत्सवः ॥',
  );
});

test('collapses whitespace in meaning text', () => {
  assert.equal(normalizeSpeechText('A clear\nand steady meaning.', 'meaning'), 'A clear and steady meaning.');
});
