import type { Part } from '../types';
import { makeLesson } from './makeLesson';
import shipAuditorRaw from '../content/27-ship-and-orchestrate.md?raw';
import finalShowcaseRaw from '../content/28-final-showcase.md?raw';

export const productionPart: Part = {
  id: 'production',
  number: '04',
  label: 'Production',
  title: 'Ship Project 2',
  tagline: 'Orchestrate the Auditor and tell its story',
  description:
    'The final steps turn the Auditor into a scheduled cloud pipeline. You will push the repository, run the build as a Databricks Job, publish docs, write the README, and choose what to learn next.',
  chapters: [
    {
      slug: 'ship-and-orchestrate',
      code: '4.01',
      title: 'Ship & Orchestrate',
      description:
        'Project 2 milestone: push the Auditor to GitHub, protect production credentials, schedule the build as a Databricks Job, and learn to read failed runs.',
      outline: [
        'Ship & Orchestrate (Lesson Intro)',
        'Project 2 Intro',
        'Push to GitHub',
        'Databricks Job',
        'Supporter Dataset (Project 2)',
      ],
      lessons: [
        makeLesson(
          'run-the-auditor-on-a-schedule',
          'Run the Auditor on a schedule',
          'Turn the Auditor into a production pipeline with a clean remote, a prod catalog build, and a scheduled Databricks Job you can debug.',
          10,
          shipAuditorRaw,
          [
            'Production means a scheduled build in a separate catalog with platform-managed secrets.',
            'The job should run dbt deps and dbt build --target prod against the prod catalog.',
            'When a job fails, separate infrastructure, connection, model, and data-test failures.',
          ],
        ),
      ],
    },
    {
      slug: 'showcase-auditor',
      code: '4.02',
      title: 'Showcase',
      description:
        'Finish the course: write the Auditor README, publish docs from production metadata, share the project with specifics, and pick your next topic.',
      outline: [
        'Showcase (Lesson Intro)',
        'Draft the README',
        'Docs & Pages',
        'Share on LinkedIn',
        'What to Learn Next',
        'End-Of-Course Survey',
      ],
      lessons: [
        makeLesson(
          'make-the-auditor-visible',
          'Make the Auditor visible',
          'Write a README that explains the architecture and decisions, deploy docs to GitHub Pages, share what you learned, and choose what comes next.',
          10,
          finalShowcaseRaw,
          [
            'A strong README covers what the project is, how to run it, and which trade-offs shaped it.',
            'Publishing docs needs a least-privilege token and descriptions safe for a public audience.',
            'Pick one next topic, improve the Auditor, and write down what changed.',
          ],
        ),
      ],
    },
  ],
};
