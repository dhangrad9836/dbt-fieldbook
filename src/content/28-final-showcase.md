A finished pipeline is worth more when someone else can understand it. This last chapter gives the Auditor a public face: a README, a docs site, and a short story about the decisions behind it.

It also gives you a place to pause and look back at how far you have come.

## Write the Auditor README

Use the same four questions from Project 1, adapted for a cloud project:

1. **What is this?** A dbt project on Databricks that audits months of scraped data job postings.
2. **What does it build?** Layered models, a star schema, tests, snapshots of changing terms, and incremental daily scrape facts.
3. **How do I run it?** Setup, environment variables, build, docs, and how the scheduled job runs.
4. **What decisions shaped it?** Grain, exclusions, salary conversion assumptions, caveats, and what you would improve.

A skeleton:

```markdown
# Auditor: dbt Pipeline for the Data Job Market

A Databricks dbt project that audits scraped data job postings across months of scrapes.
It turns raw postings and skills into tested facts, dimensions, and skill-demand marts.

## Architecture

- **Staging** (`stg_`): one source, cleaned and typed. One row per job per scrape day.
- **Intermediate** (`int_`): latest job attributes, role classification, enriched postings.
- **Marts** (`fct_`, `dim_`, `bridge_`): star schema plus `fct_daily_scrapes`.
- **Snapshots**: `terms_snapshot` tracks how definitions change over time.
- **Seeds**: job-board lookup and term seeds.

## Run it locally

```bash
uv sync
cp .env.example .env        # add host, HTTP path, token, catalogs
uv run --env-file .env dbt debug
uv run --env-file .env dbt build
uv run --env-file .env dbt docs serve
```

## Production

A Databricks Job runs `dbt deps` and `dbt build --target prod` against the production catalog on a schedule.

## Design notes

- Grain: `stg_postings` is one row per job per scrape day; `dim_jobs` is one row per job.
- Skills are many-to-many, so they live in a bridge table.
- Salary estimates are annualized with explicit assumptions in `macros/parse_salary.sql`.
- Unit tests cover staging filters; singular tests guard bridge uniqueness and thin scrape days.
- Job-board aggregators are mapped in `seeds/job_boards.csv` and can be excluded by policy.

## What I would do next

- Add source freshness checks for raw tables.
- Add a CI job that runs only modified models on pull requests.
- Document exposures for dashboards that read the marts.
```

Leave out your token, hostname if you prefer, and any private catalog names. Include the public docs link once it exists.

## Publish docs to GitHub Pages

You can reuse the Project 1 pattern with the Databricks profile. Add `.github/workflows/pages.yml` to the Auditor repository:

```yaml
name: Deploy Auditor docs

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    env:
      DBT_HOST: ${{ secrets.DBT_HOST }}
      DBT_HTTP_PATH: ${{ secrets.DBT_HTTP_PATH }}
      DBT_TOKEN: ${{ secrets.DBT_TOKEN }}
      DBT_DEV_CATALOG: ${{ secrets.DBT_DEV_CATALOG }}
      DBT_PROD_CATALOG: ${{ secrets.DBT_PROD_CATALOG }}
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'

      - uses: astral-sh/setup-uv@v5
        with:
          enable-cache: true

      - name: Install dependencies
        run: uv sync

      - name: Write dbt profile
        run: |
          mkdir -p ~/.dbt
          cat > ~/.dbt/profiles.yml <<'EOF'
          auditor:
            target: prod
            outputs:
              prod:
                type: databricks
                catalog: "{{ env_var('DBT_PROD_CATALOG') }}"
                schema: default
                host: "{{ env_var('DBT_HOST') }}"
                http_path: "{{ env_var('DBT_HTTP_PATH') }}"
                token: "{{ env_var('DBT_TOKEN') }}"
                threads: 4
          EOF

      - name: Generate docs from production metadata
        run: |
          uv run dbt deps
          uv run dbt docs generate --target prod

      - uses: actions/configure-pages@v5

      - uses: actions/upload-pages-artifact@v3
        with:
          path: target

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - uses: actions/deploy-pages@v4
        id: deployment
```

Add the five values as repository secrets under **Settings → Secrets and variables → Actions**. Then set **Settings → Pages → Source** to **GitHub Actions** and push.

Two cautions:

- **Use a read-only or dedicated token for docs.** The workflow needs to read metadata, not write data. A token with the least privilege it needs is enough.
- **The docs site is public.** Generated docs contain model names, column descriptions, compiled SQL, and lineage. Do not put sensitive table names, internal URLs, or credentials in descriptions.

## Share what you learned

A short write-up can live on LinkedIn, your personal site, or a portfolio README. Structure beats adjectives:

- **The problem:** job postings repeat across scrapes, skills are many-to-many, and pay is inconsistent.
- **What you built:** a layered dbt project on Databricks with tests, snapshots, an incremental model, and a scheduled Job.
- **One decision you are proud of:** for example, testing that every job has at least one skill in the bridge, or using unit tests for staging filters.
- **One caveat you documented:** salary assumptions, job-board exclusions, or missing pay periods.
- **Links:** repo, docs, and a screenshot of the lineage graph if you have one.

Specificity is what makes a project memorable. "I built a dbt project" is a label. "I modeled job-skill pairs through a bridge table and caught duplicate pairs with a singular test" is a story.

## What to learn next

You now know the core of dbt. Choose the next topic based on the problem you want to solve:

| Topic | Why it matters |
| --- | --- |
| **Source freshness** | Warn when raw tables stop updating before dbt runs. |
| **CI and Slim CI** | Test pull requests on only the modified models and their children. |
| **Model contracts and access** | Enforce column types and control who can ref which models. |
| **Exposures** | Document dashboards and notebooks that depend on your marts so lineage includes consumers. |
| **Advanced incremental strategies** | Partition overwrite, replace_where, and performance tuning for larger tables. |
| **Orchestration patterns** | Airflow, Dagster, or Databricks Workflows for multi-project dependencies, retries, and alerts. |
| **Data quality and observability** | Freshness, volume, and schema monitoring beyond dbt's built-in tests. |
| **dbt Mesh and governance** | Owning models across teams with clear public interfaces. |

Pick one. Build a small improvement in the Auditor. Write down what changed. That loop, not a longer list of course videos, is how the skills stick.

## End-of-course check-in

The course closes with a final survey. Before you click through it, run your own check-in:

- [ ] I can explain `ref()`, `source()`, `dbt build`, `dbt docs generate`, and `dbt snapshot` in plain language.
- [ ] I have a Project 1 repo that builds locally and on GitHub Actions.
- [ ] I have an Auditor repo on GitHub with tests, snapshots, an incremental model, and a Databricks Job.
- [ ] I can debug a failing test from its printed SQL.
- [ ] I can name at least three design decisions I made and why.
- [ ] I have written a README that a stranger could follow.

If any box is empty, you do not need to start over. Go back to that chapter, fix the one gap, and update the repo.

## Practice: finish the showcase

:::practice P2.2 | Write the README and share the Auditor | core
Write the Auditor README using the four questions. Publish the docs site from production metadata. Then write a short post or portfolio entry with the problem, what you built, one decision, and one caveat.

### Solution
Use the README skeleton and Pages workflow in this chapter. Verify locally before pushing:

```bash
uv run --env-file .env dbt build --target prod
uv run --env-file .env dbt docs generate --target prod
git status
```

Make sure `.env` and `target/` are not staged. Add repository secrets, set Pages to **GitHub Actions**, push, and open the deployed URL. Click `role_scorecard`, `fct_daily_scrapes`, and `terms_snapshot` to confirm that descriptions and lineage appear.

Then write three short paragraphs. Use one concrete number from your data if you can, such as the number of re-scraped jobs or the share of postings with pay information. End with one question you still want to answer. A good portfolio piece shows how you think, not just what you finished.

When that is done, the course is complete. You have two working dbt projects, a repeatable debugging loop, and a map of what to learn next.
:::

You made it. The field book ends here; the projects you build next do not.
