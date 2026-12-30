import type { Part } from '../types';
import { makeLesson } from './makeLesson';
import toolSetupRaw from '../content/04-tool-setup.md?raw';
import terminalRaw from '../content/05-terminal-essentials.md?raw';
import dbtSetupRaw from '../content/06-dbt-setup.md?raw';
import modelsRaw from '../content/07-first-models.md?raw';
import jinjaRaw from '../content/08-dependencies-and-jinja.md?raw';
import propertiesRaw from '../content/09-sources-and-properties.md?raw';
import docsRaw from '../content/10-docs-and-dag.md?raw';
import materializationsRaw from '../content/11-materializations.md?raw';
import testsOneRaw from '../content/12-tests-part-1.md?raw';
import shipRaw from '../content/13-ship-and-automate.md?raw';
import showcaseRaw from '../content/14-showcase.md?raw';

export const foundationsPart: Part = {
  id: 'foundations',
  number: '02',
  label: 'Foundations',
  title: 'Build and ship Project 1',
  tagline: 'A local dbt pipeline, from setup to GitHub Actions',
  description:
    'Learn the core workflow on a laptop. You will set up dbt with DuckDB, write and refactor models, declare sources, generate docs, add tests, and automate the build with GitHub Actions.',
  chapters: [
    {
      slug: 'tool-setup',
      code: '1.01',
      title: 'Tool Setup',
      description:
        'Install the workshop: VS Code, Git, uv, and DuckDB CLI. Understand what a project environment is and why dbt belongs inside one.',
      outline: [
        'Tool Setup (Lesson Intro)',
        'VS Code install',
        'Terminal setup',
        'Git install',
        'What is an environment',
        'uv install',
        'DuckDB CLI install',
      ],
      lessons: [
        makeLesson(
          'build-your-workshop',
          'Build your workshop',
          'Install and verify the five tools for Project 1, and set up one Python environment per project with uv.',
          8,
          toolSetupRaw,
          [
            'VS Code, Git, uv, and DuckDB CLI are everything you need for Project 1.',
            'uv keeps dbt and its adapter inside the project instead of your global Python.',
            'Verify each install with its version command before you debug anything else.',
          ],
        ),
      ],
    },
    {
      slug: 'terminal-intro',
      code: '1.01b',
      title: 'Terminal Intro (Optional)',
      description:
        'A gentle primer for the command line: navigate folders, create and remove files, read help, and build confidence with seven small drills.',
      outline: [
        'Terminal Lesson Note',
        'Terminal Intro (Lesson Intro)',
        'Intro to the Terminal',
        'Installing / Opening the Terminal',
        'Basic Terminal Commands (pwd, ls, cd)',
        'Working with Files & Folders (mkdir, touch, rm)',
        'Getting Help',
        'Explore Working Directory (1.01b.1)',
        'Create New Folder (1.01b.2)',
        'Change Directory and List Contents (1.01b.3)',
        'Create Text File (1.01b.4)',
        'Copy and Rename File (1.01b.5)',
        'Overwrite and Append Text (1.01b.6)',
        'Remove Files and Directory (1.01b.7)',
      ],
      lessons: [
        makeLesson(
          'terminal-essentials',
          'Speak terminal, gently',
          'Five ideas and seven drills: where you are, what is here, how to move, how to change files, and how to ask for help.',
          12,
          terminalRaw,
          [
            'Run pwd and ls whenever a path surprises you.',
            '> overwrites a file and >> appends to it; both are worth checking with cat.',
            'Tab completion prevents typos, and rm has no Trash can.',
          ],
        ),
      ],
    },
    {
      slug: 'dbt-setup',
      code: '1.02',
      title: 'dbt Setup',
      description:
        'Install dbt with the DuckDB adapter, learn the anatomy of a project, write a profiles.yml, and run inspection and execution commands with confidence.',
      outline: [
        'dbt Setup (Lesson Intro)',
        'Setup Project',
        'Project Anatomy',
        'Profiles YAML',
        'Inspection Commands',
        'Execution Commands',
        'Compile & Clean Commands',
        'dbt show',
        'Upcoming Lesson Note',
        'Teardown',
        'Set Up the Explorer Repo (1.02.1)',
        'Install dbt & Create the Project (1.02.2)',
        'Connect Project to DuckDB (1.02.3)',
        'Seed, Run, & Test (1.02.4)',
        'Find DuckDB File Limits (1.02.5)',
        'Clean, Compile, & Show (1.02.6)',
        'Setup Empty dbt Project Folder (1.02.7)',
      ],
      lessons: [
        makeLesson(
          'from-empty-folder-to-first-build',
          'From empty folder to first build',
          'Create the Explorer project, connect it to a local DuckDB file, and learn the commands you will use every day.',
          12,
          dbtSetupRaw,
          [
            'profiles.yml lives outside the repo and points dbt at the right warehouse output.',
            'dbt debug checks the project, profile, and connection before anything else.',
            'dbt build runs seeds, snapshots, models, and tests in DAG order.',
          ],
        ),
      ],
    },
    {
      slug: 'models',
      code: '1.03',
      title: 'Models',
      description:
        'Load the raw job postings, write your first two models, read errors without panic, explore the database in DuckDB UI, and make a clean first commit.',
      outline: [
        'Models (Lesson Intro)',
        'Get the data',
        'First model',
        'DuckDB UI',
        'First commit',
        'Get Data into Project (1.03.1)',
        'Explore the Raw Postings (1.03.2)',
        'Create the top_companies Model (1.03.3)',
        'Fix the platform_share Error (1.03.4)',
        'Inspect & Build salary_posts (1.03.5)',
        'Keep Data Out of Git (1.03.6)',
      ],
      lessons: [
        makeLesson(
          'first-models',
          'SQL files that become tables',
          'Turn raw postings into your first models, fix an integer-division bug, and keep generated data out of Git.',
          11,
          modelsRaw,
          [
            'A model is one select statement that dbt wraps in DDL.',
            'Decimal division needs a float factor; guard against zero with nullif.',
            'Ignore DuckDB files, .venv, target, logs, and .env before your first commit.',
          ],
        ),
      ],
    },
    {
      slug: 'dependencies-and-jinja',
      code: '1.04',
      title: 'Dependencies & Jinja',
      description:
        'Replace hardcoded table names with ref(), write reusable SQL with Jinja variables and loops, and run only the branches you need with selectors.',
      outline: [
        'Dependencies & Jinja (Lesson Intro)',
        'Hardcoding & ref()',
        'Jinja intro',
        'dbt --select',
        'Create the postings Model (1.04.1)',
        'Switch Three Models to ref() (1.04.2)',
        'Set a Jinja Variable (1.04.3)',
        'Add Years with Jinja (1.04.4)',
        'Write Columns with a Loop (1.04.5)',
        'Add remote_by_role & Run Downstream (1.04.6)',
      ],
      lessons: [
        makeLesson(
          'refs-jinja-and-selectors',
          'Dependencies, Jinja, and selectors',
          'Let ref() build the DAG, use Jinja tags for variables and loops, and select exactly the models you want to run.',
          13,
          jinjaRaw,
          [
            'ref() resolves names and records a dependency edge in the DAG.',
            'Use {% set %} for values and {% for %} with loop.last to avoid trailing commas.',
            'A plus sign selects upstream or downstream: +model looks up, model+ looks down.',
          ],
        ),
      ],
    },
    {
      slug: 'properties',
      code: '1.05',
      title: 'Properties',
      description:
        'Declare raw tables as sources, document models and columns in YAML, persist descriptions, and record why some data is excluded.',
      outline: [
        'Properties (Lesson Intro)',
        'Sources',
        'Models',
        'Switch postings to source() (1.05.1)',
        'Add job_skills to the Source (1.05.2)',
        'Create top_skills from source() (1.05.3)',
        'Describe & Persist top_skills (1.05.4)',
        'Describe the Other Five Models (1.05.5)',
        'Exclude Job Boards & Document Why (1.05.6)',
      ],
      lessons: [
        makeLesson(
          'sources-and-properties',
          'Describe data where it lives',
          'Use source() for raw inputs, ref() for models, and YAML to describe what each relation means and why it exists.',
          12,
          propertiesRaw,
          [
            'Use source() for raw inputs and ref() for models that dbt builds.',
            'source identifier lets a clean source name point at a differently named seed.',
            'Document exclusions next to the model so the decision survives the next refactor.',
          ],
        ),
      ],
    },
    {
      slug: 'docs-and-the-dag',
      code: '1.06',
      title: 'Docs & the DAG',
      description:
        'Generate and serve dbt docs, read lineage, build a model from three upstream models, and use the dbt VS Code extension to preview, compile, and navigate.',
      outline: [
        'Docs & the DAG (Lesson Intro)',
        'dbt docs',
        'The DAG',
        'Multiple ref()',
        'dbt Extension',
        'Generate & Serve Docs (1.06.1)',
        'Create role_scorecard from Three Models (1.06.2)',
        'Regenerate Docs After an Edit (1.06.3)',
        'Preview & Compile in dbt Extension (1.06.4)',
        'Navigate Models in dbt Extension (1.06.5)',
      ],
      lessons: [
        makeLesson(
          'docs-and-the-dag',
          'Docs that explain, a DAG that guides',
          'Generate a documentation site from your project, read lineage, and combine three models into a role scorecard.',
          11,
          docsRaw,
          [
            'Docs are generated from YAML, SQL, and the dependency graph, then stored as a snapshot in target/.',
            'Every ref() adds an edge; hardcoded names hide dependencies.',
            'A model with several refs can join upstream models, but all CTEs must share the final grain.',
          ],
        ),
      ],
    },
    {
      slug: 'materializations',
      code: '1.07',
      title: 'Materializations',
      description:
        'Choose between views, tables, and ephemeral models. Set project defaults and override them where a specific model needs different behavior.',
      outline: [
        'Materializations (Lesson Intro)',
        'View vs Table',
        'Model config()',
        'Project Defaults',
        'Materialization Options',
        'Make Tables the Project Default (1.07.1)',
        'Make postings a View Again (1.07.2)',
        'Make salary_posts Ephemeral (1.07.3)',
      ],
      lessons: [
        makeLesson(
          'view-table-ephemeral',
          'Views, tables, and ephemeral models',
          'Pick the right storage strategy for each model and learn where configuration belongs.',
          9,
          materializationsRaw,
          [
            'Views are cheap to build and always fresh; tables are faster to read but rebuilt fully.',
            'Ephemeral models become CTEs and cannot be queried or tested directly.',
            'Model config beats folder config, which beats the project default.',
          ],
        ),
      ],
    },
    {
      slug: 'tests-part-1',
      code: '1.08',
      title: 'Tests – Part 1',
      description:
        'Turn assumptions into generic tests, use dbt build to stop bad data early, review AI-suggested tests, and commit a tested project.',
      outline: [
        'Tests - pt 1 (Lesson Intro)',
        'Why Tests',
        'Generic Test - not_null',
        'dbt build',
        'Types of Tests',
        'Generic Test - unique',
        'Add unique & not_null Tests (1.08.1)',
        'Review AI-Suggested job_id Tests (1.08.2)',
        'Test & Fix Missing Pay Period (1.08.3)',
        'Commit the Tested Project (1.08.4)',
      ],
      lessons: [
        makeLesson(
          'tests-part-1',
          'Assertions that stop bad data',
          'Add not_null and unique tests to keys, understand the four built-in generic tests, and fix a real data quality bug with test-driven cleaning.',
          12,
          testsOneRaw,
          [
            'Generic tests live under columns in YAML; data_tests is the current key.',
            'dbt build runs models and tests in DAG order and skips downstream work on failure.',
            'Match unique tests to the grain, and turn AI suggestions into reviewed decisions.',
          ],
        ),
      ],
    },
    {
      slug: 'ship-and-automate',
      code: 'P1.1',
      title: 'Ship & Automate',
      description:
        'Project 1 milestone: push to GitHub, add a production target, run dbt on a schedule with GitHub Actions, and query the production output.',
      outline: [
        'Ship & Automate (Lesson Intro)',
        'Project Goals',
        'Push to GitHub',
        'Prod Target',
        'GitHub Actions',
        'Query It Live',
        'Supporter Dataset (Project 1)',
      ],
      lessons: [
        makeLesson(
          'ship-and-automate',
          'Put the pipeline to work',
          'Move from a local build to an automated workflow with separate dev and prod targets and a database artifact you can query.',
          10,
          shipRaw,
          [
            'Keep profiles and secrets out of Git; let CI write the profile it needs.',
            'A prod target uses the same project with different connection details.',
            'GitHub-hosted runners are temporary; upload artifacts or use a persistent warehouse to query results.',
          ],
        ),
      ],
    },
    {
      slug: 'showcase',
      code: 'P1.2',
      title: 'Showcase',
      description:
        'Project 1 finish line: write a useful README, publish dbt docs to GitHub Pages, share what you learned, and take the mid-course check-in.',
      outline: [
        'Showcase (Lesson Intro)',
        'Draft the README',
        'Docs & Pages',
        'Share on LinkedIn',
        'Mid-Course Survey',
      ],
      lessons: [
        makeLesson(
          'showcase',
          'Make the work easy to find',
          'Write a README that answers real questions, deploy generated docs to GitHub Pages, and summarize the project with specifics.',
          8,
          showcaseRaw,
          [
            'A README explains what the project is, how to run it, and which decisions shaped it.',
            'GitHub Pages can serve the generated target/ docs site; keep secrets out of the artifact.',
            'Before the advanced half, check that you can explain ref, source, build, and a failing test.',
          ],
        ),
      ],
    },
  ],
};
