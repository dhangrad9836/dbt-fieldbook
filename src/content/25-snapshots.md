Some tables should show the current state. Others should remember how the state changed. A **snapshot** records the history of a mutable table so you can answer not just "what does this row say now?" but "what did it say in July, and when did it change?"

## Slowly changing dimensions

A slowly changing dimension (SCD) stores attributes that change over time. Type 2 keeps every version of a row, with validity dates:

| term_id | term_name | definition | valid_from | valid_to |
| --- | --- | --- | --- | --- |
| term_001 | Data Engineer | Builds pipelines. | 2024-07-01 | 2024-08-01 |
| term_001 | Analytics Engineer | Models data for analysts. | 2024-08-01 | NULL |

The current row has `valid_to = NULL`. Old rows keep their historical values and point to the next version with an end date.

Without a snapshot, you have to copy the table each month, compare rows, close old versions, and insert new ones. That logic is easy to get wrong, especially when a row changes twice between runs. dbt snapshots automate the bookkeeping.

## Strategy: check or timestamp

A snapshot needs a `unique_key` and a strategy:

- **`strategy='timestamp'`** uses an `updated_at` column. dbt adds a new version when `updated_at` moves forward.
- **`strategy='check'`** compares the columns in `check_cols`. dbt adds a new version when any listed column changes. `check_cols='all'` compares every non-key column.

Use `timestamp` when the source reliably updates an `updated_at` column on every change. Use `check` when it does not. The trade-off: `check` misses changes that happen and revert between runs, and comparing many columns costs a little more.

## Build the snapshot

Create an ephemeral input at `models/staging/stg_terms.sql`:

```sql
{{ config(materialized='ephemeral') }}

select
    cast(term_id as string) as term_id,
    trim(term_name) as term_name,
    trim(definition) as definition
from {{ ref('terms') }}
```

Here `terms` is a seed CSV with columns `term_id`, `term_name`, and `definition`. Making the cleanup ephemeral keeps the snapshot SQL focused on history; the snapshot still resolves the ephemeral model as a CTE.

Create `snapshots/terms_snapshot.sql`:

```sql
{% snapshot terms_snapshot %}

{{
    config(
        target_schema='snapshots',
        unique_key='term_id',
        strategy='check',
        check_cols=['term_name', 'definition']
    )
}}

select
    term_id,
    term_name,
    definition
from {{ ref('stg_terms') }}

{% endsnapshot %}
```

Run it:

```bash
uv run --env-file .env dbt snapshot --select terms_snapshot
```

dbt creates the snapshot relation in `<target catalog>.snapshots` and adds metadata columns:

| Column | Meaning |
| --- | --- |
| `dbt_scd_id` | Unique identifier for one version of a row |
| `dbt_updated_at` | When dbt recorded this version |
| `dbt_valid_from` | Start of this version's validity |
| `dbt_valid_to` | End of validity; `NULL` for the current version |

On the first run, every row becomes the current version. When you run the snapshot again after a term changes, dbt closes the old version by setting `dbt_valid_to` and inserts a new current row.

## Walk through a manual history

Before dbt snapshots existed, a common approach was a manual history table:

1. Copy this month's terms into a new table.
2. Compare it to last month's table.
3. For changed terms, update the old row's end date and insert the new row.
4. For new terms, insert with an open end date.

It works until someone edits two terms, deletes one, and reruns the job twice in one day. The snapshot strategy makes that state machine the tool's job.

To simulate history, edit `seeds/terms.csv`, run `dbt seed --select terms`, and run `dbt snapshot --select terms_snapshot` again. Each change produces a new version. Running the snapshot twice without changing the seed does nothing; snapshots are idempotent when nothing changed.

> Snapshots capture changes in rows that still exist. A row deleted from the source does not automatically get a `valid_to` in older dbt versions. Newer versions support hard-delete handling, and many teams add a soft-delete flag to the source instead. Decide how your pipeline treats deletions before you depend on history.

## Query a snapshot

Current terms:

```sql
select term_id, term_name, definition
from {{ ref('terms_snapshot') }}
where dbt_valid_to is null
```

Term history:

```sql
select
    term_id,
    term_name,
    dbt_valid_from,
    dbt_valid_to
from {{ ref('terms_snapshot') }}
order by term_id, dbt_valid_from
```

Term changes as of an August date:

```sql
select term_id, term_name, definition
from {{ ref('terms_snapshot') }}
where dbt_valid_from <= '2024-08-15'
  and (dbt_valid_to > '2024-08-15' or dbt_valid_to is null)
```

Timestamps in your snapshot use the warehouse session time zone. For date comparisons, make sure you are not comparing a date to a timestamp in a way that shifts a row into the wrong day.

## Practice lab

These tasks follow the Snapshots chapter. Create `seeds/terms.csv` with a few data-engineering terms that you will revise over three simulated months.

:::practice 3.11.1 | Count Term Changes | warmup
After you build the snapshot, create `analyses/term_changes.sql` that counts how many versions each term has and orders terms with the most changes first. A term with three versions has two changes.

### Solution
```sql
select
    term_id,
    count(*) as versions,
    count(*) - 1 as changes
from {{ ref('terms_snapshot') }}
group by term_id
having count(*) > 1
order by changes desc, term_id
```

```bash
uv run --env-file .env dbt compile
```

Run the compiled analysis in Databricks. If you have not created the snapshot yet, finish the next three tasks first and come back.
:::

:::practice 3.11.2 | Create the Ephemeral Terms Input | core
Create `seeds/terms.csv` with `term_id`, `term_name`, and `definition`. Create `models/staging/stg_terms.sql` as an ephemeral model that casts `term_id` to string and trims the text fields. Seed it and confirm the source rows preview.

### Solution
`seeds/terms.csv`:

```csv
term_id,term_name,definition
term_001,Data Engineer,Builds and maintains data pipelines.
term_002,Analytics Engineer,Models data for analysts and dashboards.
term_003,Slowly Changing Dimension,A table that tracks historical attribute changes.
```

`models/staging/stg_terms.sql`:

```sql
{{ config(materialized='ephemeral') }}

select
    cast(term_id as string) as term_id,
    trim(term_name) as term_name,
    trim(definition) as definition
from {{ ref('terms') }}
```

```bash
uv run --env-file .env dbt seed --select terms
uv run --env-file .env dbt parse
```

Because `stg_terms` is ephemeral, `dbt seed` creates the `terms` table but no `stg_terms` relation. The snapshot will inline it as a CTE.
:::

:::practice 3.11.3 | Snapshot the July Terms | core
Create `snapshots/terms_snapshot.sql` with the `check` strategy on `term_name` and `definition`. Run the snapshot on the seed data as your July state. Query current rows and confirm every `dbt_valid_to` is `NULL`.

### Solution
`snapshots/terms_snapshot.sql`:

```sql
{% snapshot terms_snapshot %}

{{
    config(
        target_schema='snapshots',
        unique_key='term_id',
        strategy='check',
        check_cols=['term_name', 'definition']
    )
}}

select
    term_id,
    term_name,
    definition
from {{ ref('stg_terms') }}

{% endsnapshot %}
```

```bash
uv run --env-file .env dbt seed --select terms
uv run --env-file .env dbt snapshot --select terms_snapshot
```

Then run in Databricks:

```sql
select
    term_id,
    term_name,
    dbt_valid_from,
    dbt_valid_to
from auditor_dev.snapshots.terms_snapshot
order by term_id, dbt_valid_from;
```

Every row should have an open `dbt_valid_to` (displayed as `NULL`). This is your July baseline.
:::

:::practice 3.11.4 | Snapshot August & September | core
Simulate August: edit `seeds/terms.csv` to rename or redefine one term and add a new term. Seed and snapshot. Then simulate September: change a different term and update the first term again. Seed and snapshot. Query the history and confirm one term has three versions.

### Solution
For August, edit the CSV, for example:

```csv
term_id,term_name,definition
term_001,Analytics Engineer,Models data for analysts and dashboards.
term_002,Analytics Engineer,Models data for analysts and dashboards.
term_003,Slowly Changing Dimension,A table that tracks historical attribute changes.
term_004,dbt,SQL transformation framework with tests and docs.
```

Keep IDs stable and make each change deliberate. Then run:

```bash
uv run --env-file .env dbt seed --select terms
uv run --env-file .env dbt snapshot --select terms_snapshot
```

For September, change `term_004` and edit `term_001` again, then repeat:

```bash
uv run --env-file .env dbt seed --select terms
uv run --env-file .env dbt snapshot --select terms_snapshot
```

Inspect the history:

```sql
select
    term_id,
    term_name,
    dbt_valid_from,
    dbt_valid_to
from auditor_dev.snapshots.terms_snapshot
order by term_id, dbt_valid_from;
```

The term you changed twice should have three rows: two closed versions and one current version with `dbt_valid_to IS NULL`. Run `uv run --env-file .env dbt test` to confirm other tests did not break. If your `terms` seed rows are used by tests, rerun `dbt build` so snapshots and tests agree.
:::

:::practice 3.11.5 | Run the Snapshot for Today | warmup
Run the snapshot once more without changing the seed data. Confirm that no new versions are created and that each term with a current version has exactly one row with `dbt_valid_to IS NULL`.

### Solution
```bash
uv run --env-file .env dbt snapshot --select terms_snapshot
```

Then run:

```sql
select term_id, count(*) as open_versions
from auditor_dev.snapshots.terms_snapshot
where dbt_valid_to is null
group by term_id
having count(*) <> 1;
```

Zero rows means every term has exactly one current version. A second run with no source changes should not add versions. Snapshots are safe to schedule repeatedly; they act only when the strategy detects a change.
:::

The Auditor now remembers how its terms changed. Next, you make the daily scrape fact cheaper to maintain with an incremental model, and learn when a full refresh is the right call.
