Project 1 proved the core loop on a laptop. Project 2 moves the same workflow to a cloud warehouse, where data is larger, more people can read it, and development must not touch production.

The project is called the **Auditor**. It audits the data job market across months of scraped postings: which jobs appear, which skills they require, how pay is stated, and how those signals change over time.

## Why move to Databricks?

DuckDB is excellent for local work. A cloud warehouse adds three things that matter for a team:

- **Separation.** Development writes to a dev catalog. Production writes to a prod catalog. A bad experiment cannot overwrite what stakeholders read.
- **Shared compute.** Analysts query the same governed tables without copying database files around.
- **Scheduling.** Databricks Jobs can run the dbt project on a schedule and record each run's history.

You are still writing SQL models and using dbt. The warehouse changes where the SQL runs and how targets are configured.

## Sign up and take the tour

The course uses a Databricks workspace. Sign up for the current free edition or use a workspace your employer provides. Free-tier limits and buttons change, so follow the signup flow you see rather than a memorized click path.

Once you are in the workspace, find these five areas:

| Area | What you will do there |
| --- | --- |
| **Catalog** | Create catalogs, schemas, and volumes; browse tables |
| **SQL Warehouse** | Provide compute for dbt and the SQL editor |
| **Workspace** | Browse notebooks and files |
| **Query** | Run ad-hoc SQL against tables |
| **Jobs & Pipelines** | Schedule the production dbt build in the final chapter |

The two values dbt needs from compute are the **server hostname** of your workspace and the **HTTP path** of a SQL warehouse. You will copy them into `.env` and `profiles.yml` in the next chapter.

## Create dev and prod catalogs

In Unity Catalog, the namespace hierarchy is `catalog.schema.table`. Create two catalogs so the Auditor has an isolated development home and production home:

```sql
CREATE CATALOG IF NOT EXISTS auditor_dev;
CREATE CATALOG IF NOT EXISTS auditor_prod;

CREATE SCHEMA IF NOT EXISTS auditor_dev.raw;
CREATE SCHEMA IF NOT EXISTS auditor_prod.raw;
```

If your workspace does not allow you to create catalogs, use two separate schemas inside the catalog you do have, for example `workspace.auditor_dev_raw` and `workspace.auditor_prod_raw`. The principle is the same: dbt's `dev` and `prod` targets must never write to the same schema.

> Catalog names are placeholders. Pick names that fit your workspace, then keep them consistent in your SQL, your `.env` file, and your profile.

## Land the raw files in a volume

A **volume** is governed storage for files inside Unity Catalog. Create one in each raw schema and upload `job_postings.csv` and `job_skills.csv`:

```sql
CREATE VOLUME IF NOT EXISTS auditor_dev.raw.landing;
CREATE VOLUME IF NOT EXISTS auditor_prod.raw.landing;
```

Upload both CSV files through the Catalog UI or a notebook. Then create raw tables from the files in each catalog. Databricks SQL can read a CSV directly with `read_files`:

```sql
CREATE OR REPLACE TABLE auditor_dev.raw.job_postings AS
SELECT *
FROM read_files(
    '/Volumes/auditor_dev/raw/landing/job_postings.csv',
    format => 'csv',
    header => true,
    inferSchema => true
);

CREATE OR REPLACE TABLE auditor_dev.raw.job_skills AS
SELECT *
FROM read_files(
    '/Volumes/auditor_dev/raw/landing/job_skills.csv',
    format => 'csv',
    header => true,
    inferSchema => true
);
```

Repeat the two table statements for `auditor_prod` using the prod volume path. Now each catalog has raw postings and raw skills.

Check that the row counts look sensible:

```sql
SELECT
    'job_postings' AS table_name,
    COUNT(*) AS rows
FROM auditor_dev.raw.job_postings
UNION ALL
SELECT
    'job_skills',
    COUNT(*)
FROM auditor_dev.raw.job_skills;
```

## How the advanced project is organized

The Auditor follows a layered pattern you will build over the next eleven chapters:

```text
raw.job_postings ─┐
                  ├─▶ staging ─▶ intermediate ─▶ marts (facts, dimensions, bridge)
raw.job_skills ───┘                  │
                                     ├─▶ snapshots (history for changing terms)
                                     └─▶ incremental daily scrape facts
```

Each layer has one job. Staging cleans one source. Intermediate joins and applies business logic. Marts serve consumers. Snapshots and incremental models handle change over time.

## Kickoff checklist

- [ ] You can open your Databricks workspace.
- [ ] A SQL warehouse is running and you know its HTTP path.
- [ ] `auditor_dev` and `auditor_prod` exist, each with a `raw` schema.
- [ ] Both raw tables exist in both catalogs with the expected row counts.
- [ ] You have not stored a personal access token in a notebook or in Git.

Do not skip the separate prod catalog because "it is only a course project." The habit of isolating targets is the point. Next, you connect your local dbt project to these catalogs with a profile that keeps secrets in environment variables.
