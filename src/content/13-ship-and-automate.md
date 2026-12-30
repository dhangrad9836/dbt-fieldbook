A pipeline on your laptop is a draft. Project 1 becomes real when the code lives on GitHub, a production target builds a fresh database, and a scheduled workflow proves the build works without you.

## The goal of Project 1

By the end of this chapter, four things should be true:

1. Your `dbt-explorer` repository is on GitHub.
2. `dbt build --target prod` creates a separate production database from the command line.
3. A GitHub Actions workflow runs the build on every push and on a schedule.
4. You can get the production output out of the workflow and query it.

## Push the repo to GitHub

Create a new empty repository on GitHub. Do not add a README, `.gitignore`, or license on the website; your local repo already has files, and an initial remote commit creates a merge conflict you do not need.

From your local repo:

```bash
git status
git branch -M main
git remote add origin https://github.com/<your-username>/dbt-explorer.git
git push -u origin main
```

If you cloned a course template, check `git remote -v` first. Change the remote to your own repository before you push.

Never commit `.env`, `profiles.yml`, tokens, or database files. The repo should contain project files and seeds, not your machine or your credentials.

## Add a production target

Open `~/.dbt/profiles.yml` and add a `prod` output beneath the same profile:

```yaml
explorer:
  target: dev
  outputs:
    dev:
      type: duckdb
      path: dev.duckdb
      threads: 4
    prod:
      type: duckdb
      path: prod.duckdb
      threads: 4
```

Run the build against production from your local machine:

```bash
uv run dbt build --target prod
```

You now have two database files: `dev.duckdb` for experiments and `prod.duckdb` for the clean, full build. This mirrors how teams separate development and production schemas. In Project 2, the two targets point to different Databricks catalogs instead of two local files.

## Automate the build with GitHub Actions

GitHub Actions runs a workflow on a fresh machine. That machine does not have your `~/.dbt/profiles.yml`, so the workflow writes one before running dbt.

Create `.github/workflows/dbt_build.yml` in the repo:

```yaml
name: dbt build

on:
  push:
    branches: [main]
  schedule:
    - cron: '0 6 * * *'
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.12'

      - name: Install uv
        uses: astral-sh/setup-uv@v5
        with:
          enable-cache: true

      - name: Install dependencies
        run: uv sync

      - name: Write dbt profile
        run: |
          mkdir -p ~/.dbt
          cat > ~/.dbt/profiles.yml <<'EOF'
          explorer:
            target: prod
            outputs:
              prod:
                type: duckdb
                path: prod.duckdb
                threads: 4
          EOF

      - name: Build and test
        run: uv run dbt build --target prod

      - name: Upload production database
        uses: actions/upload-artifact@v4
        with:
          name: prod-duckdb
          path: prod.duckdb
          retention-days: 14
```

A few details make the difference between a workflow that works and one that fails on the first push:

- **Run `uv sync`, not `pip install`.** It installs the exact versions from `uv.lock`. Commit `uv.lock` and `pyproject.toml`.
- **Write the profile inside the workflow.** The project key (`explorer`) must match `dbt_project.yml`.
- **Use single-quoted `'EOF'`.** Without quotes, the shell expands `$` and other characters inside the profile.
- **Use `workflow_dispatch`.** It adds a manual "Run workflow" button so you can test without making a commit.

Commit, push, and open the **Actions** tab in GitHub. Click the latest run and expand **Build and test**. You should see dbt list each model and test with `OK` or `PASS`.

## Query the production build

A GitHub-hosted runner throws away its filesystem after the job. The uploaded `prod-duckdb` artifact is how the database leaves the run.

Download the artifact from the workflow run summary, unzip it, then open it:

```bash
duckdb prod.duckdb
```

```sql
select * from role_scorecard order by postings desc;
select * from top_skills limit 10;
select * from top_companies order by posting_count desc limit 5;
```

That gives you a real production artifact, but it is a snapshot from one run. The course's **Query It Live** lesson demonstrates querying results through a hosted option. The exact provider may change; the principle stays the same: point the `prod` output at a persistent warehouse, keep credentials in GitHub Actions secrets, and query from that warehouse's SQL editor. With DuckDB, the artifact is the simplest portable path. With Databricks in Project 2, the production catalog is the live query layer.

> **Supporter dataset (Project 1).** The course offers an optional supporter dataset for Project 1. If you have it, swap the CSV files in `seeds/`, keep the same table names, and rerun `dbt seed` and `dbt build`. Every step in this book works without it.

## Practice: verify the production target

Before you move on, prove that the production build is separate and healthy.

:::practice P1.1 | Run and inspect the production build | core
Run the full build against the `prod` target. Use the DuckDB CLI to confirm that `prod.duckdb` exists and that `role_scorecard` has rows. Then confirm that your GitHub Actions workflow has a green run.

### Solution
Locally:

```bash
uv run dbt build --target prod
duckdb prod.duckdb -c "select role, postings, median_salary, remote_share from role_scorecard order by postings desc;"
```

Then push and check GitHub:

```bash
git add .
git commit -m "Add production target and GitHub Actions build"
git push
```

Open the repository's **Actions** tab. The `dbt build` run should finish green. If it fails, open the failing step:

- `dbt not found` or `uv sync` failure: check that `pyproject.toml` and `uv.lock` are committed.
- Profile or connection error: check the project key and indentation in the workflow's profile.
- A test failure: run `uv run dbt build --target prod` locally to see the failing test query. Fix the model, not the workflow.
:::

Project 1 builds and ships on every push. Next, make it easy to find, understand, and share.
