A star schema organizes marts around a central fact table surrounded by dimensions. It is simple for analysts to query and honest about grain. The Auditor needs one more thing: a bridge table for the many-to-many relationship between jobs and skills.

## What we are building

```text
                dim_jobs
                   │
dim_companies ── fct_postings ── dim_dates
                   │
          bridge_job_skills ── dim_skills
```

- **Fact table:** `fct_postings` at one row per job per scrape day. It holds keys, dates, flags, and measures such as salary.
- **Dimensions:** `dim_jobs`, `dim_companies`, `dim_skills`. Each has one row per entity and descriptive attributes.
- **Bridge table:** `bridge_job_skills` at one row per job-skill pair. It resolves the many-to-many relationship between jobs and skills.
- **Seeds:** small CSV lookup tables that dbt loads into the warehouse.

The star is a shape, not a rule. Sometimes you need a snowflake (a dimension that joins to another dimension) or a bridge. Choose the simplest shape that preserves the grain.

## The intermediate model

Join the posting observations to the job attributes before writing the marts. Create `models/intermediate/int_postings_enriched.sql`:

```sql
select
    p.job_id,
    p.scraped_at,
    cast(p.scraped_at as date) as scrape_date,
    p.company_name,
    p.job_title,
    p.job_location,
    p.is_remote,
    p.job_posted_date,
    j.role,
    p.salary_year_avg,
    p.pay_period
from {{ ref('stg_postings') }} p
left join {{ ref('int_jobs') }} j
    on p.job_id = j.job_id
```

The grain stays one row per job per scrape day. A left join keeps observations whose job is missing from `int_jobs`; if that should not happen, add a relationship test later. Use `left join` deliberately and test the key.

## The fact table

Update `models/marts/fct_postings.sql` so it reads from the enriched model:

```sql
select
    job_id,
    scraped_at,
    scrape_date,
    company_name,
    job_title,
    role,
    is_remote,
    job_posted_date,
    salary_year_avg,
    pay_period
from {{ ref('int_postings_enriched') }}
```

The fact is now built from the intermediate layer. It carries the attributes analysts group by and the measures they aggregate. A pure star schema would replace text attributes with dimension keys; at this scale, keeping a few descriptive columns avoids unnecessary joins.

## Dimension tables

`dim_jobs` is already a pass-through over `int_jobs`. It has one row per job with the latest observed attributes.

Create `models/marts/dim_companies.sql` with one row per company:

```sql
select distinct
    company_name
from {{ ref('int_jobs') }}
where company_name is not null
```

Create `models/marts/dim_skills.sql` with one row per cleaned skill and a stable surrogate key:

```sql
select
    {{ dbt_utils.generate_surrogate_key(['skill']) }} as skill_key,
    skill
from (
    select distinct skill
    from {{ ref('stg_job_skills') }}
    where skill is not null
) skills
```

`generate_surrogate_key` hashes the inputs into a deterministic key. The same skill always gets the same key, even if row order changes. This is convenient for joins, though the natural key `skill` is also valid here.

## The bridge table

Skills are not a column on a job. A job has many skills, and a skill belongs to many jobs. Put the relationship in a bridge table at one row per job-skill pair:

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

The inner join keeps only skills attached to a known job. `select distinct` guarantees uniqueness if the staging model ever changes. `dbt build` should create the bridge as a table because it lives in `models/marts/`.

## Seeds for small lookup tables

A seed is a CSV in `seeds/` that dbt loads with `dbt seed`. Seeds are a good fit for a short, slowly changing lookup list that business users can review in Git, such as a mapping from raw job-board labels to clean board names and an include/exclude flag.

You will create `seeds/job_boards.csv` in the analyses chapter. To keep seeds in their own schema, add this to `dbt_project.yml`:

```yaml
seeds:
  auditor:
    +schema: seeds
```

Then `dbt seed` loads the CSV into `<catalog>.seeds.job_boards`, and models reference it with `{{ ref('job_boards') }}`.

Seeds are not a data ingestion tool. Loading a multi-gigabyte export with a seed is slow, puts data in Git, and reruns on every build. Use them for small references and teaching datasets.

## Query across the star

With the fact, dimensions, and bridge in place, an analyst can answer a question in one query. Count postings that mention Python, by role:

```sql
select
    j.role,
    count(distinct f.job_id) as postings_with_python
from {{ ref('fct_postings') }} f
inner join {{ ref('bridge_job_skills') }} b
    on f.job_id = b.job_id
inner join {{ ref('dim_jobs') }} j
    on f.job_id = j.job_id
where b.skill = 'python'
group by j.role
order by postings_with_python desc
```

`count(distinct f.job_id)` avoids counting the same job once per scrape day. Choose the measure to match the question: "how many observations" uses `count(*)`; "how many unique jobs" uses `count(distinct job_id)`.

## Try it: use the star

:::practice 3.07.1 | Query the star schema | core
Build all marts. Then create an analysis that lists the top five skills for `data_engineer` roles, counting distinct job IDs. Use `fct_postings`, `bridge_job_skills`, and `dim_jobs`.

### Solution
Build first:

```bash
uv run --env-file .env dbt build
```

Then create `analyses/top_engineer_skills.sql`:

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
limit 5
```

```bash
uv run --env-file .env dbt compile
```

Run the compiled SQL in Databricks. If the result is empty, check that `dim_jobs.role` contains `data_engineer` values and that `bridge_job_skills` contains skills for those job IDs. The join keys are the first thing to inspect when a star query returns nothing.
:::

The star schema gives the Auditor a stable shape. Next, you use analyses to interrogate the data before building more models: re-scrapes, missing IDs, remote ranking, and job-board share.
