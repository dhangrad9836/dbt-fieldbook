Hardcoded table names work until they do not. Jinja looks strange until it clicks. This chapter fixes both problems and gives you a way to run only the models you care about.

## Stop hardcoding table names

When `top_companies` says `from raw_job_postings`, it knows nothing about the seed that creates that table. dbt cannot tell whether the seed must run first. If the schema changes between development and production, the query breaks.

`ref()` is how a model names another model:

```sql
select company_name from {{ ref('postings') }}
```

The double curly braces are Jinja. At compile time dbt replaces `{{ ref('postings') }}` with the fully qualified relation name for the current target. It also records an edge in the DAG: `postings` must exist before `top_companies` can run.

Create `models/postings.sql` to give the project a clean base of job postings:

```sql
select
    job_id,
    company_name,
    job_title,
    job_work_from_home,
    job_posted_date,
    salary_year_avg,
    case
        when job_title ilike '%data engineer%' then 'data_engineer'
        when job_title ilike '%data analyst%' then 'data_analyst'
        when job_title ilike '%data scientist%' then 'data_scientist'
    end as role
from {{ ref('raw_job_postings') }}
```

The raw seed is a relation too, so `ref('raw_job_postings')` is valid. Next chapter, you will replace this one reference with `source()` once the raw tables are declared as sources.

Now point the other models at `postings`:

```sql
-- models/top_companies.sql
with postings as (
    select company_name
    from {{ ref('postings') }}
    where company_name is not null
),
-- ... the rest stays the same
```

```sql
-- models/salary_posts.sql
select
    job_id,
    company_name,
    job_title,
    job_posted_date,
    salary_year_avg,
    role
from {{ ref('postings') }}
where salary_year_avg is not null
  and salary_year_avg > 0
```

You now have a small DAG: `raw_job_postings` → `postings` → `top_companies` and `salary_posts`.

## Jinja in three tags

dbt models are rendered with Jinja before they are sent to the warehouse. You need three tag types:

| Syntax | Purpose | Example |
| --- | --- | --- |
| `{{ ... }}` | Print a value into the SQL | `{{ ref('postings') }}` |
| `{% ... %}` | Run logic: set, if, for | `{% set cutoff = 2024 %}` |
| `{# ... #}` | Comment that disappears from compiled SQL | `{# TODO: add pay units #}` |

A variable keeps a value in one place:

```sql
{% set min_year = 2023 %}

select *
from {{ ref('postings') }}
where year(job_posted_date) >= {{ min_year }}
```

A loop writes repetitive SQL. Inside a loop, `loop.last` tells you whether the current item is the final one, which is how you avoid a trailing comma:

```sql
{% set roles = ['data_engineer', 'data_analyst', 'data_scientist'] %}

select
    {% for role in roles %}
    sum(case when role = '{{ role }}' then 1 else 0 end)
        as {{ role }}_postings{% if not loop.last %},{% endif %}
    {% endfor %}
from {{ ref('postings') }}
```

Without the `{% if not loop.last %}` check, the generated SQL would end with a comma before `from`, and the warehouse would reject it.

Filters change a value with a pipe:

```sql
{{ 'Data Engineer' | lower | replace(' ', '_') }}   {# data_engineer #}
{{ 0.33333 | round(2) }}                              {# 0.33 #}
{{ missing_value | default('unknown') }}
```

Jinja is a templating language, not a place for heavy data processing. If a value can come from a SQL column or a dbt variable, use that instead of hardcoding a long list inside the model.

## Run only what you need

Selectors save time and make debugging calmer.

| Command | Runs |
| --- | --- |
| `dbt run --select postings` | Just `postings` |
| `dbt run --select postings+` | `postings` and every model downstream of it |
| `dbt run --select +postings` | `postings` and every model upstream of it |
| `dbt run --select +role_scorecard` | `role_scorecard` and all of its ancestors |
| `dbt run --select staging --exclude stg_old` | Everything in `staging` except `stg_old` |
| `dbt ls --select postings+` | Lists the selected resources without running them |

The `+` goes on the side where the selection should expand: `postings+` looks down the DAG, `+postings` looks up. The trailing space before `+` matters in dbt selection syntax.

## Build remote share by role

Create `models/remote_by_role.sql` to see how remote work differs across the three roles in `postings`:

```sql
select
    role,
    count(*) as postings,
    round(
        100.0 * sum(case when job_work_from_home then 1 else 0 end) / count(*),
        1
    ) as remote_share
from {{ ref('postings') }}
where role is not null
group by role
order by postings desc
```

Then run `postings` and everything downstream:

```bash
uv run dbt run --select postings+
uv run dbt show --select remote_by_role
```

You changed one upstream model and rebuilt only the affected branch. That is the workflow dbt is designed for.

## Practice lab

These tasks follow the Dependencies & Jinja chapter of the course. Adjust the raw seed name if your course repo uses a different one.

:::practice 1.04.1 | Create the postings Model | warmup
Create `models/postings.sql` from `raw_job_postings`. Keep the columns you need for analysis and add a `role` column that maps job titles to `data_engineer`, `data_analyst`, or `data_scientist`. Use `ref()` instead of a hardcoded raw table name.

### Solution
```sql
select
    job_id,
    company_name,
    job_title,
    job_work_from_home,
    job_posted_date,
    salary_year_avg,
    case
        when job_title ilike '%data engineer%' then 'data_engineer'
        when job_title ilike '%data analyst%' then 'data_analyst'
        when job_title ilike '%data scientist%' then 'data_scientist'
    end as role
from {{ ref('raw_job_postings') }}
```

Build and preview it:

```bash
uv run dbt run --select postings
uv run dbt show --select postings --limit 5
```
:::

:::practice 1.04.2 | Switch Three Models to ref() | warmup
Remove the hardcoded raw table name from `postings`, `top_companies`, and `salary_posts`. Each should now get its input through `ref()`. Run `postings+` to check the branch.

### Solution
Use `{{ ref('raw_job_postings') }}` in `postings`. Then make `top_companies` and `salary_posts` read from `{{ ref('postings') }}`:

```sql
-- top_companies: only the source changes
with postings as (
    select company_name
    from {{ ref('postings') }}
    where company_name is not null
),
-- ...
```

```sql
-- salary_posts
select
    job_id,
    company_name,
    job_title,
    job_posted_date,
    salary_year_avg,
    role
from {{ ref('postings') }}
where salary_year_avg is not null
  and salary_year_avg > 0
```

```bash
uv run dbt run --select postings+
```

All three models now share a dependency chain. In the next chapter, `postings` will use `source()` for the raw table and keep `ref()` for models.
:::

:::practice 1.04.3 | Set a Jinja Variable | core
In `top_companies`, define a Jinja variable for the minimum number of postings a company needs to appear. Set it to `5` and use it in a `having` clause instead of filtering in your head.

### Solution
Add the variable near the top, then reference it in SQL:

```sql
{% set min_postings = 5 %}

with postings as (
    select company_name
    from {{ ref('postings') }}
    where company_name is not null
),

totals as (
    select count(*) as total_postings
    from postings
)

select
    p.company_name,
    count(*) as posting_count,
    round(100.0 * count(*) / nullif(t.total_postings, 0), 1) as platform_share
from postings p
cross join totals t
group by p.company_name, t.total_postings
having count(*) >= {{ min_postings }}
order by posting_count desc
limit 10
```

If you want to override it from the command line, swap the `set` for `{{ var('min_postings', 5) }}` and run `dbt run --select top_companies --vars '{min_postings: 10}'`.
:::

:::practice 1.04.4 | Add Years with Jinja | warmup
Create `models/postings_by_year.sql`. It should return one row with a count column for each year from 2023 through 2025. Use a Jinja loop so the model does not repeat the same `sum(case ...)` three times.

### Solution
```sql
{% set start_year = 2023 %}
{% set end_year = 2025 %}

select
    {% for year in range(start_year, end_year + 1) %}
    sum(case when year(job_posted_date) = {{ year }} then 1 else 0 end)
        as postings_{{ year }}{% if not loop.last %},{% endif %}
    {% endfor %}
from {{ ref('postings') }}
```

Run `uv run dbt run --select postings_by_year`. In compiled SQL, the loop becomes three separate aggregate columns. `range(start, stop)` stops before `stop`, so use `end_year + 1` to include 2025.
:::

:::practice 1.04.5 | Write Columns with a Loop | stretch
Create `models/role_mix.sql`. Use a loop over the three roles to produce `data_engineer_postings`, `data_analyst_postings`, and `data_scientist_postings` in one row. Pay attention to the comma between columns.

### Solution
```sql
{% set roles = ['data_engineer', 'data_analyst', 'data_scientist'] %}

select
    {% for role in roles %}
    sum(case when role = '{{ role }}' then 1 else 0 end)
        as {{ role }}_postings{% if not loop.last %},{% endif %}
    {% endfor %}
from {{ ref('postings') }}
where job_id is not null
```

```bash
uv run dbt run --select role_mix
uv run dbt show --select role_mix
```

The `{% if not loop.last %},{% endif %}` prevents a trailing comma after the final column. Because the loop writes SQL before dbt parses it, always check the compiled file if an error points at the end of the `select` list.
:::

:::practice 1.04.6 | Add remote_by_role & Run Downstream | warmup
Create `models/remote_by_role.sql` with one row per role, the number of postings, and the remote share as a percentage. Then run `postings` and all of its downstream models.

### Solution
```sql
select
    role,
    count(*) as postings,
    round(
        100.0 * sum(case when job_work_from_home then 1 else 0 end) / count(*),
        1
    ) as remote_share
from {{ ref('postings') }}
where role is not null
group by role
order by postings desc
```

```bash
uv run dbt run --select postings+
```

The `+` selects `postings` and every model that depends on it, including `remote_by_role`. Run `uv run dbt ls --select postings+` first if you want to see the list before building.
:::

You now let dbt resolve names and order. Next, you make dependencies visible outside the SQL by declaring sources and documenting models in YAML.
