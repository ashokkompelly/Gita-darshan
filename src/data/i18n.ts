import { GITA_CHAPTERS } from './gitaCatalog';
import { getSceneKeyForVerse, type LanguageCode, type SceneKey } from '../utils/gitaLogic';
import { CHAPTER_I18N, type LocalizedChapterText } from './chapterTranslations';
import { SCENE_I18N, SPEAKER_I18N, UI_COPY, type LocalizedSceneText, type UiCopy } from './uiCopy';

export type { UiCopy, LocalizedChapterText, LocalizedSceneText };

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}

export function getUiCopy(language: LanguageCode): UiCopy {
  return UI_COPY[language] ?? UI_COPY.en;
}

export function getLocalizedChapter(chapterNumber: number, language: LanguageCode): LocalizedChapterText {
  const base = GITA_CHAPTERS[chapterNumber - 1] ?? GITA_CHAPTERS[0];
  if (language === 'en') {
    return {
      name: base.englishName,
      yogaLabel: base.yogaLabel,
      summary: base.summary,
    };
  }
  const translated = CHAPTER_I18N[language]?.[chapterNumber];
  return (
    translated ?? {
      name: base.englishName,
      yogaLabel: base.yogaLabel,
      summary: base.summary,
    }
  );
}

export function getLocalizedScene(sceneKey: SceneKey, language: LanguageCode): LocalizedSceneText {
  return SCENE_I18N[language]?.[sceneKey] ?? SCENE_I18N.en[sceneKey];
}

export function getLocalizedSceneCaption(
  chapter: number,
  verse: number,
  language: LanguageCode,
): string {
  const sceneKey = getSceneKeyForVerse(chapter, verse);
  const scene = getLocalizedScene(sceneKey, language);
  return formatTemplate(scene.captionTemplate, { ref: `${chapter}.${verse}` });
}

export function getLocalizedSpeaker(speaker: string, language: LanguageCode): string {
  const clean = speaker.trim();
  const table = SPEAKER_I18N[language] ?? SPEAKER_I18N.en;
  return table[clean] ?? clean;
}
