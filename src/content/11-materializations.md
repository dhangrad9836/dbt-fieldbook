The same `select` can become different things in the warehouse. A **materialization** is the strategy dbt uses to persist a model: a view, a table, a temporary CTE, or something more advanced.

Choosing well is a trade-off between freshness, query speed, storage, and build time.

## View, table, or ephemeral?

| Materialization | What dbt creates | Best for | Watch out for |
| --- | --- | --- | --- |
| `view` | A saved query | Light transformations, staging models, fast builds | Every query re-runs the logic; slow if downstream queries scan a lot |
| `table` | A stored result | Marts that dashboards and people query often | Rebuilds fully on every `dbt run`; can take time on large data |
| `ephemeral` | Nothing; a CTE injected into downstream models | Small helper logic reused by a few models | No relation to query or test directly; can make compiled SQL hard to read |

A view is a saved `select`. It always reflects current upstream data, and building it is instant because the warehouse only stores the query text. The cost moves to read time.

A table stores the result. Reads are fast, but each `dbt run` recomputes and replaces the data. On a laptop dataset this is cheap. On a billion rows, it may be unacceptable.

An ephemeral model exists only while downstream models compile. If `salary_posts` is ephemeral, dbt replaces `{{ ref('salary_posts') }}` with a CTE inside `role_scorecard`. There is no `salary_posts` table or view to inspect in DuckDB.

Later, you will meet two more materializations: **incremental** models, which process only new or changed rows, and **snapshots**, which record how rows change over time.

## Set project defaults

Most projects set a default in `dbt_project.yml`, then override individual models. In the Explorer project, change the default to tables:

```yaml
models:
  explorer:
    +materialized: table
```

The leading `+` applies the config to every model under that path. The key `explorer` must match `name` in `dbt_project.yml`.

You can also set defaults per folder:

```yaml
models:
  explorer:
    +materialized: table
    staging:
      +materialized: view
```

For a layered project, this is a common pattern: staging models are views, marts are tables. The default lives in the project file; exceptions live in the model.

## Override in a model

Put a `config()` block at the top of a model to override the project default:

```sql
{{ config(materialized='view') }}

select
    job_id,
    company_name,
    job_title,
    job_work_from_home,
    job_posted_date,
    salary_year_avg,
    role
from {{ source('raw', 'job_postings') }}
```

You can configure more than the materialization in the same block:

```sql
{{ config(
    materialized='table',
    tags=['mart', 'weekly']
) }}
```

Precedence goes from most specific to least specific: model `config()` beats folder config, which beats project config. `dbt_project.yml` is the place for broad policy; a model-level `config()` is the place for a deliberate exception with a comment explaining why.

## Changing a materialization

If a model already exists as a view and you change it to a table, dbt handles the swap in DuckDB when you run the model again. Some warehouses require a full refresh or a manual drop for certain changes.

After changing a materialization, rebuild the affected branch and inspect what exists:

```bash
uv run dbt run --select postings+
```

```sql
select table_name, table_type
from information_schema.tables
where table_schema not in ('information_schema', 'pg_catalog');
```

In DuckDB, tables show as `BASE TABLE` and views as `VIEW`. Ephemeral models show as nothing at all.

> An ephemeral model cannot be tested directly, because no relation exists in the warehouse for the test to query. If you need tests or column-level docs for the logic, keep the model as a view or move the logic into a model that is materialized.

## Try it: practice lab

These three tasks follow the Materializations chapter of the course. Run them in order so you can watch each object change.

:::practice 1.07.1 | Make Tables the Project Default | warmup
Change `dbt_project.yml` so every model in `explorer` is materialized as a table by default. Rebuild the project and confirm that a model such as `top_skills` is now stored as a table.

### Solution
In `dbt_project.yml`:

```yaml
models:
  explorer:
    +materialized: table
```

Then rebuild and check:

```bash
uv run dbt run
uv run dbt show --inline "select table_name, table_type from information_schema.tables where table_name in ('top_skills', 'postings', 'salary_posts')"
```

`top_skills` and the other materialized models should report `BASE TABLE`. Existing objects are replaced when dbt runs.
:::

:::practice 1.07.2 | Make postings a View Again | core
Add a model-level config so `postings` is a view, even though the project default is now a table. Rebuild `postings` and its downstream models. Confirm its table type.

### Solution
Add this as the first line of `models/postings.sql`:

```sql
{{ config(materialized='view') }}
```

Then:

```bash
uv run dbt run --select postings+
uv run dbt show --inline "select table_name, table_type from information_schema.tables where table_name in ('postings', 'top_skills', 'role_scorecard')"
```

`postings` should now be `VIEW`, while its marts remain `BASE TABLE`. Keeping `postings` as a view means you do not store a second copy of raw postings, and its logic is still easy to test and document.
:::

:::practice 1.07.3 | Make salary_posts Ephemeral | core
Add a model-level config so `salary_posts` is ephemeral. Rebuild the project. Confirm that no `salary_posts` relation exists, and prove that `role_scorecard` still produces results.

### Solution
Add this as the first line of `models/salary_posts.sql`:

```sql
{{ config(materialized='ephemeral') }}
```

Then:

```bash
uv run dbt run
uv run dbt show --inline "select table_name, table_type from information_schema.tables where table_name = 'salary_posts'"
uv run dbt show --select role_scorecard
```

The first query returns no rows because `salary_posts` is no longer a warehouse object. `role_scorecard` still works because dbt inlined `salary_posts` as a CTE when it compiled the model. Open `target/compiled/explorer/models/role_scorecard.sql` to see it.
:::

You now control how each model is stored. Next, you add tests so a broken assumption fails the build instead of surprising a dashboard reader.
