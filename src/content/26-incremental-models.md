A full rebuild is simple and correct. It is also wasteful when a table grows every day and only the newest rows change. An **incremental model** stores its result and processes only the rows that need attention on later runs.

## When incremental is worth it

Use incremental when:

- The table is large and a full rebuild is slow or expensive.
- New data arrives in a predictable pattern, such as daily scrapes or appended events.
- You have a reliable way to identify new or changed rows.

Do not reach for incremental on a small dimension or a 5,000-row table. A full refresh is easier to debug, and views or tables are already fast enough. Incremental adds state, and state adds failure modes.

## Configure an incremental model

Create `models/marts/fct_daily_scrapes.sql`:

```sql
{{ config(
    materialized='incremental',
    unique_key='scrape_date',
    incremental_strategy='merge',
    on_schema_change='append_new_columns'
) }}

select
    cast(scraped_at as date) as scrape_date,
    count(*) as postings,
    count(distinct job_id) as unique_jobs,
    count(distinct company_name) as companies,
    round(
        100.0 * sum(case when is_remote then 1 else 0 end) / count(*),
        1
    ) as remote_share
from {{ ref('stg_postings') }}
where scraped_at is not null

{% if is_incremental() %}
  and cast(scraped_at as date) >= (
      select date_sub(
          coalesce(max(scrape_date), cast('1900-01-01' as date)),
          3
      )
      from {{ this }}
  )
{% endif %}

group by cast(scraped_at as date)
```

Three pieces make it work:

- **`materialized='incremental'`** tells dbt to create the table once and modify it on later runs.
- **`unique_key='scrape_date'`** and **`incremental_strategy='merge'`** tell dbt how to match existing rows. New dates are inserted; existing dates are updated.
- **`is_incremental()`** is true only when the target table already exists and the run is not a full refresh. `{{ this }}` refers to that existing table.

The lookback window goes back three days before the latest stored scrape date. Reprocessing the newest days catches late-arriving rows and corrections to recent data. The merge makes those reprocessed days idempotent: rerunning the model does not duplicate rows.

## First run versus later runs

The first time you run the model:

```bash
uv run --env-file .env dbt run --select fct_daily_scrapes
```

`is_incremental()` is false. dbt runs the full query and creates the table with all available days.

On the second run, dbt compiles the query with the `where` clause included. Only recent days are scanned; merge updates or inserts by `scrape_date`.

You can prove both behaviors in the compiled files under `target/compiled/auditor/models/marts/`. Look for the `where` clause and the merge statement dbt writes.

Check for duplicates after a second run:

```sql
select scrape_date, count(*) as rows
from auditor_dev.marts.fct_daily_scrapes
group by scrape_date
having count(*) > 1;
```

Zero rows means the grain held.

## Reload a range or run a full refresh

Sometimes you need to reprocess data outside the lookback window, such as when you discover two months of missing or wrong rows. Two tools cover it:

1. **A targeted reload with variables.** Add a `reload_start` and `reload_end` branch inside the `is_incremental()` block so a run can scan a specific date range. Merge updates rows in that range and inserts missing ones.
2. **A full refresh.** `dbt run --full-refresh --select fct_daily_scrapes` ignores the incremental filter, rebuilds the table from scratch, and resets the stored result. It is the simple hammer for a broken table.

Prefer a targeted reload for large tables, because a full refresh may scan months or years of data. Prefer a full refresh when the table is small, the incremental state is unclear, or you are changing the model's grain.

Full refresh is also the command that repairs a missing **old** day. A normal incremental run only looks forward from the latest stored date; if the gap is older than the lookback window, dbt never sees it.

> Changing the grain of an incremental model, such as moving from one row per day to one row per day per role, requires a full refresh. The existing rows do not match the new `unique_key`, and merge will not fix that on its own.

## Practice lab

These tasks follow the Incremental Models chapter. The Auditor's `fct_daily_scrapes` model is the target. Commands assume `--env-file .env` from the project folder.

:::practice 3.12.1 | Make fct_daily_scrapes Incremental | stretch
Create `models/marts/fct_daily_scrapes.sql` as an incremental table with one row per scrape date, merged on `scrape_date`. Include postings, unique jobs, companies, and remote share. Add a three-day lookback window. Run it twice and confirm no duplicate dates exist.

### Solution
```sql
{{ config(
    materialized='incremental',
    unique_key='scrape_date',
    incremental_strategy='merge',
    on_schema_change='append_new_columns'
) }}

select
    cast(scraped_at as date) as scrape_date,
    count(*) as postings,
    count(distinct job_id) as unique_jobs,
    count(distinct company_name) as companies,
    round(
        100.0 * sum(case when is_remote then 1 else 0 end) / count(*),
        1
    ) as remote_share
from {{ ref('stg_postings') }}
where scraped_at is not null

{% if is_incremental() %}
  and cast(scraped_at as date) >= (
      select date_sub(
          coalesce(max(scrape_date), cast('1900-01-01' as date)),
          3
      )
      from {{ this }}
  )
{% endif %}

group by cast(scraped_at as date)
```

```bash
uv run --env-file .env dbt run --select fct_daily_scrapes
uv run --env-file .env dbt run --select fct_daily_scrapes
```

Then run the duplicate check from the chapter. If the table had previously been built as a regular table, dbt may need a full refresh the first time it switches to incremental:

```bash
uv run --env-file .env dbt run --full-refresh --select fct_daily_scrapes
```
:::

:::practice 3.12.2 | Reload April to June | core
Add optional `reload_start` and `reload_end` variables so you can reprocess a specific date range without rebuilding the whole table. Use them to reload April 1 through June 30, 2024, and confirm those dates exist with no duplicates.

### Solution
Add the variables near the top of the model:

```sql
{% set reload_start = var('reload_start', none) %}
{% set reload_end = var('reload_end', none) %}
```

Replace the incremental filter with:

```sql
{% if is_incremental() %}
  and (
    {% if reload_start is not none and reload_end is not none %}
      cast(scraped_at as date) >= cast('{{ reload_start }}' as date)
      and cast(scraped_at as date) < cast('{{ reload_end }}' as date)
    {% else %}
      cast(scraped_at as date) >= (
          select date_sub(
              coalesce(max(scrape_date), cast('1900-01-01' as date)),
              3
          )
          from {{ this }}
      )
    {% endif %}
  )
{% endif %}
```

Then run with the range boundaries. The end date is exclusive, so July 1 covers all of June:

```bash
uv run --env-file .env dbt run --select fct_daily_scrapes --vars '{reload_start: "2024-04-01", reload_end: "2024-07-01"}'
```

Check:

```sql
select
    min(scrape_date) as first_day,
    max(scrape_date) as last_day,
    count(*) as days
from auditor_dev.marts.fct_daily_scrapes
where scrape_date between '2024-04-01' and '2024-06-30';
```

Because strategy is `merge`, existing April–June rows are replaced and missing dates are inserted. No full refresh is needed.
:::

:::practice 3.12.3 | Full-Refresh a Missing Day | core
Suppose a day in May is missing even though later days exist. A normal incremental run does not restore it. Explain why, then use a full refresh to rebuild the table and verify that the missing day is back.

### Solution
A normal run only reads rows at or after the lookback cutoff, which is based on `max(scrape_date)` in the existing table. A gap older than that window is never scanned. The incremental model does not know there is a hole; it only knows where it last stopped.

Rebuild everything:

```bash
uv run --env-file .env dbt run --full-refresh --select fct_daily_scrapes
```

Then check the specific day and the overall range:

```sql
select scrape_date, postings, unique_jobs
from auditor_dev.marts.fct_daily_scrapes
where scrape_date = '2024-05-15';
```

`--full-refresh` ignores `is_incremental()`, scans all of `stg_postings`, and recreates the table. On a small Auditor dataset it is fast and safe. On a huge production table, a targeted reload with variables is usually cheaper. Schedule a consistency check, such as a singular test for expected recent dates, so a gap is caught before a full refresh is needed.
:::

:::practice 3.12.4 | Build & Commit the Auditor | warmup
Run the full build for the Auditor, generate docs, check what Git will commit, and commit the finished Project 2 work.

### Solution
```bash
uv run --env-file .env dbt build
uv run --env-file .env dbt docs generate
git status
git add .
git commit -m "Build Auditor with layered marts, tests, snapshots, and incremental daily scrapes"
```

Before committing, confirm that `.env`, `target/`, `logs/`, `dbt_packages/`, and `.venv/` are ignored. If your snapshots or incremental model fail in the full build, fix the upstream model or test first. `dbt build` is the final gate: it runs seeds, snapshots, models, and tests in DAG order.

If you have a remote configured:

```bash
git push
```

The final chapter takes this repo into Databricks Jobs and packages the project for others to read.
:::

The Auditor now handles history and scale: snapshots track how terms change, and an incremental fact keeps daily scrape counts cheap to refresh. All that remains is orchestration and the final showcase.
