import type { ChapterEntry, LessonEntry, Part } from '../types';
import { plainText } from '../utils';
import { orientationPart } from './intro';
import { foundationsPart } from './foundations';
import { advancedPart } from './advanced';
import { productionPart } from './production';

export const parts: Part[] = [orientationPart, foundationsPart, advancedPart, productionPart];

export const allChapters: ChapterEntry[] = [];
export const allLessons: LessonEntry[] = [];
export const chapterMap = new Map<string, ChapterEntry>();
export const lessonMap = new Map<string, LessonEntry>();

parts.forEach((part) => {
  part.chapters.forEach((chapter) => {
    const chapterEntry: ChapterEntry = { chapter, part, index: allChapters.length };
    allChapters.push(chapterEntry);
    chapterMap.set(chapter.slug, chapterEntry);

    chapter.lessons.forEach((lesson) => {
      const lessonEntry: LessonEntry = {
        key: `${chapter.slug}/${lesson.slug}`,
        chapterSlug: chapter.slug,
        chapterCode: chapter.code,
        chapterTitle: chapter.title,
        partId: part.id,
        partLabel: part.label,
        partNumber: part.number,
        lesson,
        index: allLessons.length,
      };
      allLessons.push(lessonEntry);
      lessonMap.set(lessonEntry.key, lessonEntry);
    });
  });
});

export const totalLessons = allLessons.length;
export const totalChapters = allChapters.length;
export const totalPractices = allLessons.reduce((sum, entry) => sum + entry.lesson.practices.length, 0);
export const totalMinutes = allLessons.reduce((sum, entry) => sum + entry.lesson.minutes, 0);
export const firstLesson = allLessons[0];

export function lessonKey(chapterSlug: string, lessonSlug: string): string {
  return `${chapterSlug}/${lessonSlug}`;
}

export function lessonHref(entry: LessonEntry): string {
  return `#/lesson/${entry.chapterSlug}/${entry.lesson.slug}`;
}

export function chapterHref(chapterSlug: string): string {
  return `#/chapter/${chapterSlug}`;
}

export function getChapterLessonCount(chapterSlug: string): number {
  return chapterMap.get(chapterSlug)?.chapter.lessons.length ?? 0;
}

export function getChapterPracticeCount(chapterSlug: string): number {
  const entry = chapterMap.get(chapterSlug);
  if (!entry) return 0;
  return entry.chapter.lessons.reduce((sum, lesson) => sum + lesson.practices.length, 0);
}

export function getChapterMinutes(chapterSlug: string): number {
  const entry = chapterMap.get(chapterSlug);
  if (!entry) return 0;
  return entry.chapter.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0);
}

export function getAdjacentLessons(key: string): { prev?: LessonEntry; next?: LessonEntry } {
  const entry = lessonMap.get(key);
  if (!entry) return {};
  return {
    prev: allLessons[entry.index - 1],
    next: allLessons[entry.index + 1],
  };
}

export function getChapterAdjacent(slug: string): { prev?: ChapterEntry; next?: ChapterEntry } {
  const entry = chapterMap.get(slug);
  if (!entry) return {};
  return {
    prev: allChapters[entry.index - 1],
    next: allChapters[entry.index + 1],
  };
}

export interface SearchEntry {
  key: string;
  chapterSlug: string;
  chapterCode: string;
  chapterTitle: string;
  lessonTitle: string;
  summary: string;
  partLabel: string;
  haystack: string;
  practiceTitles: string[];
}

export const searchIndex: SearchEntry[] = allLessons.map((entry) => {
  const practiceTitles = entry.lesson.practices.map((practice) => `${practice.id} ${practice.title}`);
  return {
    key: entry.key,
    chapterSlug: entry.chapterSlug,
    chapterCode: entry.chapterCode,
    chapterTitle: entry.chapterTitle,
    lessonTitle: entry.lesson.title,
    summary: entry.lesson.summary,
    partLabel: entry.partLabel,
    haystack: [
      entry.lesson.title,
      entry.chapterTitle,
      entry.chapterCode,
      entry.lesson.summary,
      entry.partLabel,
      plainText(entry.lesson.body),
      entry.lesson.takeaways.join(' '),
      practiceTitles.join(' '),
    ]
      .join(' ')
      .toLowerCase(),
    practiceTitles,
  };
});

export function searchLessons(query: string, limit = 12): SearchEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const terms = normalized.split(/\s+/).filter(Boolean);
  const scored = searchIndex
    .map((entry) => {
      const title = `${entry.chapterTitle} ${entry.lessonTitle}`.toLowerCase();
      const searchable = `${title} ${entry.summary.toLowerCase()} ${entry.haystack}`;
      if (!terms.every((term) => searchable.includes(term))) return null;

      let score = 0;
      if (title.includes(normalized)) score += 14;
      for (const term of terms) {
        if (entry.lessonTitle.toLowerCase().includes(term)) score += 5;
        if (entry.chapterTitle.toLowerCase().includes(term)) score += 3;
        if (entry.summary.toLowerCase().includes(term)) score += 2;
        if (entry.practiceTitles.some((practice) => practice.toLowerCase().includes(term))) score += 4;
        if (entry.haystack.includes(term)) score += 1;
      }
      return { entry, score };
    })
    .filter((item): item is { entry: SearchEntry; score: number } => item !== null)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.entry);
}
