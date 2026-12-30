import type { Lesson } from '../types';
import { parseLesson } from './parseLesson';

export function makeLesson(
  slug: string,
  title: string,
  summary: string,
  minutes: number,
  raw: string,
  takeaways: string[],
): Lesson {
  const { body, labTitle, labNote, practices } = parseLesson(raw);
  return { slug, title, summary, minutes, body, labTitle, labNote, takeaways, practices };
}
