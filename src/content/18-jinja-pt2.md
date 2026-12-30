Jinja becomes useful when you stop repeating column lists and start writing small programs that generate SQL. This chapter adds three tools: the `analyses/` folder, filters, and conditionals.

## Analyses: SQL you compile but do not materialize

An analysis is a SQL file in `analyses/` that dbt renders with Jinja but does not run as a model. Use analyses for exploration: profiling nulls, checking scrapes, comparing candidate rules, or writing a query you want to run once in Databricks before turning it into a model.

```sql
-- analyses/scrape_overview.sql
select
    cast(scraped_at as date) as scrape_date,
    count(*) as postings
from {{ ref('stg_postings') }}
group by 1
order by 1
```

Compile it:

```bash
uv run --env-file .env dbt compile
```

Open the compiled file under `target/compiled/auditor/analyses/scrape_overview.sql` and run it in the Databricks SQL editor. Because dbt resolves `ref()` and `source()` while compiling, the analysis uses the same relations and Jinja as your models. When an exploration proves useful, promote it to a model with a name, description, and tests.

## Loops without repetitive SQL

You met loops in Project 1. In a profiling analysis, a loop can generate one metric per column:

```sql
{% set columns = ['job_title', 'company_name', 'job_location', 'salary_year_avg'] %}

select
    count(*) as total_rows,
    {% for col in columns %}
    sum(case when {{ col }} is null then 1 else 0 end)
        as missing_{{ col }}{% if not loop.last %},{% endif %}
    {% endfor %}
from {{ ref('stg_postings') }}
```

The loop runs when dbt compiles the file. The warehouse receives a normal query with four aggregate columns. Jinja never loops over rows. If you need row-by-row logic, write SQL.

## Filters shape values at compile time

A filter is a pipe on a Jinja value. Filters work on template values such as strings you set, variable values, and column names.

```sql
{% set raw_label = '  Health Insurance, 401(k)  ' %}

select
    '{{ raw_label | lower | replace('401(k)', '401k') | replace(',', ' ') | trim }}'
        as example_clean_benefit
```

The rendered literal is `health insurance 401k`. Useful filters when generating SQL include `lower`, `upper`, `replace`, `trim`, `title`, `default`, `join`, `length`, and `round`.

Filters do **not** transform a warehouse column row by row. To clean a `benefits` column in a model, use SQL functions such as `lower`, `trim`, `coalesce`, and `regexp_replace`. Use Jinja filters to build that SQL cleanly or to normalize template values.

For example, a model that cleans a benefits text column might look like this:

```sql
select
    job_id,
    trim(
        regexp_replace(
            lower(coalesce(benefits, 'not listed')),
            '[^a-z0-9]+',
            ' '
        )
    ) as benefits_clean
from {{ source('raw', 'job_postings') }}
```

If your raw data does not have a `benefits` column yet, keep the pattern in mind for Project 2's salary cleanup and macro work.

## Conditionals change the generated SQL

An `{% if %}` block includes or excludes SQL depending on a variable, a target, or anything else known at compile time.

```sql
{% set min_scrapes = var('min_scrapes', 2) %}

select
    job_id,
    count(*) as scrape_count
from {{ ref('stg_postings') }}
group by job_id
{% if min_scrapes > 0 %}
having count(*) >= {{ min_scrapes }}
{% endif %}
order by scrape_count desc
```

The same idea lets you run a stricter filter in production than in development, or emit a column only when a feature flag is on. Keep conditionals shallow. If a model needs a tree of `if` blocks to be readable, it probably wants two models or a macro.

## Practice lab

These tasks follow the Jinja Pt.2 chapter. Compile each analysis with `uv run --env-file .env dbt compile`, then run the compiled SQL in Databricks. For each task, you can also promote the query to a temporary view if you prefer to preview it with `dbt show --select`.

:::practice 3.04.1 | Count Nulls in One Column | warmup
Create `analyses/null_profile.sql` that counts total rows and missing `job_location` values in `stg_postings`. Treat both `NULL` and blank strings as missing.

### Solution
```sql
select
    count(*) as total_rows,
    sum(
        case
            when job_location is null or trim(job_location) = '' then 1
            else 0
        end
    ) as missing_job_location
from {{ ref('stg_postings') }}
```

```bash
uv run --env-file .env dbt compile
```

Open `target/compiled/auditor/analyses/null_profile.sql` and run it in the Databricks SQL editor. `count(*) - count(job_location)` catches nulls only; the `case` expression also catches empty strings.
:::

:::practice 3.04.2 | Set the Column Once | warmup
Refactor the null profile so the column name `job_location` is defined once as a Jinja variable and reused in the query. Changing the variable to another column should profile that column instead.

### Solution
```sql
{% set column_name = 'job_location' %}

select
    count(*) as total_rows,
    sum(
        case
            when {{ column_name }} is null or trim({{ column_name }}) = '' then 1
            else 0
        end
    ) as missing_values
from {{ ref('stg_postings') }}
```

The variable is rendered into the SQL at compile time. To profile `pay_period`, change only the `set` line. This is a small step toward building a reusable profiling pattern.
:::

:::practice 3.04.3 | Loop the Null Profile | core
Create `analyses/null_profile_columns.sql` with one row and a separate missing-count column for each of: `job_title`, `company_name`, `job_location`, `salary_year_avg`, `pay_period`. Generate the aggregate columns with a Jinja loop.

### Solution
```sql
{% set columns = ['job_title', 'company_name', 'job_location', 'salary_year_avg', 'pay_period'] %}

select
    count(*) as total_rows,
    {% for col in columns %}
    sum(
        case
            when {{ col }} is null
              or trim(cast({{ col }} as string)) = '' then 1
            else 0
        end
    ) as missing_{{ col }}{% if not loop.last %},{% endif %}
    {% endfor %}
from {{ ref('stg_postings') }}
```

```bash
uv run --env-file .env dbt compile
```

Casting to string lets the blank check work for numeric columns as well as text. The compiled query has one column per input field.
:::

:::practice 3.04.4 | Label Each Column | core
Create `analyses/null_profile_tidy.sql` that returns one row per column with two columns: a readable label and the missing count. Use the same five columns and a loop. The labels should read like "Job Location" rather than `job_location`.

### Solution
```sql
{% set columns = ['job_title', 'company_name', 'job_location', 'salary_year_avg', 'pay_period'] %}

{% for col in columns %}
select
    '{{ col | replace('_', ' ') | title }}' as column_label,
    sum(
        case
            when {{ col }} is null
              or trim(cast({{ col }} as string)) = '' then 1
            else 0
        end
    ) as missing_values
from {{ ref('stg_postings') }}
{% if not loop.last %}union all{% endif %}
{% endfor %}
order by missing_values desc
```

`replace` turns underscores into spaces. `title` capitalizes each word. `loop.last` controls the `union all` separator so the generated query stays valid. This long format is easier to sort and chart than a single wide row.
:::

:::practice 3.04.5 | Rebuild the Remote Flag | core
Some postings are remote according to the source flag, and some say so only in the title. Create `analyses/remote_flag_check.sql` that builds a `title_remote` flag from the terms `remote`, `work from home`, and `anywhere`, combines it with `is_remote`, and counts postings by source flag and title flag. Use a Jinja loop to generate the title checks.

### Solution
```sql
{% set remote_terms = ['remote', 'work from home', 'anywhere'] %}

with base as (
    select
        job_id,
        coalesce(is_remote, false) as source_remote,
        case
            {% for term in remote_terms %}
            when lower(job_title) like '%{{ term }}%' then true
            {% endfor %}
            else false
        end as title_remote
    from {{ ref('stg_postings') }}
)

select
    source_remote,
    title_remote,
    count(*) as postings
from base
group by 1, 2
order by postings desc
```

The two flags disagree in two cells of the result: source remote but title not remote, and title remote but source not remote. Those are your candidates for a normalized remote flag. Decide the rule in SQL, then turn it into a documented model or a test instead of leaving it as a one-off analysis.
:::

You now use Jinja deliberately: compile-time logic for structure, SQL for row-level cleaning. Next, you package repeated logic into macros and install a community package.
