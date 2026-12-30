import type { Part } from '../types';
import { makeLesson } from './makeLesson';
import welcomeRaw from '../content/01-welcome.md?raw';
import whatIsDbtRaw from '../content/02-what-is-dbt.md?raw';
import dataIntroRaw from '../content/03-data-and-project-intro.md?raw';

export const orientationPart: Part = {
  id: 'orientation',
  number: '01',
  label: 'Orientation',
  title: 'Start here',
  tagline: 'Why dbt exists and what you will build',
  description:
    'Build the mental model before you touch a keyboard. You will learn what dbt changes about SQL, meet the job-postings data, and see the two projects that anchor the book.',
  chapters: [
    {
      slug: 'welcome',
      code: '00',
      title: 'Welcome',
      description:
        'A short tour of the book, the two projects, and the habits that make dbt easier to learn.',
      outline: ['Welcome'],
      lessons: [
        makeLesson(
          'read-this-first',
          'Welcome to the field book',
          'How to read this book, what you will build, and three habits to bring to every chapter.',
          4,
          welcomeRaw,
          [
            'Every chapter is one focused lesson plus a practice lab.',
            'You will build a local pipeline with DuckDB, then a cloud pipeline on Databricks.',
            'State the grain before you write a model; let dbt handle names and order.',
          ],
        ),
      ],
    },
    {
      slug: 'what-is-dbt',
      code: '00',
      title: 'What is dbt?',
      description:
        'The plain-English answer: a transformation framework that turns SQL files into a tested, documented, version-controlled pipeline.',
      outline: ['What is dbt?'],
      lessons: [
        makeLesson(
          'what-is-dbt',
          'SQL files with a seatbelt',
          'What dbt adds to SQL, how ELT differs from ETL, and where dbt stops.',
          7,
          whatIsDbtRaw,
          [
            'dbt transforms data that is already loaded in a warehouse.',
            'ref() and source() build the DAG, so dbt knows what to run and how to draw lineage.',
            'dbt does not ingest or schedule; those jobs belong to other tools.',
          ],
        ),
      ],
    },
    {
      slug: 'data-and-project-intro',
      code: '00',
      title: 'Data & project intro',
      description:
        'Meet the data job postings dataset, its four recurring traps, and the two projects you will build.',
      outline: ['Data & Project Intro'],
      lessons: [
        makeLesson(
          'the-data-and-the-projects',
          'The data and the two projects',
          'A tour of the job-postings data, the traps it hides, and the pipeline you will build in each half of the book.',
          9,
          dataIntroRaw,
          [
            'Re-scrapes, messy salaries, many-to-many skills, and changing terms are the recurring challenges.',
            'Project 1 is a local DuckDB pipeline automated with GitHub Actions.',
            'Project 2 is a layered Databricks pipeline called the Auditor.',
          ],
        ),
      ],
    },
  ],
};
