A test is a question with a pass/fail answer: does this column ever contain nulls, is this key unique, does this status belong to an allowed list? dbt turns your assumptions into checks that run with the pipeline.

If a test fails, `dbt build` stops before building models that depend on the broken one. That is the difference between "the dashboard looks odd" and "the pipeline told us before lunch."

## Add a generic test in YAML

Generic tests are reusable checks declared under a model's columns in `models/_models.yml`. Add two to the `job_id` column of `postings`:

```yaml
version: 2

models:
  - name: postings
    description: "One row per raw job posting, with a role bucket derived from the job title."
    columns:
      - name: job_id
        description: "Posting identifier from the source site."
        data_tests:
          - not_null
          - unique
```

Run the build:

```bash
uv run dbt build --select postings
```

dbt builds `postings`, then runs both tests. In the output, look for `PASS` for each test. If one fails, dbt prints the compiled test query so you can inspect the failing rows yourself.

> Older dbt projects use `tests:` instead of `data_tests:` in YAML. Both work in current dbt Core versions, but `data_tests` is the forward-looking key. Use whichever your project already uses; do not mix them on the same column.

## The four built-in generic tests

| Test | Passes when | Typical column |
| --- | --- | --- |
| `not_null` | No row has a null value | Keys, required dates, status fields |
| `unique` | No value appears twice | Primary keys at the model's grain |
| `accepted_values` | Every value is in your list | Status, category, pay period |
| `relationships` | Every value exists in a parent model's column | Foreign keys in a child table |

Here is a fuller example for a role column:

```yaml
      - name: role
        description: "Role bucket derived from job_title."
        data_tests:
          - accepted_values:
              values: ['data_engineer', 'data_analyst', 'data_scientist']
              config:
                severity: warn
```

`accepted_values` does not allow nulls unless you include null in the list or limit the test with `where`. `severity: warn` reports a problem without stopping the build. Use it for checks that matter but should not block shipping; use the default `error` for invariants that must hold.

For a relationship test, point to the parent with `to:` and `field:`:

```yaml
      - name: job_id
        data_tests:
          - relationships:
              to: ref('postings')
              field: job_id
```

That example would only make sense on a child table such as `salary_posts`, not on `postings` itself. Relationships tests check direction: every child key must exist in the parent. They do not prove that every parent has a child.

## Build versus test

`dbt test` runs tests without rebuilding models. `dbt build` runs resources and tests together in DAG order. For day-to-day work, `dbt build` is the better habit:

- If a test on `postings` fails, downstream models that depend on `postings` are skipped.
- Seeds and snapshots run in the right order alongside models.
- One command tells you whether the project is healthy.

To rebuild one branch with its tests:

```bash
uv run dbt build --select postings+
```

The plus sign includes downstream models and their tests, so a failure at the top stops the rest of the branch.

## Treat AI-suggested tests as a draft

An assistant can look at a column name and suggest reasonable tests quickly. It cannot know your grain, your business rules, or whether a column is supposed to contain duplicates. Review every suggestion against three questions:

1. **Does the grain support a `unique` test on this column?**
2. **Is the allowed-values list complete and correct?**
3. **Does a relationship target a model that actually exists?**

A suggestion is a prompt for thinking, not a substitute for it. The best test is the smallest check that would have caught a real bug you care about.

## Practice lab

These tasks follow the Tests - Part 1 chapter. The pay-period task depends on a `pay_period` column in your raw data; adapt the column names to match your seed.

:::practice 1.08.1 | Add unique & not_null Tests | warmup
Add `not_null` and `unique` data tests to `postings.job_id`. Run `dbt build --select postings` and confirm that both tests pass.

### Solution
In `models/_models.yml`:

```yaml
  - name: postings
    description: "One row per raw job posting, with a role bucket derived from the job title."
    columns:
      - name: job_id
        description: "Posting identifier from the source site."
        data_tests:
          - not_null
          - unique
```

```bash
uv run dbt build --select postings
```

If the unique test fails, query for duplicates to see what is happening:

```sql
select job_id, count(*) as rows
from {{ ref('postings') }}
group by job_id
having count(*) > 1;
```

Do not weaken the test until you understand the duplicates. Fix the model or change the grain deliberately.
:::

:::practice 1.08.2 | Review AI-Suggested job_id Tests | core
A coding assistant proposes this block for `postings.job_id`:

```yaml
      - name: job_id
        data_tests:
          - not_null
          - unique
          - accepted_values:
              values: ['job_id']
          - relationships:
              to: ref('missing_table')
              field: job_id
```

Which tests should you keep, which should you remove, and why?

### Solution
Keep `not_null` and `unique` for `postings.job_id` **only if** the model is one row per job. Those two tests match the grain and protect downstream joins.

Remove the other two:

- `accepted_values` with `['job_id']` makes no sense. An identifier is not a small categorical domain. That test would fail on the first real job ID.
- `relationships` points at a model that does not exist and checks the wrong direction. A relationship test belongs on a child model, with a real parent.

Final version:

```yaml
      - name: job_id
        data_tests:
          - not_null
          - unique
```

If your model kept multiple scrapes per job, `unique` on `job_id` would be wrong; test `(job_id, scraped_at)` instead with a compound uniqueness check.
:::

:::practice 1.08.3 | Test & Fix Missing Pay Period | stretch
Your raw postings include `pay_period` values such as `year`, `month`, `week`, `day`, and `hour`, plus `salary_year_avg` and `salary_hour_avg`. Some rows have a salary but no pay period.

1. Add `pay_period` to `postings` and write a test that catches unusable values.
2. Run `dbt build` and inspect the failing rows.
3. Fix the model with an explicit rule and make the test pass.

### Solution
First, expose and clean the column in `postings`:

```sql
case
    when lower(trim(pay_period)) in ('year', 'month', 'week', 'day', 'hour')
        then lower(trim(pay_period))
    when salary_year_avg is not null then 'year'
    when salary_hour_avg is not null then 'hour'
    else 'unknown'
end as pay_period
```

Add a test that allows the five real units plus `unknown`:

```yaml
      - name: pay_period
        description: "Pay unit for salary fields. Missing units are inferred or marked unknown."
        data_tests:
          - accepted_values:
              values: ['year', 'month', 'week', 'day', 'hour', 'unknown']
```

To practice test-driven cleaning, add the test *before* the `case` fix, with only the five real units. Run `uv run dbt build --select postings` and read the failure. Then inspect the affected rows:

```sql
select job_id, pay_period, salary_year_avg, salary_hour_avg
from {{ ref('postings') }}
where pay_period is null
   or lower(trim(pay_period)) not in ('year', 'month', 'week', 'day', 'hour');
```

Apply the `case` expression, add `unknown` to the accepted list, and rerun:

```bash
uv run dbt build --select postings
```

The rule is now explicit: a yearly salary with no unit is treated as yearly, an hourly salary with no unit is treated as hourly, and anything else is marked unknown rather than guessed. Document that decision in the column description.
:::

:::practice 1.08.4 | Commit the Tested Project | warmup
Run the full build, check what Git will include, and commit the tested Project 1 work.

### Solution
```bash
uv run dbt build
git status
git add .
git commit -m "Add sources, docs, tests, and role scorecard"
```

Before committing, confirm that `.gitignore` excludes `.venv/`, `*.duckdb`, `target/`, `logs/`, `dbt_packages/`, and `.env`. `git status` should show only source files, YAML, seeds, `pyproject.toml`, `uv.lock`, and `.gitignore`.

If `dbt build` fails, fix the failure before you commit. A failing test is useful information; a failing test hidden in a commit is technical debt.
:::

Project 1 is now tested locally. Next, you ship it: push to GitHub, add a production target, and let GitHub Actions run the build for you.
