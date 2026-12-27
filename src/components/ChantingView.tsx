import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Flower2, Search, X } from 'lucide-react';
import { DAILY_CHANTS, type ChantCategory, type DailyChant } from '../data/dailyChants';
import type { AudioVoiceId } from '../data/audioVoices';
import { formatTemplate, getUiCopy } from '../data/i18n';
import type { LanguageCode } from '../utils/gitaLogic';
import { AudioPlayerPanel, useVerseAudio } from './AudioPlayerPanel';

const CATEGORIES: readonly ChantCategory[] = ['morning', 'learning', 'devotion', 'peace'];

function ChantReader({ chant, language, audioVoice, onBack, onSelect }: {
  chant: DailyChant;
  language: LanguageCode;
  audioVoice: AudioVoiceId;
  onBack: () => void;
  onSelect: (id: string) => void;
}) {
  const copy = getUiCopy(language);
  const player = useVerseAudio({
    chantId: chant.id,
    language,
    audioVoice,
    sanskritText: chant.sanskrit,
    meaningText: chant.meaning,
  });
  const index = DAILY_CHANTS.findIndex(item => item.id === chant.id);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="neu-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 text-sm font-medium text-[#1A4B78] dark:text-[#E5B85B] cursor-pointer">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {copy.chanting.backToList}
        </button>
        <span className="text-xs tabular-nums text-[#4A5A75] dark:text-[#B9A67E]">{index + 1} / {DAILY_CHANTS.length}</span>
      </div>

      <article className="neu-raised-lg rounded-[28px] p-5 sm:p-8" aria-labelledby="chant-title">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#1A4B78] dark:text-[#E5B85B]">{copy.chanting.categories[chant.category]}</p>
            <h1 id="chant-title" className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#162238] dark:text-[#FAF2DF]">{chant.title}</h1>
            <p lang="sa" className="mt-2 font-sanskrit text-sm leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">{chant.sanskritTitle}</p>
          </div>
          <AudioPlayerPanel player={player} mode="sanskrit" />
        </header>

        <div className="neu-inset my-6 rounded-[22px] px-4 py-7 sm:px-7 sm:py-9">
          <p lang="sa" className="font-sanskrit text-center text-xl sm:text-2xl font-medium leading-[1.95] whitespace-pre-line text-[#162238] dark:text-[#FAF2DF]">{chant.sanskrit}</p>
        </div>

        <section aria-label={copy.chanting.pronunciation}>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1A4B78] dark:text-[#E5B85B]">{copy.chanting.pronunciation}</h2>
          <p lang="sa-Latn" className="mt-3 text-sm sm:text-base italic leading-relaxed whitespace-pre-line text-[#4A5A75] dark:text-[#D9C7A3]">{chant.transliteration}</p>
        </section>

        <section className="mt-6 border-t border-[#162238]/10 pt-5 dark:border-[#E5B85B]/16" aria-label={copy.chanting.meaning}>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1A4B78] dark:text-[#E5B85B]">{copy.chanting.meaning}</h2>
          {language !== 'en' && <p className="mt-2 text-xs text-[#4A5A75] dark:text-[#B9A67E]">{copy.chanting.englishMeaningNote}</p>}
          <p lang="en" className="mt-3 text-sm sm:text-base leading-relaxed text-[#162238] dark:text-[#FAF2DF]">{chant.meaning}</p>
        </section>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#162238]/10 pt-5 dark:border-[#E5B85B]/16">
          <div className="min-w-0 max-w-full">
            <p className="text-[11px] text-[#4A5A75] dark:text-[#B9A67E]">{copy.chanting.source}</p>
            <a href={chant.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-[44px] max-w-full items-center gap-1.5 text-xs font-medium text-[#1A4B78] dark:text-[#E5B85B] hover:underline">
              <span>{chant.sourceLabel}</span><ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label={copy.reader.prevAria} onClick={() => onSelect(DAILY_CHANTS[(index - 1 + DAILY_CHANTS.length) % DAILY_CHANTS.length].id)} className="neu-btn flex h-11 w-11 items-center justify-center rounded-2xl text-[#162238] dark:text-[#FAF2DF] cursor-pointer"><ChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
            <button type="button" aria-label={copy.reader.nextAria} onClick={() => onSelect(DAILY_CHANTS[(index + 1) % DAILY_CHANTS.length].id)} className="neu-btn flex h-11 w-11 items-center justify-center rounded-2xl text-[#162238] dark:text-[#FAF2DF] cursor-pointer"><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
          </div>
        </footer>
      </article>
    </div>
  );
}

export function ChantingView({ language, audioVoice }: { language: LanguageCode; audioVoice: AudioVoiceId }) {
  const copy = getUiCopy(language);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ChantCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return DAILY_CHANTS.filter(chant =>
      (category === 'all' || chant.category === category) &&
      (!term || [chant.title, chant.sanskritTitle, chant.sanskrit, chant.transliteration, chant.meaning].some(value => value.toLowerCase().includes(term))),
    );
  }, [query, category]);
  const selected = DAILY_CHANTS.find(chant => chant.id === selectedId);
  const selectChant = (id: string | null) => {
    setSelectedId(id);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  if (selected) return <ChantReader key={selected.id} chant={selected} language={language} audioVoice={audioVoice} onBack={() => selectChant(null)} onSelect={selectChant} />;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6">
      <header className="neu-raised rounded-[26px] p-5 sm:p-6 mb-6">
        <div className="flex items-center gap-2 text-xs font-medium text-[#1A4B78] dark:text-[#E5B85B]"><Flower2 className="h-4 w-4" aria-hidden="true" />{formatTemplate(copy.chanting.countLabel, { n: DAILY_CHANTS.length })}</div>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#162238] dark:text-[#FAF2DF]">{copy.chanting.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">{copy.chanting.subtitle}</p>
      </header>

      <div className="relative mb-4">
        <Search aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4A5A75] dark:text-[#B9A67E]" />
        <label className="sr-only" htmlFor="chant-search">{copy.chanting.searchPlaceholder}</label>
        <input id="chant-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={copy.chanting.searchPlaceholder} className="neu-input min-h-[48px] w-full rounded-2xl pl-11 pr-12 text-sm text-[#162238] dark:text-[#FAF2DF]" />
        {query && <button type="button" onClick={() => setQuery('')} aria-label={copy.chanting.clearSearch} className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-[#4A5A75] dark:text-[#B9A67E] cursor-pointer"><X className="h-4 w-4" aria-hidden="true" /></button>}
      </div>

      <div role="group" aria-label={copy.chanting.title} className="mb-6 flex flex-wrap gap-2">
        {(['all', ...CATEGORIES] as const).map(value => <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={`min-h-[44px] rounded-2xl px-4 text-xs font-semibold cursor-pointer ${category === value ? 'neu-btn-accent' : 'neu-btn text-[#4A5A75] dark:text-[#B9A67E]'}`}>{value === 'all' ? copy.chanting.all : copy.chanting.categories[value]}</button>)}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(chant => <button key={chant.id} type="button" onClick={() => selectChant(chant.id)} aria-label={`${copy.chanting.showDetails}: ${chant.title}`} className="neu-raised flex min-w-0 flex-col rounded-[24px] p-5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1A4B78] dark:focus-visible:outline-[#E5B85B]">
          <span className="text-[11px] font-medium text-[#1A4B78] dark:text-[#E5B85B]">{copy.chanting.categories[chant.category]}</span>
          <h2 className="mt-2 font-display text-lg font-bold text-[#162238] dark:text-[#FAF2DF]">{chant.title}</h2>
          <p lang="sa" className="mt-1 font-sanskrit text-xs leading-relaxed text-[#4A5A75] dark:text-[#B9A67E]">{chant.sanskritTitle}</p>
          <p lang="sa" className="font-sanskrit mt-4 mb-5 line-clamp-2 text-base leading-[1.85] text-[#162238] dark:text-[#FAF2DF]">{chant.sanskrit}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A4B78] dark:text-[#E5B85B]"><BookOpen className="h-3.5 w-3.5" aria-hidden="true" />{copy.chanting.showDetails}</span>
        </button>)}
      </div>

      {filtered.length === 0 && <div className="neu-inset rounded-[24px] p-8 text-center"><p className="text-sm text-[#4A5A75] dark:text-[#B9A67E]">{copy.chanting.noResults}</p><button type="button" onClick={() => { setQuery(''); setCategory('all'); }} className="neu-btn mt-4 min-h-[44px] rounded-2xl px-5 text-sm font-medium text-[#1A4B78] dark:text-[#E5B85B] cursor-pointer">{copy.chanting.clearSearch}</button></div>}
    </div>
  );
}
