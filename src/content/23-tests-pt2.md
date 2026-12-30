Project 1 taught you `not_null` and `unique`. The Auditor needs sharper checks: allowed units, relationships across models, warnings that do not block the build, and a custom test for blank strings.

## Configure tests with severity and where

Every generic test can take a `config` block. Two keys do most of the work:

```yaml
- name: job_location
  description: "Location text from the posting; often missing for remote roles."
  data_tests:
    - not_null:
        config:
          severity: warn
```

`severity: warn` reports the problem and lets the build continue. Use it when a violation is worth fixing but should not stop production. Keep the default `error` for invariants that must hold, such as a primary key.

A test can also target a subset of rows with `where`:

```yaml
- name: salary_year_avg
  data_tests:
    - not_null:
        config:
          where: "pay_period = 'year'"
```

Now the test only checks rows that claim to have a yearly pay unit. Use `where` when a rule applies to a subset, not as a way to hide failures in the rest of the table.

## More built-in tests

| Test | Use it when | Example |
| --- | --- | --- |
| `accepted_values` | A column has a small, known domain | `pay_period` in `year`, `month`, `week`, `day`, `hour`, `unknown` |
| `relationships` | A child key must exist in a parent | `bridge_job_skills.job_id` → `dim_jobs.job_id` |
| `dbt_utils.unique_combination_of_columns` | A key is a pair of columns | One row per `(job_id, scraped_at)` |
| `dbt_utils.expression_is_true` | A numeric or boolean invariant must hold | `salary_year_avg >= 0` |

For a compound uniqueness check, use the package macro as a model-level test:

```yaml
  - name: stg_postings
    data_tests:
      - dbt_utils.unique_combination_of_columns:
          combination_of_columns:
            - job_id
            - scraped_at
```

A `relationships` test checks direction. If the test lives on the child, every child key must appear in the parent. That does not prove every parent has a child. To prove every job has at least one skill, put a relationships test on `dim_jobs.job_id` that points at `bridge_job_skills.job_id`: now a job with no bridge rows fails. The parent column does not need to be unique for this test to work.

## Custom generic tests

When a check repeats but the built-in tests do not fit, write a generic test in `tests/generic/`. A generic test is a macro that returns **rows that fail**. Zero rows means pass.

Create `tests/generic/not_blank.sql`:

```sql
{% test not_blank(model, column_name) %}
select *
from {{ model }}
where {{ column_name }} is not null
  and trim(cast({{ column_name }} as string)) = ''
{% endtest %}
```

The macro name, `test_not_blank`, becomes the test name in YAML:

```yaml
- name: company_name
  data_tests:
    - not_null
    - not_blank
```

The file name and the macro name should match. dbt passes `model` and `column_name` automatically. You can add extra arguments with defaults:

```sql
{% test min_value(model, column_name, min_value=0) %}
select *
from {{ model }}
where {{ column_name }} is not null
  and {{ column_name }} < {{ min_value }}
{% endtest %}
```

## Test-driven cleaning

The most useful sequence is not "clean, then add tests." It is:

1. Write the test for the rule you believe should hold.
2. Run `dbt build` and watch it fail.
3. Query the failing rows to learn what the rule actually is.
4. Clean the data at the right layer, or change the rule if your assumption was wrong.
5. Rerun until the test passes.

This avoids two traps: writing tests that only confirm what the data already does, and cleaning without a check that the cleanup stays in place.

## Practice lab

These tasks follow the Tests Pt.2 chapter. Add YAML tests under `models/staging/_models.yml` or `models/marts/_models.yml` where the model lives.

:::practice 3.09.1 | Test One Row per Job | core
Add a compound uniqueness test to `stg_postings` for `(job_id, scraped_at)`. Add `not_null` and `unique` tests to `dim_jobs.job_id`. Run the tests and confirm that both grains hold.

### Solution
For `stg_postings`:

```yaml
  - name: stg_postings
    data_tests:
      - dbt_utils.unique_combination_of_columns:
          combination_of_columns:
            - job_id
            - scraped_at
```

For `dim_jobs`:

```yaml
  - name: dim_jobs
    columns:
      - name: job_id
        description: "One row per unique posting."
        data_tests:
          - not_null
          - unique
```

```bash
uv run --env-file .env dbt build --select stg_postings dim_jobs
```

The first test proves one observation per job per scrape timestamp. The second proves the dimension has one row per job. If either fails, do not delete the test; query the duplicates and fix the upstream rank or dedupe logic.
:::

:::practice 3.09.2 | Guard the Pay Units | core
Normalize blank `pay_period` values to `'unknown'` in `stg_postings`. Then add an `accepted_values` test that allows only `year`, `month`, `week`, `day`, `hour`, and `unknown`. Build the model and confirm the test passes.

### Solution
In `stg_postings`, change the pay period expression in the `cleaned` CTE to:

```sql
coalesce(nullif(lower(trim(pay_period)), ''), 'unknown') as pay_period,
```

Add the test:

```yaml
      - name: pay_period
        description: "Pay unit; unknown when the source leaves it blank."
        data_tests:
          - accepted_values:
              values: ['year', 'month', 'week', 'day', 'hour', 'unknown']
```

```bash
uv run --env-file .env dbt build --select stg_postings
```

`accepted_values` fails on `NULL`, so normalizing blanks first matters. The macro `parse_salary` returns `NULL` for `unknown`, which is the correct behavior: missing information stays missing instead of being guessed.
:::

:::practice 3.09.3 | Warn on Missing Locations | core
Add a `not_null` test on `stg_postings.job_location` that only warns. Confirm that a warning does not fail `dbt build`.

### Solution
```yaml
      - name: job_location
        description: "Location text; often missing for remote roles."
        data_tests:
          - not_null:
              config:
                severity: warn
```

```bash
uv run --env-file .env dbt build --select stg_postings
```

In the output, the test should show `WARN` instead of `PASS` if locations are missing. The build still completes and downstream models continue. Use warnings for quality issues that are expected or non-critical, and errors for rules that must block the pipeline.
:::

:::practice 3.09.4 | Check Jobs Have Skills | core
Add a relationships test that fails when a job in `dim_jobs` has no row in `bridge_job_skills`. Also add a relationships test in the other direction to catch orphan skill rows. Run the build and inspect any failures.

### Solution
In `models/marts/_models.yml`:

```yaml
  - name: dim_jobs
    columns:
      - name: job_id
        data_tests:
          - not_null
          - unique
          - relationships:
              to: ref('bridge_job_skills')
              field: job_id

  - name: bridge_job_skills
    description: "One row per job and skill."
    columns:
      - name: job_id
        data_tests:
          - not_null
          - relationships:
              to: ref('dim_jobs')
              field: job_id
      - name: skill
        data_tests:
          - not_null
```

```bash
uv run --env-file .env dbt build --select dim_jobs bridge_job_skills
```

The second relationships test catches skills attached to unknown jobs. The first catches jobs with no skills at all. If the first test fails, inspect those jobs:

```sql
select j.job_id, j.job_title
from {{ ref('dim_jobs') }} j
left join {{ ref('bridge_job_skills') }} b
    on j.job_id = b.job_id
where b.job_id is null
limit 20;
```

If postings with no listed skills are legitimate, change that test to `severity: warn` and document why in the column description. If they indicate broken ingestion, fix the bridge or the raw load.
:::

:::practice 3.09.5 | Write a not_blank Test | core
Create a custom generic test `tests/generic/not_blank.sql` that fails on empty or whitespace-only strings, but allows `NULL`. Apply it with `not_null` to `stg_postings.company_name`. Run the build.

### Solution
`tests/generic/not_blank.sql`:

```sql
{% test not_blank(model, column_name) %}
select *
from {{ model }}
where {{ column_name }} is not null
  and trim(cast({{ column_name }} as string)) = ''
{% endtest %}
```

In `models/staging/_models.yml`, update `stg_postings`:

```yaml
      - name: company_name
        description: "Employer or job-board name; required for company analysis."
        data_tests:
          - not_null
          - not_blank
```

```bash
uv run --env-file .env dbt build --select stg_postings
```

If the test fails, query the failing rows with the same `where` clause to see which companies arrived as empty strings. Clean them in staging or reject the rows there. Remember: a generic test returns failing rows, so zero rows is a pass.
:::

You now have tests for grain, domains, relationships, and custom string rules. Next, you add tests for whole queries and for logic itself: singular tests and unit tests.
