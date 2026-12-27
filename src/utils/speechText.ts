export type SpeechTextMode = 'sanskrit' | 'meaning';

export function normalizeSpeechText(text: string, mode: SpeechTextMode): string {
  if (mode === 'meaning') return text.replace(/\s+/g, ' ').trim();

  return text
    .replace(/\r\n?/g, '\n')
    .replace(/(॥|।)\s*[०-९\d]+\s*[॥।]/g, '$1')
    .split('\n')
    .map(line => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}
