The Auditor builds from your laptop and passes its tests. Production means it builds without your laptop at all, on a schedule, in a separate catalog, with credentials that never live in Git.

This chapter turns the project into a scheduled Databricks Job.

## What "shipped" means for Project 2

Four outcomes:

1. The Auditor repository is on GitHub with a clean history and no secrets.
2. `dbt build --target prod` passes against the production catalog.
3. A Databricks Job runs the production build on a schedule.
4. A failed run is visible in job history, and you know where to look first.

The course's Project 2 milestone is a **production cloud pipeline**, not just a pile of models. Orchestration is what makes it production.

## Push the Auditor to GitHub

Create an empty repository on GitHub, then connect it from the repo root:

```bash
git status
git branch -M main
git remote add origin https://github.com/<your-username>/auditor.git
git push -u origin main
```

If you already set a remote from a course template, check `git remote -v` and point it at your own repo.

Before you push, verify that Git is not tracking secrets or local state:

```bash
git ls-files | grep -E '(^|/)\.env$|profiles\.yml|\.duckdb$'
```

The command should print nothing. If `.env` was ever committed, remove it from the index and rotate the token. Deleting the file in a new commit does not erase it from history.

## Check the production target locally

From the dbt project folder:

```bash
uv run --env-file .env dbt build --target prod
uv run --env-file .env dbt docs generate --target prod
```

The `prod` target reads `DBT_PROD_CATALOG` and writes every layer to `auditor_prod`: raw stays where it is, while `staging`, `intermediate`, `marts`, `snapshots`, and `seeds` are written under the prod catalog. The dev catalog is untouched.

If a model or test fails only in prod, compare the source row counts between catalogs. A common cause is loading new data into dev but not prod, or the reverse.

## Create the Databricks Job

The Databricks Jobs UI changes from time to time, so focus on the values a job needs rather than exact button labels:

1. Open **Jobs & Pipelines** and create a new job.
2. Add a task that runs the Auditor. Use the **dbt** task type if your workspace offers it. Otherwise use a Python or shell task that installs dbt and runs the same commands.
3. Point the task at your Git repository and the `main` branch.
4. Set the dbt project directory to the folder that contains `dbt_project.yml`.
5. Choose a SQL warehouse for compute.
6. Use these commands, in order:

```text
dbt deps
dbt build --target prod
```

7. Add a schedule. For a learner portfolio, a daily or weekly run is plenty. Use the same time zone you use for your scrape timestamps.
8. Save and run the job once manually. Then inspect the task output and confirm that models and tests passed.

If the dbt task asks for connection details, supply the prod catalog and warehouse from job configuration or secret-backed environment variables. Do not upload your laptop's `~/.dbt` folder or `.env` file to the workspace.

> Databricks does not read your local `.env`. The scheduled job needs its own environment: task parameters, job environment variables, or a secret scope. If you use a personal access token, store it as a Databricks secret and reference it from the task; better still, use a service principal or OAuth for shared production jobs. The principle is the same as in GitHub Actions: secrets stay in the platform's secret store, not in code.

If your workspace does not offer a dbt task type, a shell task can do the same work. Clone the repo into the job's workspace, install uv, generate a prod-only `profiles.yml` from secret values, then run `uv sync` and `uv run dbt build --target prod`. The commands match the GitHub Actions workflow from Project 1; only the runner changes.

## Read a failed job run

When a scheduled run fails, check in this order:

1. **Did the job start?** A cluster or warehouse problem fails before dbt runs a single model.
2. **Which step failed?** `dbt deps`, connection, or build.
3. **Which dbt resource failed?** Models show `ERROR`; data tests show `FAIL`. The resource name tells you where to look.
4. **Is it a data problem or a code problem?** A test that passed yesterday and fails today usually means the data changed. A model error after a merge usually means the code or source schema changed.
5. **Can you reproduce it in dev?** Run the same selector against dev. If it passes locally and fails in prod, compare catalogs and recent changes.

A production job without alerting is a silent job. Turn on notifications for failed runs in the job settings, or connect the run status to your team's alerting tool.

> **Supporter dataset (Project 2).** The course offers an optional supporter dataset for Project 2. If you use it, land its files in both catalogs, update the source declarations if table names differ, and rerun the job. The standard dataset is enough for every practice in this book.

## Orchestration checklist

- [ ] The repository is pushed to GitHub with no secrets in tracked files.
- [ ] `dbt build --target prod` passes locally.
- [ ] The Databricks Job runs the prod target, not dev.
- [ ] A schedule is enabled, or you have made a deliberate choice to run manually.
- [ ] Failed runs notify you or appear in a channel you check.
- [ ] The job run history shows at least one green run.

## Practice: ship the Auditor

:::practice P2.1 | Run the Auditor as a Databricks Job | core
Push the repository. Create a Databricks Job that runs `dbt deps` and `dbt build --target prod` against your production catalog. Trigger one manual run and confirm that the models and tests succeed and that the schedule is on.

### Solution
First prove the exact build locally:

```bash
uv run --env-file .env dbt build --target prod
git status
git add .
git commit -m "Prepare Auditor for production orchestration"
git push
```

Then create the job with the steps from this chapter. After the manual run, open the run output and look for lines with `OK` for models and `PASS` for tests. In Databricks, query the production catalog to confirm the output exists there, not in dev:

```sql
select count(*) as days
from auditor_prod.marts.fct_daily_scrapes;
```

If the job passes but the table is empty, check which catalog the profile used. Most "it ran but I see nothing" issues are a target or catalog mistake, not a dbt logic mistake. If a test fails, read the failing resource name, run that selector in dev, and fix the cause before rerunning the job.
:::

The Auditor is built, tested, and scheduled. The last chapter is about helping other people see what you built, and deciding what to learn next.
