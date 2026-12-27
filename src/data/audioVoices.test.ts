import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_VOICE_OPTIONS,
  DEFAULT_AUDIO_VOICE,
  isAudioVoiceId,
} from './audioVoices.ts';

test('accepts the configured app voices and rejects unsupported values', () => {
  for (const voice of AUDIO_VOICE_OPTIONS) {
    assert.equal(isAudioVoiceId(voice.id), true);
  }
  assert.equal(isAudioVoiceId(DEFAULT_AUDIO_VOICE), true);
  assert.equal(isAudioVoiceId('UnknownVoice'), false);
  assert.equal(isAudioVoiceId(null), false);
});
