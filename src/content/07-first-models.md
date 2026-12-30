A dbt model is a SQL file with a single `select` statement. When you run dbt, it wraps your query in the SQL needed to create a view or table and executes it in the warehouse.

In this chapter you bring the raw job postings into DuckDB, write your first two models, inspect them, and make your first commit.

## From raw files to raw tables

Project 1 starts with two CSV files: job postings and job skills. The course repo keeps them in `seeds/` and loads them with dbt seeds:

```bash
uv run dbt seed
```

A seed is a small CSV that dbt loads into the warehouse as a table. Seeds are ideal for reference lists such as job boards, pay units, or a small teaching dataset. They are a poor fit for large production data: dbt loads every seed on every run and tracks changes in Git.

After the seed finishes, DuckDB contains a table named `raw_job_postings`. That raw table is now the input to your models. Later, you will describe it as a dbt source and stop querying it by its raw name.

## Your first model

Create `models/top_companies.sql`:

```sql
with postings as (
    select company_name
    from raw_job_postings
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
order by posting_count desc
limit 10
```

Run just that model:

```bash
uv run dbt run --select top_companies
uv run dbt show --select top_companies --limit 5
```

`dbt run` creates a view named `top_companies` in your DuckDB file. `dbt show` previews its rows without leaving the terminal.

The `100.0` in the share calculation matters. If both sides of a division are integers, some SQL engines perform integer division and return `0` for every small share. DuckDB's `//` operator does the same thing. Multiplying by `100.0` switches to decimal math. `nullif(total_postings, 0)` prevents division by zero.

## Read the error before you change the SQL

dbt errors are ugly at first, but the last few lines usually tell you what happened.

| Error contains | Usually means | First check |
| --- | --- | --- |
| `Catalog Error` / table not found | The table does not exist yet | Did you run `dbt seed` or the upstream model? |
| `Binder Error` / column not found | A name is misspelled or missing | Compare the column list with the raw data |
| `Parser Error` | SQL syntax is invalid | Check the line number and the comma before `from` |
| `Division by zero` | Denominator can be zero | Wrap it in `nullif(value, 0)` |

Read the line number. Fix one thing. Run the model again.

## Inspect the database in DuckDB UI

The dbt output tells you whether the model built. DuckDB UI lets you browse what was built. From the project folder, run:

```bash
duckdb dev.duckdb -ui
```

DuckDB opens a local web interface where you can list tables and run queries. If your version does not include the UI, use the SQL shell instead:

```bash
duckdb dev.duckdb
```

Then run `.tables` and `select * from top_companies;`. Press `Ctrl` + `D` or type `.quit` to exit.

## Build a second model: salary_posts

Create `models/salary_posts.sql` with the postings that actually report yearly salary:

```sql
select
    job_id,
    company_name,
    job_title,
    job_posted_date,
    salary_year_avg
from raw_job_postings
where salary_year_avg is not null
  and salary_year_avg > 0
```

Build it and preview a few rows:

```bash
uv run dbt run --select salary_posts
uv run dbt show --select salary_posts --limit 10
```

Do not overthink this model. Its purpose right now is to give the next chapters something real to refactor.

## Keep the database out of Git

The DuckDB file can grow quickly, and it is generated from the seeds. It does not belong in version control. Add a `.gitignore` at the repo root before your first commit:

```gitignore
.venv/
*.duckdb
*.duckdb.wal
target/
logs/
dbt_packages/
.env
.DS_Store
```

Then commit the files that matter:

```bash
git status
git add .
git commit -m "Add dbt project and first two models"
```

`git status` should not list `dev.duckdb`, `target/`, or `.venv/`. If a file was already tracked before you added it to `.gitignore`, untrack it with `git rm --cached dev.duckdb` and commit again.

## Check your models

Before moving on, make sure both models build cleanly from a clean state:

```bash
uv run dbt clean
uv run dbt seed
uv run dbt run
```

Now you have two models that depend on raw tables by hardcoded name. That works on your laptop, but it will not survive a rename or a move to production. The next chapter fixes that with `ref()` and introduces Jinja.

## Practice lab

These tasks follow the Models chapter of the course. Column names vary slightly between dataset releases; adjust if your raw table uses different names.

:::practice 1.03.1 | Get Data into Project | warmup
Put `raw_job_postings.csv` and `raw_job_skills.csv` in `seeds/` and load them into DuckDB. Confirm that both tables exist.

### Solution
If you cloned the course repo, the seeds already exist. Just run:

```bash
uv run dbt seed
```

If you downloaded the CSVs yourself:

```bash
mkdir -p seeds
cp ~/Downloads/raw_job_postings.csv seeds/
cp ~/Downloads/raw_job_skills.csv seeds/
uv run dbt seed --select raw_job_postings raw_job_skills
```

Then confirm they are queryable:

```bash
uv run dbt show --inline "select count(*) as postings from raw_job_postings"
```
:::

:::practice 1.03.2 | Explore the Raw Postings | warmup
Preview five rows of `raw_job_postings`, then count the total rows and distinct `job_id` values. Is the raw table unique on `job_id`?

### Solution
```bash
uv run dbt show --inline "select * from raw_job_postings limit 5"
uv run dbt show --inline "select count(*) as rows, count(distinct job_id) as distinct_jobs from raw_job_postings"
```

If `rows` is larger than `distinct_jobs`, the same posting appears more than once. In Project 1's seed, `job_id` should be unique; find out why it is not before you add a uniqueness test. Re-scraping becomes a central topic in Project 2.
:::

:::practice 1.03.3 | Create the top_companies Model | core
Write `models/top_companies.sql` to show the 10 companies with the most postings. Include `company_name`, `posting_count`, and a `platform_share` percentage rounded to one decimal. Build it and preview the result.

### Solution
```sql
with postings as (
    select company_name
    from raw_job_postings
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
order by posting_count desc
limit 10
```

Run:

```bash
uv run dbt run --select top_companies
uv run dbt show --select top_companies --limit 5
```
:::

:::practice 1.03.4 | Fix the platform_share Error | core
A teammate writes the share like this and gets `0.0` for almost every company:

```sql
round(count(*) * 100 // (select count(*) from raw_job_postings), 1) as platform_share
```

A company with 3 postings out of 1,000 should show `0.3`. Explain what went wrong and fix the expression so it also handles an empty table safely.

### Solution
`//` is integer division in DuckDB. `3 * 100 // 1000` becomes `300 // 1000`, which is `0`.

Use decimal division and guard the denominator:

```sql
round(
    100.0 * count(*) / nullif((select count(*) from raw_job_postings), 0),
    1
) as platform_share
```

`100.0` makes the calculation decimal. `nullif(..., 0)` returns `NULL` instead of raising a division-by-zero error when the table is empty. The full working model is in the previous solution.
:::

:::practice 1.03.5 | Inspect & Build salary_posts | core
Create `models/salary_posts.sql` with postings that have a positive `salary_year_avg`. Build it and preview the rows.

### Solution
```sql
select
    job_id,
    company_name,
    job_title,
    job_posted_date,
    salary_year_avg
from raw_job_postings
where salary_year_avg is not null
  and salary_year_avg > 0
```

```bash
uv run dbt run --select salary_posts
uv run dbt show --select salary_posts --limit 10
```

If `salary_year_avg` is not a column in your raw data, check the column names with `describe raw_job_postings;` and adapt the query.
:::

:::practice 1.03.6 | Keep Data Out of Git | core
Add a `.gitignore` that excludes the virtual environment, DuckDB files, build artifacts, logs, and `.env`. Confirm that `git status` does not show your database.

### Solution
Create `.gitignore` at the repo root:

```gitignore
.venv/
*.duckdb
*.duckdb.wal
target/
logs/
dbt_packages/
.env
.DS_Store
```

Then:

```bash
git status
```

Only source files, configs, seeds, and docs should appear as changes. If `dev.duckdb` appears, it was tracked before the ignore rule. Remove it from the index without deleting your local copy:

```bash
git rm --cached dev.duckdb
git commit -m "Stop tracking local DuckDB database"
```
:::

With clean, tested models and a tidy repo, you are ready to remove hardcoded table names.
