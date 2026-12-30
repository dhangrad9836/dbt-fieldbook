The course uses a dataset of scraped data job postings. It is a good teaching dataset because the questions are intuitive and the traps are real.

You will see job titles, companies, locations, remote flags, posting dates, salaries, and the skills attached to each posting. One table holds the postings. Another holds the skills linked to each job.

## A quick tour of the data

The exact columns change as the data is cleaned, but the raw postings table contains columns like these:

| Column | What it means | Why it matters |
| --- | --- | --- |
| `job_id` | Identifier for a posting | The key you will test for uniqueness |
| `job_title` | Title shown in the ad | Used to group roles and detect duplicates |
| `company_name` | Employer | Used for top-company and job-board analysis |
| `job_location` | Location text | Often missing or inconsistent |
| `job_work_from_home` | Remote flag | A boolean you will test against title text |
| `job_posted_date` | Date the ad was posted | Drives time-based analysis |
| `salary_year_avg`, `salary_hour_avg` | Pay estimates | Missing often; formats vary |
| `salary_rate` or pay period | Unit for the pay figure | Yearly, monthly, hourly, and so on |
| `scraped_at` | When the pipeline saw the ad | Creates multiple rows across scrape dates |

The skills table links a posting to a skill:

| Column | What it means |
| --- | --- |
| `job_id` | The posting the skill belongs to |
| `skill` | A skill name such as `python`, `sql`, or `dbt` |

## Four traps you will meet

**Re-scrapes create duplicate-looking rows.** A job can appear once per scrape day. Before you count "unique jobs", decide whether your grain is one row per job or one row per job per day.

**Salary is messy.** Some postings have yearly pay, some hourly. Some are missing. Averages hide ranges and skew toward jobs that publish pay at all.

**Skills are many-to-many.** One job has many skills and one skill belongs to many jobs. You cannot put a single skill column on a fact table without losing information. That is why you will build a bridge table.

**Terms change.** Definitions and classifications shift over time. The advanced project snapshots them so you can see what changed and when.

> Treat every surprise as a future test. If a bad row slowed you down, write a test that catches it next time.

## The two projects

**Project 1: Local dbt Pipeline.** You set up a local DuckDB warehouse, load the raw data, build your first models, add sources, descriptions, tests, and materializations, then automate the build with GitHub Actions. The goal is confidence with the core workflow.

**Project 2: Production Cloud Pipeline.** You move to Databricks, build staging, intermediate, and mart layers for an "Auditor" project, add Jinja-heavy cleanup, macros, a star schema, snapshots, incremental models, and a production Job. The goal is the judgment to run dbt for other people.

## How the chapters fit together

The first half gives you the vocabulary. The advanced half revisits the same ideas with more nuance: not just "how do I write a test" but "which test would have caught this bug, and should it stop the pipeline or only warn me?"

Some chapters are marked optional or bonus in the course outline. The terminal chapter is here if you need it. The supporter dataset is an optional extra from the course; every practice in this book works without it.

Next, you will pick up the tools. Bring a terminal and a little patience.

:::practice 0.2 | Find the grain | warmup
A job posting appears twice in the raw data: once on July 1 and once on July 2. The `job_id` is the same on both rows. Should `job_id` be unique in a model called `stg_postings` if that model keeps every scrape?

### Solution
No. If the model keeps every scrape, the grain is **one row per posting per scrape**, so `job_id` repeats.

You have two clean options:

1. Keep every scrape and test uniqueness on the pair `(job_id, scraped_at)`.
2. Deduplicate to the latest scrape and test `job_id` alone.

Pick the grain your downstream models need, then write the test that matches it. A `unique` test on `job_id` is correct only for option 2.
:::
