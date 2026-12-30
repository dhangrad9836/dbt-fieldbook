import type { Level, Practice } from '../types';

const PRACTICE_START = /^:::practice\s+(.+?)\s*\|\s*(.+?)\s*\|\s*(warmup|core|stretch)\s*$/gm;
const SOLUTION_MARKER = /\n### Solution\s*\n/;

/**
 * Lesson markdown files hold the reading text, then zero or more practice
 * blocks:
 *
 *   :::practice 1.03.1 | Explore the raw postings | warmup
 *   Prompt markdown...
 *   ### Solution
 *   Solution markdown...
 *   :::
 */
export function parseLesson(raw: string): {
  body: string;
  labTitle: string;
  labNote: string;
  practices: Practice[];
} {
  const matches = [...raw.matchAll(PRACTICE_START)];
  let body = (matches.length > 0 ? raw.slice(0, matches[0].index) : raw).trim();
  let labTitle = '';
  let labNote = '';

  // The final section before the practice blocks is the practice lab itself.
  // Pull it out of the reading body so the page can put takeaways first and
  // let PracticeLab own the lab heading, note, and scroll target.
  const labHeading = [...body.matchAll(/^##\s+((?:Practice|Try it)\b.*)$/gm)].at(-1);
  if (matches.length > 0 && labHeading && labHeading.index !== undefined) {
    labTitle = labHeading[1].trim();
    labNote = body.slice(labHeading.index + labHeading[0].length).trim();
    body = body.slice(0, labHeading.index).trim();
  }

  const practices: Practice[] = matches.map((match, i) => {
    const start = (match.index ?? 0) + match[0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? raw.length) : raw.length;
    let chunk = raw.slice(start, end).trim();
    if (chunk.endsWith(':::')) {
      chunk = chunk.slice(0, -3).trim();
    }
    const [prompt, ...solutionParts] = chunk.split(SOLUTION_MARKER);
    const solution = solutionParts.join('\n### Solution\n').trim();
    if (!solution) {
      throw new Error(`Practice ${match[1]} is missing a "### Solution" block.`);
    }
    return {
      id: match[1].trim(),
      title: match[2].trim(),
      level: match[3] as Level,
      prompt: prompt.trim(),
      solution,
    };
  });

  return { body, labTitle, labNote, practices };
}
