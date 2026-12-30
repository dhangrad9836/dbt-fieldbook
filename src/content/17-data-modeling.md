A warehouse is easier to trust when every model lives in a layer with a clear job. The Auditor uses three layers: staging, intermediate, and marts.

This chapter creates the folder structure, declares the raw Databricks tables as sources, writes the staging models for jobs and skills, and documents the caveats you already know will matter later.

## The three layers

| Layer | Prefix | Job | Allowed operations |
| --- | --- | --- | --- |
| **Staging** | `stg_` | Clean one source table | Rename, cast, trim, filter, basic dedupe. No joins, no business metrics. |
| **Intermediate** | `int_` | Combine and apply reusable logic | Joins, unions, ranking, classification, reusable transformations. |
| **Marts** | `fct_`, `dim_`, `bridge_` | Serve consumers | Facts, dimensions, bridge tables, and final metrics with a clear grain. |

Staging is where you make raw data readable. Intermediate is where you make decisions. Marts are what analysts, dashboards, and tests consume.

## Declare the raw sources

Create `models/staging/_sources.yml`:

```yaml
version: 2

sources:
  - name: raw
    description: "Raw Auditor inputs landed in the Databricks volume and loaded as tables."
    schema: raw
    tables:
      - name: job_postings
        description: >
          One row per scraped job posting observation. A posting can appear on
          multiple scrape days. Raw salary fields arrive as text and may be
          missing or unparsable.
        columns:
          - name: job_id
            description: "Posting identifier from the source site."
          - name: job_title
            description: "Title as shown in the posting."
          - name: company_name
            description: "Employer or board name."
          - name: job_location
            description: "Location text; often blank for remote roles."
          - name: job_work_from_home
            description: "Remote flag from the source."
          - name: job_posted_date
            description: "Date the posting appeared."
          - name: scraped_at
            description: "Timestamp of the scrape that captured this row."
          - name: salary_year_avg
            description: "Yearly salary estimate as text; may be empty or malformed."
          - name: pay_period
            description: "Pay unit reported by the source, such as year or hour."

      - name: job_skills
        description: "One row per skill mentioned in a posting; may contain duplicates and casing differences."
        columns:
          - name: job_id
            description: "Posting that mentions the skill."
          - name: skill
            description: "Skill label as scraped."
```

The source name and schema resolve to `<target catalog>.raw.job_postings`. In dev that is `auditor_dev.raw.job_postings`; in prod it is `auditor_prod.raw.job_postings`. No catalog name appears in the YAML.

## Clean the jobs source

Create `models/staging/stg_postings.sql`. It casts columns, drops unusable rows, and removes duplicate observations of the same job on the same scrape day:

```sql
with source as (
    select * from {{ source('raw', 'job_postings') }}
),

cleaned as (
    select
        cast(job_id as string) as job_id,
        trim(job_title) as job_title,
        trim(company_name) as company_name,
        trim(job_location) as job_location,
        cast(job_work_from_home as boolean) as is_remote,
        cast(job_posted_date as date) as job_posted_date,
        cast(scraped_at as timestamp) as scraped_at,
        try_cast(salary_year_avg as double) as salary_year_avg,
        lower(trim(pay_period)) as pay_period
    from source
    where job_id is not null
      and trim(coalesce(job_title, '')) <> ''
),

deduped as (
    select
        *,
        row_number() over (
            partition by job_id, cast(scraped_at as date)
            order by scraped_at desc
        ) as rn
    from cleaned
)

select
    job_id,
    job_title,
    company_name,
    job_location,
    is_remote,
    job_posted_date,
    scraped_at,
    salary_year_avg,
    pay_period
from deduped
where rn = 1
```

The grain is **one row per job per scrape day**. `try_cast` returns `NULL` instead of failing when salary text is malformed, which is helpful but also hides bad input; you will test for that later.

## Clean the skills source

Create `models/staging/stg_job_skills.sql`:

```sql
select distinct
    cast(job_id as string) as job_id,
    lower(trim(skill)) as skill
from {{ source('raw', 'job_skills') }}
where job_id is not null
  and skill is not null
  and trim(skill) <> ''
```

The grain is **one row per job and skill**. `select distinct` removes exact duplicates after lowercasing and trimming. One posting still has many skills, and one skill belongs to many postings. That many-to-many relationship is why the star schema later needs a bridge table.

## Fill the three layers

A thin version of each layer gets you a working build quickly. Create `models/intermediate/int_jobs.sql` with the latest row for each job and a `role` bucket:

```sql
with ranked as (
    select
        *,
        row_number() over (
            partition by job_id
            order by scraped_at desc
        ) as rn
    from {{ ref('stg_postings') }}
)

select
    job_id,
    job_title,
    company_name,
    job_location,
    is_remote,
    job_posted_date,
    scraped_at,
    salary_year_avg,
    pay_period,
    case
        when job_title ilike '%data engineer%' then 'data_engineer'
        when job_title ilike '%data analyst%' then 'data_analyst'
        when job_title ilike '%data scientist%' then 'data_scientist'
        else 'other'
    end as role
from ranked
where rn = 1
```

The mart `models/marts/dim_jobs.sql` can start as a pass-through:

```sql
select * from {{ ref('int_jobs') }}
```

And `models/marts/fct_postings.sql` keeps the posting observations at the scrape grain:

```sql
select
    job_id,
    company_name,
    is_remote,
    job_posted_date,
    scraped_at,
    salary_year_avg,
    pay_period
from {{ ref('stg_postings') }}
```

The star schema chapter will deepen these marts. Right now, the goal is to prove the dependency chain from source to staging to intermediate to mart.

## Document what will bite you

Descriptions are not marketing copy. Use them to record grain and known limits. Add to `models/staging/_models.yml`:

```yaml
version: 2

models:
  - name: stg_postings
    description: >
      Cleaned postings at one row per job per scrape day. Deduplicates repeated
      observations of the same job on the same day, casts salary text with
      try_cast, and drops rows without a job_id or title. Caveats: a job still
      repeats across scrape days; malformed salary text becomes null silently;
      pay_period may be blank; job_location is missing for some remote roles.
    columns:
      - name: job_id
        description: "Posting identifier. Repeats across scrape days."
      - name: scraped_at
        description: "Timestamp of the scrape that produced this row."
      - name: salary_year_avg
        description: "Yearly salary in USD, cast from text; null when missing or malformed."

  - name: stg_job_skills
    description: >
      One row per job and skill, lowercased and trimmed. Many-to-many: a job has
      many skills and a skill appears on many jobs. Raw duplicate pairs and
      casing differences are removed with select distinct.
    columns:
      - name: job_id
        description: "Posting that mentions the skill."
      - name: skill
        description: "Normalized skill label."
```

Write caveats where people will read them. A future test failure should feel like a detail you already flagged, not a surprise.

## Project defaults for the three layers

In `dbt_project.yml`, set materializations by folder:

```yaml
models:
  auditor:
    staging:
      +materialized: view
    intermediate:
      +materialized: view
    marts:
      +materialized: table
```

Staging and intermediate stay cheap to rebuild as views. Marts become tables that consumers can query quickly.

## Practice lab

These tasks follow the Data Modeling chapter of the course. Run dbt from the folder that contains `dbt_project.yml`, with `--env-file .env`.

:::practice 3.03.1 | Scaffold the Auditor Repo | core
Create a new repository folder called `auditor`, initialize Git and uv, add the Databricks adapter, and initialize a dbt project also called `auditor`.

### Solution
```bash
mkdir auditor
cd auditor
git init
uv init
uv add dbt-databricks
uv run dbt init auditor
cd auditor
```

Run all dbt commands from the `auditor` folder that contains `dbt_project.yml`. Your repository layout is:

```text
auditor/                  # repo root: Git, pyproject.toml, uv.lock
└── auditor/              # dbt project: dbt_project.yml, models/, .env
```

If you already scaffolded the project in the setup chapter, keep it and confirm `git status`.
:::

:::practice 3.03.2 | Connect the Auditor to Databricks | core
Create `.env` in the dbt project folder with host, HTTP path, token, and both catalog names. Add matching `dev` and `prod` outputs in `profiles.yml`. Prove the connection with `dbt debug`.

### Solution
`.env`:

```dotenv
DBT_HOST=dbc-xxxxxxxx.cloud.databricks.com
DBT_HTTP_PATH=/sql/1.0/warehouses/xxxxxxxx
DBT_TOKEN=dapiXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
DBT_DEV_CATALOG=auditor_dev
DBT_PROD_CATALOG=auditor_prod
```

`~/.dbt/profiles.yml`:

```yaml
auditor:
  target: dev
  outputs:
    dev:
      type: databricks
      catalog: "{{ env_var('DBT_DEV_CATALOG') }}"
      schema: default
      host: "{{ env_var('DBT_HOST') }}"
      http_path: "{{ env_var('DBT_HTTP_PATH') }}"
      token: "{{ env_var('DBT_TOKEN') }}"
      threads: 4
    prod:
      type: databricks
      catalog: "{{ env_var('DBT_PROD_CATALOG') }}"
      schema: default
      host: "{{ env_var('DBT_HOST') }}"
      http_path: "{{ env_var('DBT_HTTP_PATH') }}"
      token: "{{ env_var('DBT_TOKEN') }}"
      threads: 4
```

```bash
uv run --env-file .env dbt debug
```

If the connection fails, check that the SQL warehouse is running, the HTTP path includes `/sql/1.0/warehouses/`, and the token has not expired.
:::

:::practice 3.03.3 | Declare the Raw Sources | warmup
Create `models/staging/_sources.yml` with a `raw` source pointing at the `raw` schema. Add `job_postings` and `job_skills`, including a short description and column notes for the salary and scrape fields.

### Solution
```yaml
version: 2

sources:
  - name: raw
    description: "Raw Auditor inputs loaded into Databricks."
    schema: raw
    tables:
      - name: job_postings
        description: "One row per scraped job posting; a job can repeat across scrape days."
        columns:
          - name: job_id
            description: "Posting identifier from the source."
          - name: scraped_at
            description: "When the scrape captured this row."
          - name: salary_year_avg
            description: "Yearly salary estimate as text; may be empty or malformed."
      - name: job_skills
        description: "One row per skill mentioned in a posting."
        columns:
          - name: job_id
            description: "Posting that mentions the skill."
          - name: skill
            description: "Skill label as scraped."

  # Add the two tables from the snippet above.
```

Confirm dbt can resolve the source:

```bash
uv run --env-file .env dbt parse
```
:::

:::practice 3.03.4 | Set Up the Three Layers | warmup
Create `models/staging`, `models/intermediate`, and `models/marts`. Add folder-level materializations so staging and intermediate are views and marts are tables. Use project name `auditor`.

### Solution
Create the folders and keep `_sources.yml` and staging models in `models/staging/`. In `dbt_project.yml`:

```yaml
models:
  auditor:
    staging:
      +materialized: view
    intermediate:
      +materialized: view
    marts:
      +materialized: table
```

Confirm the project parses:

```bash
uv run --env-file .env dbt parse
```

If your project name differs, use that name instead of `auditor`. The folder keys must match the subfolder names under `models/`.
:::

:::practice 3.03.5 | Clean stg_postings | core
Write `models/staging/stg_postings.sql` with explicit casts, `try_cast` for yearly salary, lowercased and trimmed pay period, rows without `job_id` or a non-blank title removed, and one row per `job_id` per scrape day. Build it.

### Solution
```sql
with source as (
    select * from {{ source('raw', 'job_postings') }}
),

cleaned as (
    select
        cast(job_id as string) as job_id,
        trim(job_title) as job_title,
        trim(company_name) as company_name,
        trim(job_location) as job_location,
        cast(job_work_from_home as boolean) as is_remote,
        cast(job_posted_date as date) as job_posted_date,
        cast(scraped_at as timestamp) as scraped_at,
        try_cast(salary_year_avg as double) as salary_year_avg,
        lower(trim(pay_period)) as pay_period
    from source
    where job_id is not null
      and trim(coalesce(job_title, '')) <> ''
),

deduped as (
    select
        *,
        row_number() over (
            partition by job_id, cast(scraped_at as date)
            order by scraped_at desc
        ) as rn
    from cleaned
)

select
    job_id,
    job_title,
    company_name,
    job_location,
    is_remote,
    job_posted_date,
    scraped_at,
    salary_year_avg,
    pay_period
from deduped
where rn = 1
```

```bash
uv run --env-file .env dbt run --select stg_postings
uv run --env-file .env dbt show --select stg_postings --limit 5
```

If a source column name differs in your workspace, adapt the alias list rather than selecting `*` in the final model. Explicit columns keep the contract stable.
:::

:::practice 3.03.6 | Fill the Three Layers | core
Create `stg_job_skills`, `int_jobs`, `dim_jobs`, and `fct_postings`. Run `dbt build` and confirm that the chain from raw to marts compiles and runs.

### Solution
`models/staging/stg_job_skills.sql`:

```sql
select distinct
    cast(job_id as string) as job_id,
    lower(trim(skill)) as skill
from {{ source('raw', 'job_skills') }}
where job_id is not null
  and skill is not null
  and trim(skill) <> ''
```

`models/intermediate/int_jobs.sql`:

```sql
with ranked as (
    select
        *,
        row_number() over (
            partition by job_id
            order by scraped_at desc
        ) as rn
    from {{ ref('stg_postings') }}
)

select
    job_id,
    job_title,
    company_name,
    job_location,
    is_remote,
    job_posted_date,
    scraped_at,
    salary_year_avg,
    pay_period,
    case
        when job_title ilike '%data engineer%' then 'data_engineer'
        when job_title ilike '%data analyst%' then 'data_analyst'
        when job_title ilike '%data scientist%' then 'data_scientist'
        else 'other'
    end as role
from ranked
where rn = 1
```

`models/marts/dim_jobs.sql`:

```sql
select * from {{ ref('int_jobs') }}
```

`models/marts/fct_postings.sql`:

```sql
select
    job_id,
    company_name,
    is_remote,
    job_posted_date,
    scraped_at,
    salary_year_avg,
    pay_period
from {{ ref('stg_postings') }}
```

```bash
uv run --env-file .env dbt build
```

The build should create two staging views, one intermediate view, and two mart tables in the dev catalog. The marts are intentionally thin for now; you will deepen them in the star schema chapter.
:::

:::practice 3.03.7 | Document the Data Caveats | core
Document at least four caveats in YAML for `stg_postings` and `stg_job_skills`: same-day duplicates, cross-day re-scrapes, malformed salary text, missing locations or pay periods, and the many-to-many skills relationship.

### Solution
Use folded descriptions so the YAML stays readable:

```yaml
version: 2

models:
  - name: stg_postings
    description: >
      Cleaned postings at one row per job per scrape day. Repeated observations
      of the same job on the same day are removed. Caveats: a job still repeats
      across scrape days; malformed salary text becomes null silently via
      try_cast; pay_period may be blank; job_location is often missing for
      remote roles; job_work_from_home may disagree with the title text.
    columns:
      - name: job_id
        description: "Posting identifier. Repeats across scrape days."
      - name: scraped_at
        description: "Timestamp of the scrape that produced this row."
      - name: salary_year_avg
        description: "Yearly salary in USD, cast from text; null when absent or malformed."

  - name: stg_job_skills
    description: >
      One row per job and skill, lowercased and trimmed. Many-to-many: one job
      has many skills and one skill belongs to many jobs. Exact duplicate pairs
      are removed, but near-duplicate labels are cleaned later.
    columns:
      - name: job_id
        description: "Posting that mentions the skill."
      - name: skill
        description: "Normalized skill label."

  - name: fct_postings
    description: >
      Posting observations at one row per job per scrape day. This is the base
      fact for daily scrape counts and will become incremental later.
```

Run `uv run --env-file .env dbt parse` after editing YAML. Good caveat notes are short, specific, and testable. Each one suggests a test you will write in a later chapter.
:::

The three layers now exist and build from the raw sources. Next, you sharpen your Jinja: analyses, filters, conditionals, and loops that make profiling and cleanup faster.
