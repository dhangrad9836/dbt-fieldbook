import type { Part } from '../types';
import { makeLesson } from './makeLesson';
import toCloudRaw from '../content/15-to-the-cloud.md?raw';
import localSetupRaw from '../content/16-local-setup.md?raw';
import dataModelingRaw from '../content/17-data-modeling.md?raw';
import jinjaTwoRaw from '../content/18-jinja-pt2.md?raw';
import macrosOneRaw from '../content/19-macros-pt1.md?raw';
import macrosTwoRaw from '../content/20-macros-pt2.md?raw';
import starSchemaRaw from '../content/21-star-schema.md?raw';
import analysesRaw from '../content/22-analyses.md?raw';
import testsTwoRaw from '../content/23-tests-pt2.md?raw';
import testsThreeRaw from '../content/24-tests-pt3.md?raw';
import snapshotsRaw from '../content/25-snapshots.md?raw';
import incrementalRaw from '../content/26-incremental-models.md?raw';

export const advancedPart: Part = {
  id: 'advanced',
  number: '03',
  label: 'Advanced',
  title: 'Think in layers and time',
  tagline: 'Build the Auditor on Databricks',
  description:
    'Move from local models to a production-grade warehouse project. You will work in three layers, write Jinja-heavy analyses and macros, build a star schema, test logic with unit tests, snapshot changing data, and ship an incremental model.',
  chapters: [
    {
      slug: 'to-the-cloud',
      code: '3.01',
      title: 'To the Cloud',
      description:
        'Understand why the Auditor moves to Databricks, create isolated dev and prod catalogs, land raw files in volumes, and load the raw tables.',
      outline: [
        'To the Cloud (Lesson Intro)',
        'Advanced Chapter Topics',
        'Project Kickoff',
        'Databricks Signup',
        'Databricks Tour',
        'Ingest Data',
        'dev & prod Catalogs',
      ],
      lessons: [
        makeLesson(
          'into-the-cloud',
          'From laptop to lakehouse',
          'Set up a Databricks workspace, create isolated dev and prod catalogs, and land the raw Auditor data.',
          10,
          toCloudRaw,
          [
            'Dev and prod should never write to the same catalog or schema.',
            'Unity Catalog namespaces are catalog.schema.table; volumes hold the raw CSV files.',
            'Raw tables stay raw. Cleaning and business rules belong in dbt layers.',
          ],
        ),
      ],
    },
    {
      slug: 'local-setup',
      code: '3.02',
      title: 'Local Setup',
      description:
        'Scaffold the Auditor repository, keep Databricks credentials in .env, write dev and prod profile outputs, and prove the connection with dbt debug.',
      outline: [
        'Local Setup (Lesson Intro)',
        'Setup Repo',
        'Databricks Profile',
        'Create Project',
        'Test the Setup',
        'SQLTools (Optional)',
        'Commit the Setup',
      ],
      lessons: [
        makeLesson(
          'connect-to-databricks',
          'Connect without leaking secrets',
          'Wire a local dbt project to Databricks using environment variables, a two-target profile, and a clean Git boundary.',
          10,
          localSetupRaw,
          [
            'env_var() keeps tokens out of YAML and fails loudly when a value is missing.',
            'The same dbt project writes to different catalogs by switching between dev and prod targets.',
            'Commit .env.example, ignore .env, and revoke any token that reaches Git.',
          ],
        ),
      ],
    },
    {
      slug: 'data-modeling',
      code: '3.03',
      title: 'Data Modeling',
      description:
        'Create staging, intermediate, and marts folders; declare raw sources; build the jobs and skills models; and document the caveats that will drive later tests.',
      outline: [
        'Data Modeling (Lesson Intro)',
        'The Three Layers',
        'Sources',
        'Jobs Model',
        'Skills Model',
        'Properties YAML',
        'Scaffold the Auditor Repo (3.03.1)',
        'Connect the Auditor to Databricks (3.03.2)',
        'Declare the Raw Sources (3.03.3)',
        'Set Up the Three Layers (3.03.4)',
        'Clean stg_postings (3.03.5)',
        'Fill the Three Layers (3.03.6)',
        'Document the Data Caveats (3.03.7)',
      ],
      lessons: [
        makeLesson(
          'three-layers-one-clear-grain',
          'Three layers, one clear grain',
          'Structure the Auditor so staging cleans, intermediate decides, and marts serve. Declare sources and write the jobs and skills staging models.',
          15,
          dataModelingRaw,
          [
            'Staging handles one source; intermediate joins and decides; marts expose facts, dimensions, and bridges.',
            'stg_postings is one row per job per scrape day; stg_job_skills is one row per job-skill pair.',
            'Write caveats into YAML descriptions so tests and docs reflect reality.',
          ],
        ),
      ],
    },
    {
      slug: 'jinja-pt-2',
      code: '3.04',
      title: 'Jinja Pt.2',
      description:
        'Use the analyses folder for compiled-only SQL, generate profiling queries with loops, and apply filters and conditionals to build repeatable investigations.',
      outline: [
        'Jinja Pt.2 (Lesson Intro)',
        'Analyses Folder',
        'Loops',
        'Filters',
        'Conditionals',
        'Clean Benefits Column',
        'Count Nulls in One Column (3.04.1)',
        'Set the Column Once (3.04.2)',
        'Loop the Null Profile (3.04.3)',
        'Label Each Column (3.04.4)',
        'Rebuild the Remote Flag (3.04.5)',
      ],
      lessons: [
        makeLesson(
          'analyses-loops-filters',
          'Analyses, loops, and conditionals',
          'Ask data quality questions with analyses, generate repetitive SQL with loops, and keep row-level cleaning in SQL where it belongs.',
          12,
          jinjaTwoRaw,
          [
            'Analyses compile like models but do not materialize; promote them when others depend on them.',
            'Jinja runs at compile time, not per row. Use SQL functions for row-level cleanup.',
            'Null profiles are more useful in long format with readable labels and a union-all loop.',
          ],
        ),
      ],
    },
    {
      slug: 'macros-pt-1',
      code: '3.05',
      title: 'Macros Pt.1',
      description:
        'Write custom macros, override generate_schema_name to control layer schemas, install dbt_utils, and list warehouse values without hardcoding.',
      outline: [
        'Macros Pt.1 (Lesson Intro)',
        'Macros Intro',
        'Custom Macros',
        'Install a Package',
        'Override Built-in Macros',
        'Copy the Schema Override (3.05.1)',
        'Write a null_check Macro (3.05.2)',
        'List Pay Units with dbt_utils (3.05.3)',
      ],
      lessons: [
        makeLesson(
          'macros-and-packages',
          'Macros, schemas, and packages',
          'Package repeated SQL in macros, reshape schema naming by overriding a built-in, and install dbt_utils for reusable tools.',
          12,
          macrosOneRaw,
          [
            'Macros return SQL fragments; use them when logic repeats or a rule needs one home.',
            'A generate_schema_name override must still protect dev and prod from sharing schemas.',
            'Commit packages.yml and package-lock.yml; let dbt deps recreate dbt_packages.',
          ],
        ),
      ],
    },
    {
      slug: 'macros-pt-2',
      code: '3.06',
      title: 'Macros Pt.2',
      description:
        'Clean salary text with SQL, extract and average numeric ranges, and annualize pay with a documented parse_salary macro that refuses to guess.',
      outline: [
        'Macros Pt.2 (Lesson Intro)',
        'Salary Cleanup w/ SQL',
        'Macro - parse_salary()',
      ],
      lessons: [
        makeLesson(
          'parse-salary',
          'Turn messy pay into a clean estimate',
          'Separate numeric extraction from annualization: clean text in SQL, then convert units with a macro that documents its assumptions.',
          11,
          macrosTwoRaw,
          [
            'Extract and average numbers in SQL before hiding parsing inside a macro.',
            'Annualize yearly, monthly, weekly, daily, and hourly pay with explicit multipliers.',
            'Return NULL for unknown units instead of guessing, and document the assumptions.',
          ],
        ),
      ],
    },
    {
      slug: 'star-schema',
      code: '3.07',
      title: 'The Star Schema',
      description:
        'Shape the marts around facts, dimensions, and a bridge table for many-to-many job skills. Add seeds, surrogate keys, and an enriched intermediate model.',
      outline: [
        'The Star Schema (Lesson Intro)',
        "What We're Building",
        'Intermediate Model',
        'Fact Table',
        'Seeds',
        'Dimension Tables',
        'Bridge Table',
      ],
      lessons: [
        makeLesson(
          'facts-dimensions-bridge',
          'Facts, dimensions, and a bridge',
          'Build the Auditor star schema: an enriched posting fact, job and skill dimensions, a job-skill bridge, and seeds for small lookups.',
          13,
          starSchemaRaw,
          [
            'A star schema keeps facts at a declared grain and surrounds them with descriptive dimensions.',
            'Many-to-many relationships belong in a bridge table, not in a repeated column.',
            'Count distinct job IDs when the question is about jobs, not scrape observations.',
          ],
        ),
      ],
    },
    {
      slug: 'analyses',
      code: '3.08',
      title: 'Analyses',
      description:
        'Use one-off analyses to measure skill demand, profile re-scrapes, find missing-ID months, stress-test rankings, and quantify job-board share.',
      outline: [
        'Analyses (Lesson Intro)',
        'Analyses vs Models',
        'In-Demand Skills',
        'Highest-Paying Skills (BONUS)',
        'Profile the Re-Scrapes (3.08.1)',
        'Find the Missing-ID Months (3.08.2)',
        'Recheck the Remote Ranking (3.08.3)',
        'Seed the Job Boards (3.08.4)',
        'Measure Job-Board Share (3.08.5)',
      ],
      lessons: [
        makeLesson(
          'ask-the-auditor-hard-questions',
          'Ask the Auditor hard questions',
          'Profile uncertainty before turning it into a model: re-scrape frequency, missing IDs, small-sample rankings, and job-board policy.',
          13,
          analysesRaw,
          [
            'Analyses are scratch queries with ref() and Jinja; promote them when someone depends on the result.',
            'Profile raw sources for missing IDs; staging filters have already hidden those rows.',
            'Use medians, distinct jobs, and minimum sample sizes for pay and ranking comparisons.',
          ],
        ),
      ],
    },
    {
      slug: 'tests-pt-2',
      code: '3.09',
      title: 'Tests Pt.2',
      description:
        'Move beyond not_null and unique: use accepted_values, relationships, severity warnings, where clauses, and your own generic tests.',
      outline: [
        'Tests Pt.2 (Lesson Intro)',
        'Tests Refresher',
        'Generic Tests pt.2',
        'Custom Generic Tests',
        'Test-Driven Cleaning',
        'Test One Row per Job (3.09.1)',
        'Guard the Pay Units (3.09.2)',
        'Warn on Missing Locations (3.09.3)',
        'Check Jobs Have Skills (3.09.4)',
        'Write a not_blank Test (3.09.5)',
      ],
      lessons: [
        makeLesson(
          'domains-relationships-and-custom-tests',
          'Domains, relationships, and custom tests',
          'Guard pay units, check relationships in both directions, warn without blocking, and write a reusable not_blank test.',
          14,
          testsTwoRaw,
          [
            'Relationships tests check direction; point them at the bridge to catch jobs with zero skills.',
            'severity: warn keeps a known quality issue visible without failing the build.',
            'A custom generic test is a macro that returns failing rows; zero rows means pass.',
          ],
        ),
      ],
    },
    {
      slug: 'tests-pt-3',
      code: '3.10',
      title: 'Tests Pt.3',
      description:
        'Write singular tests for multi-row rules, fix duplicate skill pairs with test-driven cleaning, and pin staging logic with YAML unit tests.',
      outline: [
        'Tests Pt.3 (Lesson Intro)',
        'Tests Refresher',
        'Singular Tests',
        'Unit Tests',
        'Test Unique Skill Pairs (3.10.1)',
        'Fix Duplicate Skill Pairs (3.10.2)',
        'Test for Thin Scrape Days (3.10.3)',
        'Unit Test the Staging Filters (3.10.4)',
      ],
      lessons: [
        makeLesson(
          'singular-and-unit-tests',
          'Test whole queries and exact logic',
          'Use singular tests for rules that span rows and unit tests for exact input-output behavior of staging filters.',
          13,
          testsThreeRaw,
          [
            'A singular test is a SQL file in tests/ that returns failing rows; zero rows is a pass.',
            'Unit tests pin model logic with fixed YAML input and expected rows, independent of warehouse data.',
            'Write the test first, watch it fail, fix the cause, and keep the test as the guard.',
          ],
        ),
      ],
    },
    {
      slug: 'snapshots',
      code: '3.11',
      title: 'Snapshots',
      description:
        'Track slowly changing terms with dbt snapshots. Choose a strategy, create an ephemeral input, simulate three months of changes, and query history.',
      outline: [
        'Snapshots (Lesson Intro)',
        'Slowly Changing Dimensions',
        'Walkthrough Manual “Snapshot”',
        'Build the Snapshot',
        'Count Term Changes (3.11.1)',
        'Create the Ephemeral Terms Input (3.11.2)',
        'Snapshot the July Terms (3.11.3)',
        'Snapshot August & September (3.11.4)',
        'Run the Snapshot for Today (3.11.5)',
      ],
      lessons: [
        makeLesson(
          'remember-how-terms-change',
          'Remember how terms change',
          'Build a type 2 slowly changing dimension with dbt snapshots, simulate monthly changes, and query history as of any date.',
          12,
          snapshotsRaw,
          [
            'Snapshots add validity windows: dbt_valid_from, dbt_valid_to, and dbt_scd_id.',
            'Use check_cols when there is no reliable updated_at; use timestamp when there is.',
            'Rerunning a snapshot without changes is idempotent; deletions need an explicit policy.',
          ],
        ),
      ],
    },
    {
      slug: 'incremental-models',
      code: '3.12',
      title: 'Incremental Models',
      description:
        'Make fct_daily_scrapes incremental with merge, add a lookback window, reload a month range with variables, and know when a full refresh is the right tool.',
      outline: [
        'Incremental Models (Lesson Intro)',
        'Incremental Intro',
        'Incremental Build',
        'Full Refresh',
        'Make fct_daily_scrapes Incremental (3.12.1)',
        'Reload April to June (3.12.2)',
        'Full-Refresh a Missing Day (3.12.3)',
        'Build & Commit the Auditor (3.12.4)',
      ],
      lessons: [
        makeLesson(
          'process-only-what-changed',
          'Process only what changed',
          'Build an incremental daily scrape fact with a three-day lookback, reload a historical range with vars, and repair old gaps with a full refresh.',
          13,
          incrementalRaw,
          [
            'Incremental models need a unique key, a strategy, and an is_incremental() filter.',
            'A lookback window catches late-arriving and corrected recent data; merge keeps reruns idempotent.',
            'Full refresh or a targeted variable reload repairs gaps older than the lookback window.',
          ],
        ),
      ],
    },
  ],
};
