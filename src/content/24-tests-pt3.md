Generic tests check columns. Two other test styles check whole queries and logic: singular tests and unit tests.

Use a **singular test** when the rule needs a join, an aggregation, or a comparison across rows. Use a **unit test** when you want to prove a model's SQL transforms specific input rows into specific output rows, without depending on the warehouse's current data.

## Singular tests

A singular test is a SQL file in `tests/`. It returns rows that fail the rule. Zero rows means pass.

Create `tests/unique_skill_pairs.sql`:

```sql
select
    job_id,
    skill,
    count(*) as row_count
from {{ ref('bridge_job_skills') }}
group by job_id, skill
having count(*) > 1
```

Run just that test:

```bash
uv run --env-file .env dbt test --select unique_skill_pairs
```

If duplicates exist, the test prints them. You can put a `config` block at the top of a singular test:

```sql
{{ config(severity='warn') }}
```

Use `warn` for monitoring rules, such as "no scrape day should have fewer than 100 postings." A thin day may be real and still worth knowing about. Keep `error` for correctness rules such as duplicate bridge rows.

A singular test is selected by its file name, not by the model it queries. After you fix the model, run the test again by name.

## Unit tests

Unit tests, available in recent dbt Core versions and dbt Fusion, define fixed input rows in YAML and assert the exact output of a model. They do not care what is in your raw tables, so they are fast to reason about and stable when the data changes.

Unit tests live in YAML under the `unit_tests:` key. Create `models/staging/_unit_tests.yml`:

```yaml
version: 2

unit_tests:
  - name: stg_postings_filters_blanks_and_duplicate_same_day_rows
    description: >
      Blank titles are removed, text is trimmed and lowercased, and when the
      same job appears twice on one scrape day only the later scrape survives.
    model: stg_postings
    given:
      - input: source('raw', 'job_postings')
        rows:
          - job_id: '1'
            job_title: '  Data Engineer  '
            company_name: 'Acme'
            job_location: 'Remote'
            job_work_from_home: true
            job_posted_date: '2024-07-01'
            scraped_at: '2024-07-02 08:00:00'
            salary_year_avg: '120000'
            pay_period: ' Year '
          - job_id: '2'
            job_title: '   '
            company_name: 'Blank Co'
            job_location: 'Nowhere'
            job_work_from_home: false
            job_posted_date: '2024-07-01'
            scraped_at: '2024-07-02 08:00:00'
            salary_year_avg: '90000'
            pay_period: 'year'
          - job_id: '1'
            job_title: 'Old Data Engineer'
            company_name: 'Acme'
            job_location: 'Remote'
            job_work_from_home: true
            job_posted_date: '2024-07-01'
            scraped_at: '2024-07-02 07:00:00'
            salary_year_avg: '115000'
            pay_period: 'year'
    expect:
      rows:
        - job_id: '1'
          job_title: 'Data Engineer'
          company_name: 'Acme'
          job_location: 'Remote'
          is_remote: true
          job_posted_date: '2024-07-01'
          scraped_at: '2024-07-02 08:00:00'
          salary_year_avg: 120000
          pay_period: 'year'
```

The test reads as a small truth table:

- Three input rows go in.
- One is removed because its title is blank.
- One is removed because the same job was scraped earlier that day.
- The survivor has trimmed text, a normalized pay period, and the cast salary.

Run it:

```bash
uv run --env-file .env dbt test --select stg_postings
```

dbt runs the model's unit tests along with any data tests attached to it. Unit tests execute on the warehouse, but they do not read your raw tables. If a test fails, dbt shows the expected rows next to the actual rows.

> Unit test fixture data must match the columns your model reads. If your `stg_postings` selects a column that is missing from the fixture, dbt treats it as null, and the expected output may differ for a reason unrelated to your logic. Keep unit tests small and keep fixture rows close to the model's real inputs.

## Which test should I write?

| You want to prove | Use |
| --- | --- |
| A key is unique or a column has no nulls | Generic test in YAML |
| A child key matches a parent | `relationships` generic test |
| A multi-row rule holds across the whole table | Singular test in `tests/` |
| A model transforms sample inputs into exact outputs | Unit test in YAML |
| A base model or staging filter handles edge cases | Unit test |
| A custom string or numeric rule applies to many columns | Custom generic test |

Good pipelines mix all of them. Tests are not a tax. They are the executable part of your documentation.

## Practice lab

These tasks follow the Tests Pt.3 chapter. Build the models first so singular tests have relations to query.

:::practice 3.10.1 | Test Unique Skill Pairs | core
Create a singular test `tests/unique_skill_pairs.sql` that fails if `bridge_job_skills` contains more than one row for the same `job_id` and `skill`. Run it.

### Solution
```sql
select
    job_id,
    skill,
    count(*) as row_count
from {{ ref('bridge_job_skills') }}
group by job_id, skill
having count(*) > 1
```

```bash
uv run --env-file .env dbt build --select bridge_job_skills
uv run --env-file .env dbt test --select unique_skill_pairs
```

The query returns one row for each duplicate pair, so zero rows means the test passes. If it fails, keep the output; you will use it in the next task.
:::

:::practice 3.10.2 | Fix Duplicate Skill Pairs | core
A teammate's version of `bridge_job_skills` joined `stg_job_skills` to `int_jobs` without deduplicating, and the test from the previous task returns duplicate pairs. Fix the bridge so each `(job_id, skill)` appears once, rebuild it, and rerun both the test and the build.

### Solution
The robust fix is to deduplicate at the grain of the bridge:

```sql
select distinct
    s.job_id,
    s.skill
from {{ ref('stg_job_skills') }} s
inner join (
    select distinct job_id
    from {{ ref('int_jobs') }}
) j
    on s.job_id = j.job_id
```

An equivalent fix when duplicates come from a ranked source is:

```sql
qualify row_number() over (
    partition by job_id, skill
    order by job_id
) = 1
```

Then rebuild and test:

```bash
uv run --env-file .env dbt build --select bridge_job_skills
uv run --env-file .env dbt test --select unique_skill_pairs
```

Keep the singular test after the fix. It is now the guard that prevents duplicates from returning. Test-driven cleaning means the test came first; the fix is only finished when the test passes.
:::

:::practice 3.10.3 | Test for Thin Scrape Days | warmup
Create a singular test `tests/thin_scrape_days.sql` that warns when a scrape day has fewer than a threshold number of postings. Choose a threshold that makes sense for your data and configure the test as a warning.

### Solution
```sql
{{ config(severity='warn') }}

select
    cast(scraped_at as date) as scrape_day,
    count(*) as postings
from {{ ref('stg_postings') }}
group by 1
having count(*) < 100
```

```bash
uv run --env-file .env dbt test --select thin_scrape_days
```

Adjust `100` to your data. A useful way to choose a threshold is to compare daily counts and pick a value well below a normal day. With `severity='warn'`, thin days appear as warnings and do not stop the build. If a partial day should block the pipeline, switch the severity to `error`.
:::

:::practice 3.10.4 | Unit Test the Staging Filters | stretch
Write a unit test for `stg_postings` with three input rows: a valid row with extra spaces and an uppercase pay period, a row with a blank title, and an earlier scrape of the same job on the same day. Expect exactly one output row. Run it.

### Solution
Create `models/staging/_unit_tests.yml`:

```yaml
version: 2

unit_tests:
  - name: stg_postings_filters_and_dedupes
    description: "Removes blank titles, trims text, and keeps the latest same-day scrape."
    model: stg_postings
    given:
      - input: source('raw', 'job_postings')
        rows:
          - job_id: '1'
            job_title: '  Data Engineer  '
            company_name: 'Acme'
            job_location: 'Remote'
            job_work_from_home: true
            job_posted_date: '2024-07-01'
            scraped_at: '2024-07-02 08:00:00'
            salary_year_avg: '120000'
            pay_period: ' Year '
          - job_id: '2'
            job_title: '   '
            company_name: 'Blank Co'
            job_location: 'Nowhere'
            job_work_from_home: false
            job_posted_date: '2024-07-01'
            scraped_at: '2024-07-02 08:00:00'
            salary_year_avg: '90000'
            pay_period: 'year'
          - job_id: '1'
            job_title: 'Old Data Engineer'
            company_name: 'Acme'
            job_location: 'Remote'
            job_work_from_home: true
            job_posted_date: '2024-07-01'
            scraped_at: '2024-07-02 07:00:00'
            salary_year_avg: '115000'
            pay_period: 'year'
    expect:
      rows:
        - job_id: '1'
          job_title: 'Data Engineer'
          company_name: 'Acme'
          job_location: 'Remote'
          is_remote: true
          job_posted_date: '2024-07-01'
          scraped_at: '2024-07-02 08:00:00'
          salary_year_avg: 120000
          pay_period: 'year'
```

```bash
uv run --env-file .env dbt test --select stg_postings
```

If the test fails, compare the expected and actual rows in dbt's output. The earlier scrape has the lower salary and older title, so keeping the later `scraped_at` should keep the `Data Engineer` row. Adjust column names in the fixture if your `stg_postings` selects different columns.
:::

Tests now cover grain, domains, relationships, multi-row rules, and staging logic. Next, you handle data that changes over time with snapshots.
