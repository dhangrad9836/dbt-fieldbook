export type Level = 'warmup' | 'core' | 'stretch';

export interface Practice {
  id: string;
  title: string;
  level: Level;
  prompt: string;
  solution: string;
}

export interface Lesson {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  body: string;
  labTitle: string;
  labNote: string;
  takeaways: string[];
  practices: Practice[];
}

export interface Chapter {
  slug: string;
  code: string;
  title: string;
  description: string;
  outline: string[];
  lessons: Lesson[];
}

export interface Part {
  id: string;
  number: string;
  label: string;
  title: string;
  tagline: string;
  description: string;
  chapters: Chapter[];
}

export interface LessonEntry {
  key: string;
  chapterSlug: string;
  chapterCode: string;
  chapterTitle: string;
  partId: string;
  partLabel: string;
  partNumber: string;
  lesson: Lesson;
  index: number;
}

export interface ChapterEntry {
  chapter: Chapter;
  part: Part;
  index: number;
}

export type Route =
  | { name: 'home' }
  | { name: 'chapter'; chapterSlug: string }
  | { name: 'lesson'; chapterSlug: string; lessonSlug: string };

export const LEVEL_LABELS: Record<Level, string> = {
  warmup: 'Warm-up',
  core: 'Core',
  stretch: 'Stretch',
};
