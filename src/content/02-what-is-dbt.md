dbt is a transformation framework for data warehouses. It takes SQL `select` statements stored in files and turns them into managed relations with dependency tracking, tests, documentation, and repeatable builds.

That is a mouthful. A simpler version: **dbt helps a team turn raw data into trusted tables without keeping the pipeline in someone's head.**

## The problem dbt solves

Imagine a warehouse with 40 analysts and engineers. Each person writes SQL that reads from tables built by someone else. The SQL is saved in notebooks, query history, and laptops. When a source column changes, nobody knows which reports break until a dashboard turns red.

You can write transformations without dbt. You cannot easily answer these questions:

- Which models depend on this source table?
- In what order must these queries run?
- Did this column ever contain nulls?
- What does this table mean, and who owns it?
- Can I rebuild the same result on my laptop and in production?

dbt gives you one project structure for all of those answers.

## What dbt adds to SQL

A dbt model is mostly just a `select` statement. dbt wraps it with a small contract:

| You write | dbt handles |
| --- | --- |
| A `select` in a `.sql` file | Creating a view, table, or incremental table from it |
| `{{ ref('other_model') }}` | Resolving the real table name and building the dependency DAG |
| A `schema.yml` entry | Documentation, column descriptions, and reusable tests |
| `dbt build` | Running models and tests in the correct order |
| `dbt docs generate` | A browsable site with descriptions and lineage |

Here is the difference in practice. A query with a hardcoded path breaks when a schema is renamed or when you move from development to production:

```sql
select
    company_name,
    count(*) as postings
from raw.job_postings
group by company_name
```

The dbt version asks the project to resolve the upstream relation:

```sql
select
    company_name,
    count(*) as postings
from {{ ref('stg_job_postings') }}
group by company_name
```

That single change gives dbt enough information to build a directed acyclic graph, or **DAG**, of your pipeline. The DAG tells `dbt build` what to run first and tells `dbt docs` how to draw lineage.

## ELT instead of ETL

Older pipelines followed **ETL**: extract data, transform it in a separate tool, then load clean tables into the warehouse.

dbt assumes **ELT**: load raw data first, then transform it inside the warehouse with SQL. Modern warehouses can handle the heavy compute, so it makes sense to keep raw data close to the transformation logic and let SQL, version control, and tests do the rest.

In this book, raw job postings land in DuckDB or Databricks. The raw tables are the starting point. Everything after that is a dbt model.

## What a dbt project looks like

Most projects share the same shape:

```text
explorer/
├── dbt_project.yml      # project name, folders, default settings
├── models/
│   ├── staging/         # clean one source at a time
│   ├── intermediate/    # joins and reusable logic
│   └── marts/           # facts and dimensions for consumers
├── seeds/               # small CSV files loaded by dbt
├── snapshots/           # history for changing data
├── tests/               # singular and custom generic tests
├── macros/              # reusable Jinja functions
├── analyses/            # SQL dbt compiles but does not materialize
└── packages.yml         # external dbt packages
```

Your connection details live outside the project in a `profiles.yml` file. That keeps credentials away from Git and lets the same project run against a development target and a production target.

## What dbt does not do

dbt is not an ingestion tool. It does not pull data out of an API or scrape a website. It transforms data that is already in a warehouse.

dbt is not a scheduler. `dbt build` runs once and exits. You use GitHub Actions, Databricks Jobs, Airflow, or another orchestrator to run it on a schedule.

dbt is not a data catalog by itself. It produces excellent metadata for one, but you still need clear ownership, naming, and governance around it.

Knowing where dbt stops prevents a lot of confusion. You are learning the transformation layer, and that layer is where most of the modeling craft lives.

## In one sentence

dbt turns SQL files into a version-controlled, testable, documented pipeline. Next, we meet the data that pipeline will serve.

:::practice 0.1 | Spot the brittle SQL | warmup
A teammate writes `select * from analytics_prod.raw.job_postings` in five different models. A developer renames the schema in production and all five models fail. Which dbt feature should the teammate use, and what changes?

### Solution
Use `source()` instead of a hardcoded schema and table name.

Declare the raw table once in a properties YAML file:

```yaml
sources:
  - name: raw
    schema: raw
    tables:
      - name: job_postings
```

Then reference it from every model:

```sql
select * from {{ source('raw', 'job_postings') }}
```

Now the schema is declared in one place. dbt also knows this table is a source, so lineage and documentation include it.
:::
