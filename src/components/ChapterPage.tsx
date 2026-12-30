import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FlaskConical,
  ListTree,
  Terminal,
} from 'lucide-react';
import { getChapterAdjacent, getChapterMinutes, getChapterPracticeCount } from '../data';
import type { ChapterEntry } from '../types';
import { LEVEL_LABELS } from '../types';
import { formatCount } from '../utils';
import { SiteFooter } from './SiteFooter';

interface ChapterPageProps {
  entry: ChapterEntry;
  completed: Set<string>;
}

const ASIDE_TIPS: Record<string, { title: string; text: string }> = {
  orientation: {
    title: 'Read first, build next.',
    text: 'No tools are needed in this part. Focus on the mental model and the two projects; the setup starts in Part 2.',
  },
  foundations: {
    title: 'Open a terminal.',
    text: 'This part is hands-on. Run each command before you move to the next section, and commit after every small win.',
  },
  advanced: {
    title: 'Keep Databricks nearby.',
    text: 'Have your SQL warehouse and catalog browser open. Inspect the raw tables when a model result surprises you.',
  },
  production: {
    title: 'Think like an operator.',
    text: 'A production pipeline is judged by its next run, not its last one. Check schedules, alerts, and docs links.',
  },
};

export function ChapterPage({ entry, completed }: ChapterPageProps) {
  const { chapter, part } = entry;
  const firstLesson = chapter.lessons[0];
  if (!firstLesson) return null;

  const lessonCount = chapter.lessons.length;
  const completedCount = chapter.lessons.filter((lesson) => completed.has(`${chapter.slug}/${lesson.slug}`)).length;
  const progressPercent = Math.round((completedCount / lessonCount) * 100);
  const totalMinutes = getChapterMinutes(chapter.slug);
  const practiceCount = getChapterPracticeCount(chapter.slug);
  const exercises = chapter.lessons.flatMap((lesson) =>
    lesson.practices.map((practice) => ({ ...practice, lessonTitle: lesson.title })),
  );
  const { prev, next } = getChapterAdjacent(chapter.slug);
  const tip = ASIDE_TIPS[part.id] ?? ASIDE_TIPS.foundations;

  return (
    <main className="page chapter-page" id="main-content">
      <div className="chapter-layout">
        <div className="chapter-main">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <a href="#/">Home</a>
            <ChevronRight size={14} aria-hidden="true" />
            <span>{part.label}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{chapter.code}</span>
          </nav>

          <header className="chapter-cover">
            <div className="chapter-cover-top">
              <span className="chapter-part-tag">
                {part.number} · {part.label}
              </span>
              <span className="chapter-code-big">{chapter.code}</span>
            </div>
            <h1>{chapter.title}</h1>
            <p className="chapter-desc">{chapter.description}</p>

            <div className="chapter-meta">
              <span>
                <BookOpen size={16} /> {formatCount(lessonCount, 'lesson')}
              </span>
              <span>
                <Clock size={16} /> {totalMinutes} min read
              </span>
              {practiceCount > 0 && (
                <span>
                  <FlaskConical size={16} /> {formatCount(practiceCount, 'exercise')}
                </span>
              )}
              {completedCount > 0 && (
                <span className="done-pill">
                  <CheckCircle2 size={15} /> {completedCount}/{lessonCount} complete
                </span>
              )}
            </div>

            <div className="chapter-actions">
              <a className="btn btn-primary" href={`#/lesson/${chapter.slug}/${firstLesson.slug}`}>
                {completedCount > 0 ? 'Continue chapter' : 'Start chapter'} <ArrowRight size={18} />
              </a>
              <span className="chapter-actions-note">Estimates include reading and practice time.</span>
            </div>
          </header>

          <section className="chapter-section" aria-labelledby="chapter-lessons-title">
            <div className="section-head">
              <p className="eyebrow-small">Inside this chapter</p>
              <h2 id="chapter-lessons-title">{lessonCount === 1 ? 'The lesson' : 'Lessons'}</h2>
            </div>

            <div className="chapter-lessons">
              {chapter.lessons.map((lesson, index) => {
                const key = `${chapter.slug}/${lesson.slug}`;
                const done = completed.has(key);
                return (
                  <a
                    className={`chapter-lesson-card ${done ? 'is-done' : ''}`}
                    href={`#/lesson/${chapter.slug}/${lesson.slug}`}
                    key={key}
                  >
                    <span className="chapter-lesson-index">{done ? <Check size={18} /> : String(index + 1).padStart(2, '0')}</span>
                    <span className="chapter-lesson-body">
                      <span className="chapter-lesson-title">{lesson.title}</span>
                      <span className="chapter-lesson-summary">{lesson.summary}</span>
                      <span className="chapter-lesson-meta">
                        <span>
                          <Clock size={14} /> {lesson.minutes} min
                        </span>
                        {lesson.practices.length > 0 && (
                          <span>
                            <FlaskConical size={14} /> {formatCount(lesson.practices.length, 'exercise')}
                          </span>
                        )}
                      </span>
                    </span>
                    <ArrowRight className="chapter-lesson-arrow" size={18} aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </section>

          {exercises.length > 0 && (
            <section className="chapter-section" aria-labelledby="chapter-practice-title">
              <div className="section-head">
                <p className="eyebrow-small">Practice lab</p>
                <h2 id="chapter-practice-title">{formatCount(exercises.length, 'exercise')} to try</h2>
              </div>
              <div className="practice-index">
                {exercises.map((practice) => (
                  <div className="practice-index-row" key={practice.id}>
                    <span className="practice-index-id">{practice.id}</span>
                    <span className="practice-index-title">{practice.title}</span>
                    <span className={`level-badge level-${practice.level}`}>
                      <span className="level-dot" />
                      {LEVEL_LABELS[practice.level]}
                    </span>
                  </div>
                ))}
              </div>
              <p className="practice-index-note">Open the lesson to see each prompt, hint-free attempt, and worked solution.</p>
            </section>
          )}

          <details className="outline-details" open={chapter.outline.length <= 6}>
            <summary>
              <span className="outline-summary-left">
                <ListTree size={17} /> Course outline covered
              </span>
              <span className="outline-count">{chapter.outline.length} topics</span>
            </summary>
            <ul className="outline-list">
              {chapter.outline.map((item) => (
                <li key={item}>
                  <span className="outline-check">
                    <Check size={12} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </details>

          <nav className="chapter-pager" aria-label="Chapter navigation">
            {prev ? (
              <a className="pager-link pager-prev" href={`#/chapter/${prev.chapter.slug}`}>
                <span className="pager-label">
                  <ArrowLeft size={15} /> Previous chapter
                </span>
                <span className="pager-title">{prev.chapter.title}</span>
                <span className="pager-meta">
                  {prev.chapter.code} · {prev.part.label}
                </span>
              </a>
            ) : (
              <span className="pager-spacer" />
            )}
            {next ? (
              <a className="pager-link pager-next" href={`#/chapter/${next.chapter.slug}`}>
                <span className="pager-label">
                  Next chapter <ArrowRight size={15} />
                </span>
                <span className="pager-title">{next.chapter.title}</span>
                <span className="pager-meta">
                  {next.chapter.code} · {next.part.label}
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
        </div>

        <aside className="chapter-aside" aria-label="Chapter details">
          <div className="aside-sticky">
            <div className="aside-card">
              <p className="rail-label">Chapter at a glance</p>
              <dl className="glance-list">
                <div>
                  <dt>Part</dt>
                  <dd>
                    {part.number} · {part.label}
                  </dd>
                </div>
                <div>
                  <dt>Lessons</dt>
                  <dd>{lessonCount}</dd>
                </div>
                <div>
                  <dt>Reading time</dt>
                  <dd>{totalMinutes} min</dd>
                </div>
                {practiceCount > 0 && (
                  <div>
                    <dt>Exercises</dt>
                    <dd>{practiceCount}</dd>
                  </div>
                )}
              </dl>
              <div className="aside-progress">
                <div className="aside-progress-head">
                  <span>Chapter progress</span>
                  <strong>{progressPercent}%</strong>
                </div>
                <div className="progress-track thin">
                  <span style={{ width: `${progressPercent}%` }} />
                </div>
              </div>
            </div>

            <div className="aside-tip">
              <Terminal size={18} />
              <div>
                <strong>{tip.title}</strong>
                <p>{tip.text}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <SiteFooter compact />
    </main>
  );
}
