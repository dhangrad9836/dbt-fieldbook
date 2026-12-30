import { ArrowRight, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronDown, Clock, FlaskConical } from 'lucide-react';
import {
  firstLesson,
  getChapterMinutes,
  getChapterPracticeCount,
  lessonHref,
  lessonKey,
  lessonMap,
  parts,
  totalLessons,
  totalMinutes,
  totalPractices,
} from '../data';
import { formatCount } from '../utils';
import { PipelineCard } from './PipelineCard';
import { SiteFooter } from './SiteFooter';

interface HomePageProps {
  completed: Set<string>;
  lastLesson: string | null;
}

function readingTimeLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function HomePage({ completed, lastLesson }: HomePageProps) {
  const resumeEntry = lastLesson ? lessonMap.get(lastLesson) : undefined;
  const startEntry = resumeEntry ?? firstLesson;
  const completedCount = completed.size;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const allDone = totalLessons > 0 && completedCount === totalLessons;

  const scrollToCurriculum = () => {
    document.getElementById('curriculum')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="home">
      <main id="main-content">
        <section className="hero">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              <span className="eyebrow-pip" />
              A hands-on companion to Luke Barousse&apos;s dbt course
            </p>
            <h1 className="hero-title">
              Learn dbt by building pipelines that <em>ship</em>.
            </h1>
            <p className="hero-lede">
              A field book for data engineers. Start with your first DuckDB model, then build the Auditor: a tested,
              documented, incremental pipeline on Databricks with a production Job behind it.
            </p>

            <div className="hero-actions">
              <a className="btn btn-primary btn-lg" href={lessonHref(startEntry)}>
                {resumeEntry ? 'Continue reading' : 'Start reading'}
                <ArrowRight size={18} />
              </a>
              <button type="button" className="btn btn-ghost btn-lg" onClick={scrollToCurriculum}>
                Explore the curriculum
                <ChevronDown size={18} />
              </button>
            </div>

            {resumeEntry ? (
              <p className="resume-note">
                Pick up where you left off:{' '}
                <a href={lessonHref(resumeEntry)}>
                  {resumeEntry.chapterCode} · {resumeEntry.lesson.title}
                </a>
              </p>
            ) : (
              <p className="resume-note">No account needed. Start at the orientation or jump to any chapter from the contents.</p>
            )}

            <div className="hero-stats">
              <div className="hero-stat">
                <strong>{totalLessons}</strong>
                <span>focused lessons</span>
              </div>
              <div className="hero-stat">
                <strong>{totalPractices}</strong>
                <span>exercises with solutions</span>
              </div>
              <div className="hero-stat">
                <strong>{parts.length}</strong>
                <span>parts, two projects</span>
              </div>
              <div className="hero-stat">
                <strong>{readingTimeLabel(totalMinutes)}</strong>
                <span>of reading and building</span>
              </div>
            </div>

            {completedCount > 0 && (
              <div className="hero-progress">
                <div className="hero-progress-head">
                  <span>Your progress</span>
                  <strong>
                    {completedCount} of {totalLessons} lessons complete
                  </strong>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${progressPercent}%` }} />
                </div>
                {allDone && (
                  <span className="all-done-pill">
                    <CheckCircle2 size={15} /> All lessons complete — revisit any chapter whenever you like.
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="hero-visual">
            <PipelineCard />
            <p className="hero-visual-caption">
              <span>From raw job postings to a production star schema.</span>
              <span>Built one layer at a time.</span>
            </p>
          </div>
        </section>

        <section className="home-section project-section" aria-labelledby="projects-title">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow-small">Two projects, one throughline</p>
              <h2 id="projects-title">Read it like a book. Build it like an engineer.</h2>
            </div>
            <p className="section-side-copy">
              Every idea lands in a repository. You finish Project 1 with an automated local pipeline, and Project 2
              with a production cloud job you can defend in an interview.
            </p>
          </div>

          <div className="project-cards">
            <a className="project-card project-card-local" href="#/chapter/tool-setup">
              <div className="project-card-top">
                <span className="project-card-num">Project 01</span>
                <span className="project-card-tag">Local</span>
              </div>
              <h3>Local dbt Pipeline</h3>
              <p>
                Take raw job postings from seeds to tested marts on DuckDB. Add sources, docs, materializations, and
                GitHub Actions so the build runs without your laptop open.
              </p>
              <ul className="project-points">
                <li>
                  <Check size={15} /> DuckDB, uv, Git, VS Code
                </li>
                <li>
                  <Check size={15} /> Models, ref(), sources, tests, docs
                </li>
                <li>
                  <Check size={15} /> Scheduled GitHub Actions build
                </li>
              </ul>
              <span className="project-card-link">
                Start Project 1 <ArrowRight size={16} />
              </span>
            </a>

            <a className="project-card project-card-cloud" href="#/chapter/to-the-cloud">
              <div className="project-card-top">
                <span className="project-card-num">Project 02</span>
                <span className="project-card-tag">Cloud</span>
              </div>
              <h3>The Auditor on Databricks</h3>
              <p>
                Build a layered warehouse project with Jinja-heavy cleanup, macros, a star schema, unit tests, snapshots,
                an incremental model, and a Databricks Job running in production.
              </p>
              <ul className="project-points">
                <li>
                  <Check size={15} /> Staging, intermediate, and marts
                </li>
                <li>
                  <Check size={15} /> Star schema with a job-skill bridge
                </li>
                <li>
                  <Check size={15} /> Snapshots, incremental builds, orchestration
                </li>
              </ul>
              <span className="project-card-link">
                Start Project 2 <ArrowRight size={16} />
              </span>
            </a>
          </div>
        </section>

        <section className="home-section curriculum" id="curriculum" aria-labelledby="curriculum-title">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow-small">The curriculum</p>
              <h2 id="curriculum-title">
                Four parts. {totalLessons} lessons. Two finish lines.
              </h2>
            </div>
            <p className="section-side-copy">
              Follow the path from top to bottom, or use the search and contents to jump straight to the question you
              are trying to answer. Every chapter ends with practice and worked solutions.
            </p>
          </div>

          <div className="curriculum-parts">
            {parts.map((part) => {
              let partDone = 0;
              let partTotal = 0;
              for (const chapter of part.chapters) {
                for (const lesson of chapter.lessons) {
                  partTotal += 1;
                  if (completed.has(lessonKey(chapter.slug, lesson.slug))) partDone += 1;
                }
              }
              const partPercent = partTotal > 0 ? Math.round((partDone / partTotal) * 100) : 0;

              return (
                <section className="curriculum-part" key={part.id} aria-labelledby={`part-title-${part.id}`}>
                  <div className="part-head">
                    <span className="part-number" aria-hidden="true">
                      {part.number}
                    </span>
                    <div className="part-head-copy">
                      <p className="eyebrow-small">{part.label}</p>
                      <h3 id={`part-title-${part.id}`}>{part.title}</h3>
                      <p className="part-tagline">{part.tagline}</p>
                      <p className="part-desc">{part.description}</p>
                    </div>
                    <div className="part-progress">
                      <div className="part-progress-text">
                        <span>Part progress</span>
                        <strong>
                          {partDone}/{partTotal}
                        </strong>
                      </div>
                      <div className="progress-track thin">
                        <span style={{ width: `${partPercent}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="chapter-grid">
                    {part.chapters.map((chapter) => {
                      const doneCount = chapter.lessons.filter((lesson) =>
                        completed.has(lessonKey(chapter.slug, lesson.slug)),
                      ).length;
                      const lessonCount = chapter.lessons.length;
                      const practiceCount = getChapterPracticeCount(chapter.slug);
                      const minutes = getChapterMinutes(chapter.slug);
                      const chapterComplete = doneCount === lessonCount;

                      return (
                        <a
                          className={`curriculum-card ${chapterComplete ? 'is-complete' : ''}`}
                          href={`#/chapter/${chapter.slug}`}
                          key={chapter.slug}
                        >
                          <div className="curriculum-card-top">
                            <span className="curriculum-code">{chapter.code}</span>
                            <span className="curriculum-card-state">
                              {chapterComplete ? (
                                <>
                                  <CheckCircle2 size={15} /> Complete
                                </>
                              ) : doneCount > 0 ? (
                                `${doneCount}/${lessonCount} done`
                              ) : (
                                <ArrowUpRight size={16} />
                              )}
                            </span>
                          </div>
                          <h4>{chapter.title}</h4>
                          <p className="curriculum-card-desc">{chapter.description}</p>
                          <div className="curriculum-card-foot">
                            <span>
                              <BookOpen size={14} /> {formatCount(lessonCount, 'lesson')}
                            </span>
                            {practiceCount > 0 && (
                              <span>
                                <FlaskConical size={14} /> {formatCount(practiceCount, 'exercise')}
                              </span>
                            )}
                            <span>
                              <Clock size={14} /> {minutes} min
                            </span>
                          </div>
                          {doneCount > 0 && (
                            <div className="progress-track thin curriculum-card-progress">
                              <span style={{ width: `${Math.round((doneCount / lessonCount) * 100)}%` }} />
                            </div>
                          )}
                        </a>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </section>

        <section className="home-cta" aria-labelledby="home-cta-title">
          <div className="home-cta-copy">
            <p className="eyebrow-small">Ready when you are</p>
            <h2 id="home-cta-title">Start with the question behind the tool: what does dbt actually do?</h2>
            <p>
              Read the first chapter in four minutes. Bring a terminal for the second. By the end of Part 2, you will
              have a pipeline you can share.
            </p>
          </div>
          <a className="btn btn-primary btn-lg" href={lessonHref(firstLesson)}>
            Open the first lesson <ArrowRight size={18} />
          </a>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
