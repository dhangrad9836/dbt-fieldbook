A dbt project is a folder with a contract. Once you know the contract, the commands stop feeling magical.

In this chapter you install dbt with the DuckDB adapter, create the Explorer project, connect it to a local database file, and run your first build.

## Create the project

From the repo folder, add the adapter with uv and initialize dbt:

```bash
uv init
uv add dbt-duckdb
uv run dbt --version
uv run dbt init explorer
```

`uv add dbt-duckdb` installs dbt Core together with the DuckDB adapter and records both in `pyproject.toml`. `dbt init` asks for a project name, an adapter, and connection details. Accept the DuckDB option. When it finishes, you have a folder named `explorer/` containing `dbt_project.yml`.

Move into that folder before running project commands:

```bash
cd explorer
uv run dbt debug
```

`dbt debug` is the first command to run when something feels wrong. It checks that dbt can read the project, find the profile, and connect to the warehouse.

## The anatomy of a dbt project

```text
explorer/
├── dbt_project.yml      # project settings and default model configs
├── models/              # your SQL models, usually grouped in subfolders
├── seeds/               # CSV files loaded into the warehouse
├── snapshots/           # history tables for changing data
├── macros/              # reusable Jinja functions
├── tests/               # singular and custom generic tests
├── analyses/            # SQL dbt compiles but does not materialize
├── target/              # generated files, compiled SQL, docs (not in Git)
└── logs/                # run logs (not in Git)
```

`dbt_project.yml` is the project's control panel. Early on it contains little more than the name, profile name, folder paths, and default materialization:

```yaml
name: 'explorer'
version: '1.0.0'
config-version: 2

profile: 'explorer'

model-paths: ["models"]
seed-paths: ["seeds"]
test-paths: ["tests"]
snapshot-paths: ["snapshots"]
macro-paths: ["macros"]
analysis-paths: ["analyses"]

clean-targets:
  - "target"
  - "dbt_packages"

models:
  explorer:
    +materialized: view
```

The `profile` value points to a block in `profiles.yml`. That file lives outside the project, in `~/.dbt/profiles.yml` (on Windows, `C:\Users\<you>\.dbt\profiles.yml`).

## Connect with profiles.yml

Open your `profiles.yml` and add a profile that matches the project name:

```yaml
explorer:
  target: dev
  outputs:
    dev:
      type: duckdb
      path: dev.duckdb
      threads: 4
```

- The top-level key, `explorer`, matches `profile: 'explorer'` in `dbt_project.yml`.
- `target: dev` selects the `dev` output.
- `type: duckdb` selects the adapter.
- `path: dev.duckdb` creates a single database file relative to the directory where you run dbt.
- `threads: 4` lets dbt run up to four independent paths in parallel.

Because the profile is outside the repo, credentials and machine-specific paths never reach Git. That design becomes important when you add a Databricks token in Project 2.

> A relative `path` in a DuckDB profile is resolved from the directory where you run dbt. Run commands from the folder that contains `dbt_project.yml`, and the database file stays next to your project.

## The commands you will use every day

| Command | What it does |
| --- | --- |
| `dbt debug` | Checks the project, profile, and connection |
| `dbt deps` | Installs packages from `packages.yml` |
| `dbt seed` | Loads CSV files from `seeds/` as tables |
| `dbt run` | Executes models and materializes views or tables |
| `dbt test` | Runs data tests against the built relations |
| `dbt build` | Runs seeds, snapshots, models, and tests in DAG order |
| `dbt compile` | Writes compiled SQL to `target/` without running it |
| `dbt show` | Runs a query against the warehouse and previews the result |
| `dbt clean` | Removes `target/` and `dbt_packages/` |

During development, `dbt run` and `dbt test` give you tighter feedback. Before you ship, `dbt build` is the safer habit because it stops downstream models when an upstream test fails.

## Compile, clean, and peek

`dbt compile` resolves Jinja and writes the final SQL to `target/compiled/`. Open a compiled model when you want to see exactly what dbt sends to the warehouse.

`dbt clean` deletes generated artifacts (and installed packages). It is safe: your SQL models, seeds, and database file are not in `target/`. If you deleted `dbt_packages` with `clean`, run `dbt deps` before the next build.

`dbt show` runs a query and prints a small preview. Use it to inspect a model without writing a separate SQL client query:

```bash
uv run dbt show --select postings --limit 5
uv run dbt show --inline "select 1 as ready"
```

## Teardown and starting clean

When a run behaves strangely, clean the artifacts first:

```bash
uv run dbt clean
uv run dbt deps
uv run dbt build
```

To remove the project environment completely, delete `.venv` and the DuckDB file, then recreate them. Never delete the folder that contains your source files. A full teardown should be deliberate, not a panic move.

## Try it: set up Explorer

These seven tasks follow the course's practice set. Work inside a new empty repo folder. If you already cloned the course repo, adapt the folder names.

:::practice 1.02.1 | Set Up the Explorer Repo | warmup
Create a new folder for Project 1, initialize Git inside it, and prove that Git is tracking the folder.

### Solution
```bash
mkdir dbt-explorer
cd dbt-explorer
git init
git status
```

If you are using the course's GitHub template, choose **Use this template**, clone your copy, then run `cd dbt-explorer` and `git status`.
:::

:::practice 1.02.2 | Install dbt & Create the Project | warmup
Inside the repo, start a uv project, add the DuckDB adapter, verify dbt is installed, and initialize a project called `explorer`.

### Solution
```bash
uv init
uv add dbt-duckdb
uv run dbt --version
uv run dbt init explorer
cd explorer
```

When `dbt init` asks which adapter to use, choose DuckDB. If it asks for a database path, accept `dev.duckdb`.
:::

:::practice 1.02.3 | Connect Project to DuckDB | core
Add a `dev` output for the `explorer` profile in `~/.dbt/profiles.yml`. Then confirm the connection with `dbt debug`.

### Solution
Add this block to `profiles.yml`:

```yaml
explorer:
  target: dev
  outputs:
    dev:
      type: duckdb
      path: dev.duckdb
      threads: 4
```

From the folder with `dbt_project.yml`, run:

```bash
uv run dbt debug
```

You want the final line to say that all checks passed and the connection was tested successfully.
:::

:::practice 1.02.4 | Seed, Run, & Test | warmup
Load the project's CSV seeds, build the models, and run the tests. Then note the order in which those three actions happened.

### Solution
```bash
uv run dbt seed
uv run dbt run
uv run dbt test
```

If your version of the repo has seeds, models, and tests, all three commands should finish without errors. The one-command equivalent is:

```bash
uv run dbt build
```

`build` is usually better because dbt runs resources in dependency order and stops downstream work when a test fails.
:::

:::practice 1.02.5 | Find DuckDB File Limits | core
Open your local `dev.duckdb` from the CLI. List the settings that control memory, threads, and temporary storage, and show the size of the database file.

### Solution
```bash
duckdb dev.duckdb -c "select name, value from duckdb_settings() where name ilike '%memory%' or name ilike '%thread%' or name ilike '%temp_directory%';"
duckdb dev.duckdb -c "pragma database_size;"
```

The first query shows current limits such as `memory_limit`, `threads`, and `max_temp_directory_size`. The second prints the database size and block information. On a laptop dataset you are unlikely to hit these limits, but this is how you check before a larger run.
:::

:::practice 1.02.6 | Clean, Compile, & Show | core
Delete generated artifacts, compile the project without running it, and preview a one-row query using `dbt show`.

### Solution
```bash
uv run dbt clean
uv run dbt compile
ls target/compiled
uv run dbt show --inline "select 1 as ready"
```

`clean` removes `target/` and `dbt_packages/`. `compile` recreates the compiled SQL. `show` opens a connection and returns a single row with the column `ready`.
:::

:::practice 1.02.7 | Setup Empty dbt Project Folder | core
Create a second dbt project called `analytics` inside the same repo, without touching the Explorer models. Confirm that it can connect.

### Solution
From the repo root (where `pyproject.toml` lives):

```bash
uv run dbt init analytics
cd analytics
uv run dbt debug
```

Choose DuckDB if prompted. If `dbt init` does not create a profile for `analytics`, add an `analytics` block to `profiles.yml` with its own DuckDB file:

```yaml
analytics:
  target: dev
  outputs:
    dev:
      type: duckdb
      path: analytics.duckdb
      threads: 4
```

The important idea: a new project needs its own project folder and its own profile block.
:::

You now have a working local warehouse and a repeatable command loop. Next, you write your first models.
