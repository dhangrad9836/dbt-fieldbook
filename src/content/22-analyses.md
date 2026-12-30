Before a query becomes a model, it is a question. Analyses are where you ask those questions without committing to a table, a schema, or a test suite.

This chapter uses analyses to answer four Auditor questions: how often jobs are re-scraped, which months have missing job IDs, whether the remote ranking holds, and how much of the data comes from job boards.

## Analyses versus models

A model is a contract: it has a name, a grain, materialization, owners, and tests. An analysis is a scratch query with dbt's superpower: `ref()` and `source()` resolve correctly, and Jinja works.

Use an analysis when:

- You are still deciding what the right rule is.
- You want a number for a README or a conversation.
- You are profiling a data quality issue before writing a test.
- The query is a one-off and should not cost compute on every build.

Promote an analysis to a model when someone else depends on it, when it needs scheduling, or when its logic deserves tests. Delete or keep it as documentation; either is fine.

## In-demand skills

The star schema makes skill demand easy to query. Join the fact to the bridge, then to `dim_jobs` for the role:

```sql
select
    b.skill,
    count(distinct f.job_id) as postings
from {{ ref('fct_postings') }} f
inner join {{ ref('bridge_job_skills') }} b
    on f.job_id = b.job_id
inner join {{ ref('dim_jobs') }} j
    on f.job_id = j.job_id
where j.role = 'data_engineer'
group by b.skill
order by postings desc
limit 15
```

This is the query you ran at the end of the star schema chapter. As an analysis, it can be adjusted freely: change the role, add a remote filter, or compare quarters. `count(distinct f.job_id)` counts jobs, not scrapes.

## Bonus: highest-paying skills

Pay comparisons need a minimum sample size. A skill with one high-paying posting should not top the chart.

```sql
select
    b.skill,
    count(distinct f.job_id) as jobs_with_salary,
    round(median(f.salary_year_avg), 0) as median_salary
from {{ ref('fct_postings') }} f
inner join {{ ref('bridge_job_skills') }} b
    on f.job_id = b.job_id
where f.salary_year_avg is not null
group by b.skill
having count(distinct f.job_id) >= 20
order by median_salary desc
limit 15
```

Three choices matter here:

- **Median, not mean.** A few executive-level outliers would drag an average upward.
- **Distinct jobs, not rows.** Re-scrapes would give popular jobs extra weight.
- **A minimum count.** `having count(distinct f.job_id) >= 20` keeps tiny groups out of the ranking. Adjust the threshold to fit your data size.

## Four Auditor questions

### 1. How often are jobs re-scraped?

Group postings by job and count the number of scrape days. Then group again by that count to see the distribution: how many jobs were seen once, twice, ten times.

### 2. Which months are missing job IDs?

Filter `stg_postings` drops rows without a `job_id`, so by the time data reaches the star it cannot show you missing IDs. Profile the **raw** source instead. Group by scrape month and count rows, non-null IDs, and blanks. A month with many rows and many missing IDs points to a broken scraper, not a modeling bug.

### 3. Does the remote ranking hold?

A remote-share ranking can flip wildly when one role has twelve postings. Add a minimum sample size and compare using the deduplicated `dim_jobs` rather than all scraped rows. If the order changes, report the ranking with its threshold next to it.

### 4. How much comes from job boards?

A job board reposts the same ad many times. To measure its footprint, you need a lookup that maps the raw `job_via` value to a clean board name and a board type. That lookup is a seed.

If `job_via` exists in your raw postings, expose it in `stg_postings` and `fct_postings` before you run the job-board analyses. The seed gives you one place to decide which boards count as job boards and which should be excluded from other analyses.

> An analysis that changes a business rule should become a model. An analysis that only measures is allowed to stay a query. The point is to know which one you are writing.

## Practice lab

These tasks follow the Analyses chapter. Compile each one with `uv run --env-file .env dbt compile` and run the compiled SQL in Databricks. For the job-board tasks, add `job_via` to `stg_postings` if your raw table has it.

:::practice 3.08.1 | Profile the Re-Scrapes | warmup
Create `analyses/re_scrapes.sql` that counts scrape days per job and then shows how many jobs were seen on 1, 2, 3, and so on scrape days.

### Solution
```sql
with per_job as (
    select
        job_id,
        count(distinct cast(scraped_at as date)) as scrape_days
    from {{ ref('stg_postings') }}
    group by job_id
)

select
    scrape_days,
    count(*) as jobs
from per_job
group by scrape_days
order by scrape_days
```

```bash
uv run --env-file .env dbt compile
```

Run the compiled analysis. If most jobs have many scrape days, the dataset is a longitudinal scrape panel, not a single snapshot. That affects every count you report.
:::

:::practice 3.08.2 | Find the Missing-ID Months | core
Using the raw postings source, count rows per scrape month, rows with a non-null job ID, and rows with a missing or blank job ID. Sort by month.

### Solution
```sql
select
    date_trunc('month', cast(scraped_at as timestamp)) as scrape_month,
    count(*) as rows_total,
    count(job_id) as rows_with_job_id,
    sum(
        case
            when job_id is null or trim(cast(job_id as string)) = '' then 1
            else 0
        end
    ) as rows_missing_job_id
from {{ source('raw', 'job_postings') }}
group by 1
order by 1
```

```bash
uv run --env-file .env dbt compile
```

Use the raw source, not `stg_postings`; staging already removed rows without an ID. A month where `rows_missing_job_id` spikes is a scraper incident worth documenting, even if the staging filter keeps the marts clean.
:::

:::practice 3.08.3 | Recheck the Remote Ranking | core
Create `analyses/remote_ranking.sql` that computes remote share by role from `dim_jobs`, keeping only roles with at least 25 jobs, sorted by remote share. Compare the result with an unthresholded query.

### Solution
```sql
select
    role,
    count(*) as jobs,
    round(
        100.0 * sum(case when is_remote then 1 else 0 end) / count(*),
        1
    ) as remote_share_pct
from {{ ref('dim_jobs') }}
where role in ('data_engineer', 'data_analyst', 'data_scientist')
group by role
having count(*) >= 25
order by remote_share_pct desc
```

Remove the `having` line to see the unthresholded ranking. If a role moves several places, it is sensitive to small samples; report the threshold alongside the number. Filtering to the three main roles keeps `other` from topping a chart that is supposed to compare data roles.
:::

:::practice 3.08.4 | Seed the Job Boards | core
Create `seeds/job_boards.csv` with columns `job_via`, `board_name`, `board_type`, and `include_in_analysis`. Add one row for each raw `job_via` value in your data. Load it with dbt seed.

### Solution
`seeds/job_boards.csv`:

```csv
job_via,board_name,board_type,include_in_analysis
via LinkedIn,LinkedIn,job_board,true
via Indeed,Indeed,job_board,true
via Glassdoor,Glassdoor,job_board,true
via ZipRecruiter,ZipRecruiter,aggregator,false
via Company Site,Company Site,company_site,true
```

Match the `job_via` strings to the values in your raw data. First see what exists:

```sql
select job_via, count(*) as rows
from {{ source('raw', 'job_postings') }}
group by job_via
order by rows desc;
```

In `dbt_project.yml`:

```yaml
seeds:
  auditor:
    +schema: seeds
```

Then load and check:

```bash
uv run --env-file .env dbt seed --select job_boards
uv run --env-file .env dbt show --select job_boards
```

`include_in_analysis: false` excludes aggregator boards from share calculations. The seed is a reviewable policy: change it in Git, not inside three SQL queries.
:::

:::practice 3.08.5 | Measure Job-Board Share | stretch
Create `analyses/job_board_share.sql` that joins `stg_postings` to the `job_boards` seed on `job_via`, excludes rows flagged `include_in_analysis = false`, and reports unique postings and share percentage by board. Then compute the total share of postings that came from boards with `board_type = 'job_board'`.

### Solution
Add `job_via` to `stg_postings` if it is missing:

```sql
-- inside the cleaned CTE
trim(job_via) as job_via,
```

and include it in the final select list. Then create the analysis:

```sql
with included as (
    select
        p.job_id,
        b.board_name,
        b.board_type
    from {{ ref('stg_postings') }} p
    inner join {{ ref('job_boards') }} b
        on trim(p.job_via) = b.job_via
    where b.include_in_analysis
)

select
    board_name,
    board_type,
    count(distinct job_id) as jobs,
    round(
        100.0 * count(distinct job_id)
        / nullif((select count(distinct job_id) from included), 0),
        1
    ) as share_pct
from included
group by board_name, board_type
order by jobs desc;
```

For the overall job-board share, run a second query against the same CTE:

```sql
select
    count(distinct case when board_type = 'job_board' then job_id end) as job_board_jobs,
    count(distinct job_id) as included_jobs,
    round(
        100.0 * count(distinct case when board_type = 'job_board' then job_id end)
        / nullif(count(distinct job_id), 0),
        1
    ) as job_board_share_pct
from included;
```

If the join drops many postings, check for raw `job_via` values missing from the seed. An inner join silently discards them; a left join plus a null check in an analysis would reveal the gaps.
:::

The Auditor can now answer questions about its own data. Next, you turn the strongest assumptions from those analyses into tests that stop the build when they break.
