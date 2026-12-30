You edit dbt locally; the SQL runs in Databricks. This chapter connects the two without putting credentials in the repository.

## Start the Auditor repository

Use a new repository so Project 2 has a clean history. The course repo can serve as a starting point, or you can create your own:

```bash
mkdir auditor
cd auditor
git init
uv init
uv add dbt-databricks
uv run dbt init auditor
cd auditor
```

`uv add dbt-databricks` installs dbt Core with the Databricks adapter. `dbt init auditor` creates the project folder. When it asks for connection details, you can skip entering the token interactively: you will write the profile by hand so secrets come from environment variables.

## Create a Databricks token and find your connection values

In Databricks, open your user settings and create a personal access token for development. Copy it once; you usually cannot view it again.

You also need:

- **Host:** the workspace URL without `https://`, for example `dbc-12345678-abcd.cloud.databricks.com`.
- **HTTP path:** from your SQL warehouse's connection details, for example `/sql/1.0/warehouses/abc123`.
- **Catalog names:** the dev and prod catalogs you created in the last chapter.

## Store secrets in `.env`

Inside the dbt project folder (the one with `dbt_project.yml`), create `.env`:

```dotenv
DBT_HOST=dbc-xxxxxxxx.cloud.databricks.com
DBT_HTTP_PATH=/sql/1.0/warehouses/xxxxxxxx
DBT_TOKEN=dapiXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
DBT_DEV_CATALOG=auditor_dev
DBT_PROD_CATALOG=auditor_prod
```

Make sure `.env` is in `.gitignore`, then commit a `.env.example` with the same keys and empty values so a teammate knows what to provide:

```dotenv
DBT_HOST=
DBT_HTTP_PATH=
DBT_TOKEN=
DBT_DEV_CATALOG=
DBT_PROD_CATALOG=
```

dbt does not read `.env` by itself. Tell uv to load it for each command:

```bash
uv run --env-file .env dbt debug
```

You can also export the variables into your shell, but the `--env-file` flag keeps every command explicit.

## Write the Databricks profile

Add the `auditor` profile to `~/.dbt/profiles.yml`:

```yaml
auditor:
  target: dev
  outputs:
    dev:
      type: databricks
      catalog: "{{ env_var('DBT_DEV_CATALOG') }}"
      schema: default
      host: "{{ env_var('DBT_HOST') }}"
      http_path: "{{ env_var('DBT_HTTP_PATH') }}"
      token: "{{ env_var('DBT_TOKEN') }}"
      threads: 4
    prod:
      type: databricks
      catalog: "{{ env_var('DBT_PROD_CATALOG') }}"
      schema: default
      host: "{{ env_var('DBT_HOST') }}"
      http_path: "{{ env_var('DBT_HTTP_PATH') }}"
      token: "{{ env_var('DBT_TOKEN') }}"
      threads: 4
```

`env_var('NAME')` reads from the environment. If a variable is missing, dbt fails with a clear error instead of connecting to the wrong place.

Both targets share the same host and token, but write to different catalogs. When you add folder-level schema configs later, staging models can land in `<catalog>.staging`, intermediate models in `<catalog>.intermediate`, and marts in `<catalog>.marts` without changing the profile.

> A personal access token is a password. Never paste it into a model, a YAML file, a notebook, or a chat. If a token leaks, revoke it in Databricks and create a new one.

## Test the connection

From the project folder, run:

```bash
uv run --env-file .env dbt debug
```

The profile check confirms dbt found `auditor`. The connection check runs a simple query against the SQL warehouse. You want the last line to confirm that all checks passed.

Then build the sample model that `dbt init` created:

```bash
uv run --env-file .env dbt run
```

Open the Catalog browser in Databricks, pick your dev catalog, and find the `default` schema with the sample objects. Delete the sample model folder and its YAML once you have confirmed the connection, so the first real build starts clean.

## Optional: query Databricks from VS Code

The official Databricks extension and SQLTools extensions let you browse tables and run queries next to your models. This is optional, but useful for inspecting raw data without switching browser tabs.

For SQLTools, install the SQLTools and Databricks driver extensions, create a connection using the same host, HTTP path, and token, and set the default catalog to your dev catalog. Keep tokens in the extension's secret store or environment, not in a committed settings file.

## Commit the setup

Before your first commit, confirm what Git sees:

```bash
git status
```

You should see project files and `.env.example`, never `.env`. Then commit:

```bash
git add .
git commit -m "Scaffold Auditor dbt project with Databricks adapter"
```

Push to a new GitHub repository when ready. In the final chapter, Databricks Jobs will run this project from Git with production credentials supplied by the job environment, not by your laptop's `.env`.

## Setup checklist

- [ ] `uv run --env-file .env dbt debug` passes.
- [ ] The sample model builds into the dev catalog.
- [ ] `.env` is ignored by Git and `.env.example` is committed.
- [ ] The Databricks token used for development can be revoked without breaking another project.

You now have an empty project wired to a real warehouse. Next, you give it structure: sources, layers, and two cleaned staging models.
