YAML files are where a dbt project stops being a pile of SQL and becomes something other people can understand. You use them to declare raw sources, describe models and columns, and attach configuration without scattering comments through your queries.

## Declare sources

A source is a table that dbt did not create: a raw seed, an ingested table, or a table loaded by another team. Declare it once in a YAML file under `models/`:

```yaml
version: 2

sources:
  - name: raw
    description: "Raw job-market data loaded into DuckDB."
    schema: "{{ target.schema }}"
    tables:
      - name: job_postings
        identifier: raw_job_postings
        description: "One row per scraped job posting, including re-scrapes."
        columns:
          - name: job_id
            description: "Posting identifier from the source site."
          - name: job_title
            description: "Title shown in the posting."
          - name: salary_year_avg
            description: "Estimated yearly salary in USD, when the source provides it."

      - name: job_skills
        identifier: raw_job_skills
        description: "One row per skill mentioned in a posting."
        columns:
          - name: job_id
            description: "Posting that mentions the skill."
          - name: skill
            description: "Skill label as scraped."
```

The `identifier` field is optional. It tells dbt the real table name when it differs from the name you want to use in the project. Here the seed is named `raw_job_postings`, but models can refer to it as `job_postings` inside the `raw` source.

Now replace the ref to the raw seed with a source reference:

```sql
-- models/postings.sql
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
from {{ source('raw', 'job_postings') }}
```

**Rule of thumb:** use `source()` for tables dbt did not build. Use `ref()` for models dbt builds. Seeds loaded by dbt can use `ref()`, but when you want them treated as raw inputs in lineage and docs, a source with an `identifier` is clearer.

## Describe models and columns

Model properties live under a top-level `models:` key. Create `models/_models.yml`:

```yaml
version: 2

models:
  - name: top_skills
    description: "Skills ranked by the number of distinct postings that mention them."
    config:
      persist_docs:
        relation: true
        columns: true
    columns:
      - name: skill
        description: "Skill name, lowercased and trimmed."
      - name: postings
        description: "Number of distinct job postings that mention the skill."
```

The YAML file name does not matter as long as it ends in `.yml` or `.yaml` and lives in a path dbt scans, usually `models/`. Many teams use one file per folder or one file per model group so diffs stay small.

`persist_docs` asks dbt to write relation and column descriptions into the warehouse catalog as comments. Not every adapter supports it. The descriptions always appear in `dbt docs`; persisting them simply makes them visible to people querying the warehouse directly.

## Sources and models in one picture

After this change, dbt knows that `raw.job_postings` feeds `postings`, and `postings` feeds `top_companies`, `salary_posts`, and `remote_by_role`. That is real lineage, not a comment that goes stale.

When a raw column changes, you can ask dbt which models depend on it. When a source description is wrong, you fix it once and every generated doc updates.

## Build top_skills

Create `models/top_skills.sql` from the skills source:

```sql
select
    lower(trim(skill)) as skill,
    count(distinct job_id) as postings
from {{ source('raw', 'job_skills') }}
where skill is not null
group by 1
order by postings desc
```

Count distinct `job_id`, not rows. If a skill is listed twice for the same job, the count should not inflate.

```bash
uv run dbt run --select top_skills
uv run dbt show --select top_skills --limit 10
```

## YAML hygiene

- Keep indentation consistent. YAML fails on a single misplaced space.
- Run `uv run dbt parse` after editing YAML. It checks the project and metadata without touching the warehouse.
- Describe *why* a model exists and what one row means. Skip descriptions that only repeat the column name.
- Quote descriptions that contain a colon, or use the folded `>` style for longer notes.

## Practice lab

These tasks follow the Properties chapter of the course. The exact model names in your repo can differ; keep the pattern.

:::practice 1.05.1 | Switch postings to source() | warmup
Create `models/_sources.yml` with a `raw` source and a `job_postings` table. Use `identifier: raw_job_postings` so it points at the seed. Switch `postings` from `ref()` to `source('raw', 'job_postings')`, then rebuild `postings` and its downstream models.

### Solution
In `models/_sources.yml`:

```yaml
version: 2

sources:
  - name: raw
    description: "Raw job-market data loaded into DuckDB."
    schema: "{{ target.schema }}"
    tables:
      - name: job_postings
        identifier: raw_job_postings
        description: "One row per scraped job posting."
```

In `models/postings.sql`, change the final line:

```sql
from {{ source('raw', 'job_postings') }}
```

Then:

```bash
uv run dbt parse
uv run dbt run --select postings+
```

`postings` is no longer a child of a seed in the lineage graph. It is now a child of the declared source.
:::

:::practice 1.05.2 | Add job_skills to the Source | warmup
Add `job_skills` as a second table in the `raw` source, pointing to the `raw_job_skills` seed. Preview a few rows through `source()`.

### Solution
Add this table under `tables:` in `models/_sources.yml`:

```yaml
      - name: job_skills
        identifier: raw_job_skills
        description: "One row per skill mentioned in a posting."
        columns:
          - name: job_id
            description: "Posting that mentions the skill."
          - name: skill
            description: "Skill label as scraped."
```

Preview it:

```bash
uv run dbt show --inline "select * from {{ source('raw', 'job_skills') }} limit 5"
```

If the query fails with a catalog error, check the seed table name. The identifier must match the table name in DuckDB exactly.
:::

:::practice 1.05.3 | Create top_skills from source() | core
Create `models/top_skills.sql` with one row per cleaned skill and a count of distinct postings. Build it and preview the top rows.

### Solution
```sql
select
    lower(trim(skill)) as skill,
    count(distinct job_id) as postings
from {{ source('raw', 'job_skills') }}
where skill is not null
group by 1
order by postings desc
```

```bash
uv run dbt run --select top_skills
uv run dbt show --select top_skills --limit 10
```

`lower(trim(skill))` makes `SQL`, `sql`, and ` sql ` count as one skill. `count(distinct job_id)` counts jobs, not mentions.
:::

:::practice 1.05.4 | Describe & Persist top_skills | core
Add a description for `top_skills` and both of its columns in `models/_models.yml`. Enable `persist_docs` for the relation and its columns, then rebuild.

### Solution
```yaml
version: 2

models:
  - name: top_skills
    description: "Skills ranked by the number of distinct postings that mention them."
    config:
      persist_docs:
        relation: true
        columns: true
    columns:
      - name: skill
        description: "Skill name, lowercased and trimmed."
      - name: postings
        description: "Number of distinct job postings that mention the skill."
```

```bash
uv run dbt parse
uv run dbt run --select top_skills
```

Descriptions show up in generated documentation. `persist_docs` also sends them to the warehouse catalog when the adapter supports it.
:::

:::practice 1.05.5 | Describe the Other Five Models | warmup
Add model descriptions for the other five core models: `postings`, `top_companies`, `salary_posts`, `remote_by_role`, and `role_mix`. One clear sentence per model is enough.

### Solution
```yaml
version: 2

models:
  - name: top_skills
    description: "Skills ranked by the number of distinct postings that mention them."
    # ... columns stay here

  - name: postings
    description: "One row per raw job posting, with a role bucket derived from the job title."

  - name: top_companies
    description: "The ten companies with the most postings and their share of all postings."

  - name: salary_posts
    description: "Postings that report a positive yearly salary estimate."

  - name: remote_by_role
    description: "Posting count and remote share for each of the three data roles."

  - name: role_mix
    description: "One row with posting counts for each data role, built with a Jinja loop."
```

Run `uv run dbt parse` to confirm the YAML is valid. If you also built `postings_by_year`, describe it too.
:::

:::practice 1.05.6 | Exclude Job Boards & Document Why | core
Job-board aggregators repost the same ad and inflate counts. Exclude the known job-board companies from `postings`, and record the decision in the model description. Use the board names that exist in your data.

### Solution
Add a filter to `models/postings.sql` before the role `case`:

```sql
where lower(company_name) not in ('linkedin', 'indeed', 'ziprecruiter')
```

Then document the choice:

```yaml
  - name: postings
    description: >
      One row per raw job posting, with a role bucket derived from the job title.
      Job-board aggregators (LinkedIn, Indeed, ZipRecruiter) are excluded because
      they repost the same ads and double-count companies and skills. Adapt this
      list to the boards present in your dataset.
    columns:
      - name: job_id
        description: "Posting identifier from the source site."
      - name: role
        description: "One of data_engineer, data_analyst, data_scientist, or null."
```

Rebuild the branch:

```bash
uv run dbt run --select postings+
```

`top_skills` reads the skills source directly, so this filter does not affect it. If skills should also exclude job-board postings, join skills to `postings` in a later model. Either way, write the reason in YAML so the next person does not undo it by accident.
:::

Next, you will generate the documentation site and see the DAG these YAML files and `ref()` calls have been building all along.
