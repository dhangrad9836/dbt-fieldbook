import { useState } from 'react';
import { ChevronDown, Eye, EyeOff, Lightbulb } from 'lucide-react';
import type { Practice } from '../types';
import { LEVEL_LABELS } from '../types';
import { formatCount } from '../utils';
import { Markdown } from './Markdown';

function practiceDomId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '-');
}

function PracticeCard({ practice, index }: { practice: Practice; index: number }) {
  const [open, setOpen] = useState(false);
  const domId = practiceDomId(practice.id);
  const solutionId = `solution-${domId}`;

  return (
    <article className={`practice-card level-${practice.level} ${open ? 'is-open' : ''}`}>
      <div className="practice-card-top">
        <span className="practice-id">{practice.id}</span>
        <span className={`level-badge level-${practice.level}`}>
          <span className="level-dot" />
          {LEVEL_LABELS[practice.level]}
        </span>
        <span className="practice-number">Exercise {String(index).padStart(2, '0')}</span>
      </div>
      <h3 className="practice-title">{practice.title}</h3>
      <div className="prose prose-compact">
        <Markdown>{practice.prompt}</Markdown>
      </div>
      <div className="practice-actions">
        <button
          type="button"
          className="solution-toggle"
          aria-expanded={open}
          aria-controls={solutionId}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <EyeOff size={17} /> : <Eye size={17} />}
          <span>{open ? 'Hide solution' : 'Show solution'}</span>
          <ChevronDown size={16} className={`solution-chevron ${open ? 'is-open' : ''}`} />
        </button>
      </div>
      <div id={solutionId} className="solution-panel" hidden={!open}>
        <div className="solution-label">
          <Lightbulb size={15} />
          <span>Worked solution</span>
        </div>
        <div className="prose prose-compact">
          <Markdown>{practice.solution}</Markdown>
        </div>
      </div>
    </article>
  );
}

export function isGenericLabTitle(title: string): boolean {
  return /^(practice lab|try it: practice lab)$/i.test(title.trim());
}

export function PracticeLab({
  practices,
  labTitle,
  labNote,
}: {
  practices: Practice[];
  labTitle: string;
  labNote: string;
}) {
  if (practices.length === 0) return null;
  const warmups = practices.filter((practice) => practice.level === 'warmup').length;
  const heading = labTitle && !isGenericLabTitle(labTitle) ? labTitle : 'Try it before you open the solution';

  return (
    <section className="practice-lab" id="practice-lab" aria-label="Practice lab">
      <div className="practice-lab-head">
        <div>
          <p className="eyebrow-small">Practice lab</p>
          <h2>{heading}</h2>
        </div>
        <div className="practice-lab-meta">
          <span className="practice-count-pill">{formatCount(practices.length, 'exercise')}</span>
          {warmups > 0 && <span className="practice-warmup-note">{warmups} warm-up{warmups === 1 ? '' : 's'} to start</span>}
        </div>
      </div>
      <p className="practice-lab-intro">
        Type your answer, run it, then reveal the worked solution to compare. Getting stuck for two minutes is part of the lesson.
      </p>
      {labNote && (
        <div className="practice-lab-note prose prose-compact">
          <Markdown>{labNote}</Markdown>
        </div>
      )}
      <div className="practice-list">
        {practices.map((practice, index) => (
          <PracticeCard key={practice.id} practice={practice} index={index + 1} />
        ))}
      </div>
    </section>
  );
}
