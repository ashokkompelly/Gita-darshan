export const AUDIO_VOICE_OPTIONS = [
  { id: 'Vindemiatrix', quality: 'Gentle' },
  { id: 'Sulafat', quality: 'Warm' },
  { id: 'Gacrux', quality: 'Mature' },
  { id: 'Iapetus', quality: 'Clear' },
  { id: 'Charon', quality: 'Informative' },
  { id: 'Kore', quality: 'Firm' },
] as const;

export type AudioVoiceId = (typeof AUDIO_VOICE_OPTIONS)[number]['id'];

export const DEFAULT_AUDIO_VOICE: AudioVoiceId = 'Vindemiatrix';

export function isAudioVoiceId(value: unknown): value is AudioVoiceId {
  return typeof value === 'string' && AUDIO_VOICE_OPTIONS.some((voice) => voice.id === value);
}
