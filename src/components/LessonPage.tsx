import { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  FlaskConical,
  Lightbulb,
} from 'lucide-react';
import {
  chapterHref,
  chapterMap,
  getAdjacentLessons,
  getChapterPracticeCount,
  lessonHref,
  totalLessons,
} from '../data';
import type { LessonEntry } from '../types';
import { formatCount, getHeadings } from '../utils';
import { Markdown } from './Markdown';
import { PracticeLab, isGenericLabTitle } from './PracticeLab';
import { SiteFooter } from './SiteFooter';

interface LessonPageProps {
  entry: LessonEntry;
  completed: Set<string>;
  onToggle: (key: string) => void;
}

export function LessonPage({ entry, completed, onToggle }: LessonPageProps) {
  const { lesson } = entry;
  const headings = useMemo(() => {
    const items = getHeadings(lesson.body);
    if (lesson.practices.length > 0) {
      items.push({
        id: 'practice-lab',
        text: lesson.labTitle && !isGenericLabTitle(lesson.labTitle) ? lesson.labTitle : 'Practice lab',
      });
    }
    return items;
  }, [lesson.body, lesson.labTitle, lesson.practices.length]);
  const chapterEntry = chapterMap.get(entry.chapterSlug);
  const { prev, next } = getAdjacentLessons(entry.key);
  const isDone = completed.has(entry.key);
  const practiceCount = lesson.practices.length;

  const scrollToHeading = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = target.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <main className="page lesson-page" id="main-content">
      <div className="lesson-layout">
        <article className="lesson-main">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <a href="#/">Home</a>
            <ChevronRight size={14} aria-hidden="true" />
            <a href={chapterHref(entry.chapterSlug)}>
              {entry.chapterCode} · {entry.chapterTitle}
            </a>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">Lesson</span>
          </nav>

          <header className="lesson-header">
            <p className="lesson-overline">
              <span>
                {entry.partNumber} · {entry.partLabel}
              </span>
              <span className="overline-sep" aria-hidden="true" />
              <span>Chapter {entry.chapterCode}</span>
            </p>
            <h1>{lesson.title}</h1>
            <p className="lesson-summary">{lesson.summary}</p>
            <div className="lesson-meta">
              <span>
                <Clock size={15} /> {lesson.minutes} min read
              </span>
              {practiceCount > 0 && (
                <span>
                  <FlaskConical size={15} /> {formatCount(practiceCount, 'exercise')}
                </span>
              )}
              <span>
                <BookOpen size={15} /> Lesson {entry.index + 1} of {totalLessons}
              </span>
              {isDone && (
                <span className="done-pill">
                  <CheckCircle2 size={15} /> Complete
                </span>
              )}
            </div>
          </header>

          <div className="prose lesson-prose">
            <Markdown>{lesson.body}</Markdown>
          </div>

          {lesson.takeaways.length > 0 && (
            <section className="takeaways" aria-label="Key takeaways">
              <div className="takeaways-head">
                <span className="takeaways-icon">
                  <Lightbulb size={17} />
                </span>
                <span>Keep these</span>
              </div>
              <ul>
                {lesson.takeaways.map((takeaway) => (
                  <li key={takeaway}>{takeaway}</li>
                ))}
              </ul>
            </section>
          )}

          <PracticeLab practices={lesson.practices} labTitle={lesson.labTitle} labNote={lesson.labNote} />

          <section className="lesson-finish" aria-label="Lesson completion">
            <div className="lesson-finish-copy">
              <p className="eyebrow-small">Finished this lesson?</p>
              <h3>{isDone ? 'Marked complete.' : 'Mark it complete and keep your place.'}</h3>
              <p>
                {isDone
                  ? 'Your progress is saved in this browser. You can revisit any lesson at any time.'
                  : 'Progress is saved in this browser. No account, no email, no setup.'}
              </p>
            </div>
            <button
              type="button"
              className={`btn ${isDone ? 'btn-done' : 'btn-primary'}`}
              aria-pressed={isDone}
              onClick={() => onToggle(entry.key)}
            >
              {isDone ? <CheckCircle2 size={18} /> : <Circle size={18} />}
              {isDone ? 'Completed' : 'Mark complete'}
            </button>
          </section>

          <nav className="lesson-pager" aria-label="Lesson navigation">
            {prev ? (
              <a className="pager-link pager-prev" href={lessonHref(prev)}>
                <span className="pager-label">
                  <ArrowLeft size={15} /> Previous
                </span>
                <span className="pager-title">{prev.lesson.title}</span>
                <span className="pager-meta">
                  {prev.chapterCode} · {prev.chapterTitle}
                </span>
              </a>
            ) : (
              <span className="pager-spacer" />
            )}
            {next ? (
              <a className="pager-link pager-next" href={lessonHref(next)}>
                <span className="pager-label">
                  Next lesson <ArrowRight size={15} />
                </span>
                <span className="pager-title">{next.lesson.title}</span>
                <span className="pager-meta">
                  {next.chapterCode} · {next.chapterTitle}
                </span>
              </a>
            ) : (
              <a className="pager-link pager-next" href="#/">
                <span className="pager-label">
                  Back to <ArrowRight size={15} />
                </span>
                <span className="pager-title">The full curriculum</span>
                <span className="pager-meta">Review all chapters</span>
              </a>
            )}
          </nav>
        </article>

        <aside className="lesson-rail" aria-label="Lesson tools">
          <div className="lesson-rail-sticky">
            {headings.length > 0 && (
              <div className="rail-card">
                <p className="rail-label">On this page</p>
                <nav className="rail-toc" aria-label="On this page">
                  {headings.map((heading) => (
                    <button key={heading.id} type="button" onClick={() => scrollToHeading(heading.id)}>
                      {heading.text}
                    </button>
                  ))}
                </nav>
              </div>
            )}

            {chapterEntry && (
              <div className="rail-card rail-chapter">
                <p className="rail-label">Chapter</p>
                <a href={chapterHref(entry.chapterSlug)} className="rail-chapter-link">
                  <span className="rail-chapter-code">{chapterEntry.chapter.code}</span>
                  <span>{chapterEntry.chapter.title}</span>
                </a>
                <p className="rail-chapter-meta">
                  {formatCount(chapterEntry.chapter.lessons.length, 'lesson')}
                  {getChapterPracticeCount(entry.chapterSlug) > 0
                    ? ` · ${formatCount(getChapterPracticeCount(entry.chapterSlug), 'exercise')}`
                    : ''}
                </p>
              </div>
            )}

            <button
              type="button"
              className="rail-complete"
              aria-pressed={isDone}
              onClick={() => onToggle(entry.key)}
            >
              {isDone ? <CheckCircle2 size={17} /> : <Circle size={17} />}
              <span>{isDone ? 'Completed' : 'Mark complete'}</span>
            </button>
          </div>
        </aside>
      </div>

      <SiteFooter compact />
    </main>
  );
}
