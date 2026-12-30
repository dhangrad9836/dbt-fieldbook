Two features make a dbt project easier to hand over: generated documentation and the DAG. Both come from the work you have already done. You do not write them by hand.

## Generate the docs site

From the project folder, run:

```bash
uv run dbt docs generate
```

dbt reads your models, YAML descriptions, sources, tests, and compiled SQL, then writes a small static website into `target/`. To view it locally:

```bash
uv run dbt docs serve
```

Open the URL printed in the terminal, usually `http://localhost:8080`. Stop the server with `Ctrl` + `C`.

The site has three things worth knowing:

- **Every model has a page.** It shows the description, columns, compiled SQL, and upstream and downstream dependencies.
- **The catalog shows columns from the warehouse.** This is why you generate docs after running models. If a model exists in YAML but not in the warehouse, its column list may be incomplete.
- **Sources appear too.** Your `raw.job_postings` and `raw.job_skills` tables sit at the start of the lineage graph.

Run `dbt docs generate` again after you edit a description. The docs site is a snapshot, not a live view. If the old page keeps appearing, stop `dbt docs serve`, regenerate, and start it again.

## Read the DAG

Open the lineage view in the docs site. You should see a graph like this:

```text
raw.job_postings ──▶ postings ──▶ top_companies
                              ├──▶ salary_posts ──┐
                              └──▶ remote_by_role ─┼──▶ role_scorecard
                                                   │
raw.job_skills ─────▶ top_skills                    │
                                                    └── (postings also feeds role_scorecard)
```

The DAG is not decoration. It answers practical questions:

- If I change `postings`, which models do I need to rebuild?
- Which raw tables feed `role_scorecard`?
- Which models can run in parallel?

dbt builds the graph from `ref()` and `source()` calls. If you hardcode a table name, the edge disappears, and so does the ordering guarantee.

## One model, several refs

Create `models/role_scorecard.sql` to combine three models into one role-level summary:

```sql
with posting_counts as (
    select
        role,
        count(*) as postings
    from {{ ref('postings') }}
    where role is not null
    group by role
),

salaries as (
    select
        role,
        round(median(salary_year_avg), 0) as median_salary
    from {{ ref('salary_posts') }}
    where role is not null
    group by role
),

remote as (
    select
        role,
        remote_share
    from {{ ref('remote_by_role') }}
)

select
    p.role,
    p.postings,
    s.median_salary,
    r.remote_share
from posting_counts p
left join salaries s on p.role = s.role
left join remote r on p.role = r.role
order by p.postings desc
```

The model has three incoming edges: `postings`, `salary_posts`, and `remote_by_role`. Each CTE contributes a different measure at the same grain: one row per role. This is a pattern you will reuse in the advanced project. The grain of the final select must match across all joined CTEs.

`median(salary_year_avg)` is an aggregate in DuckDB and Databricks SQL. If your warehouse does not have `median`, use `percentile_approx(salary_year_avg, 0.5)` or compute it with a window function.

Run the model and preview it:

```bash
uv run dbt run --select role_scorecard
uv run dbt show --select role_scorecard
```

Regenerate docs and open `role_scorecard` in the lineage view. You should see all three parents.

## The dbt extension in VS Code

The official dbt extension brings parts of the dbt workflow into the editor. Install it from the VS Code Extensions panel by searching for **dbt** and choosing the extension published by dbt Labs.

The exact labels move between releases, but the core actions are stable:

- **Preview** runs the model you are editing and shows a sample of rows in a panel.
- **Compile** shows the SQL after Jinja is rendered, so you can inspect what dbt will send to the warehouse.
- **Lineage** opens a DAG view. Click a model to see its parents and children, then open any node to jump to the file.

If the extension cannot find dbt, point it at your project environment. With uv, that usually means setting the dbt executable to `uv` with `run dbt` as arguments, or exposing the project's `.venv` so the extension can find the `dbt` binary. The extension is a convenience: everything it does can also be done with the CLI.

## Practice lab

These tasks follow the Docs & the DAG chapter of the course. If your editor shows slightly different button labels, use the Command Palette (`Ctrl` + `Shift` + `P` on Windows/Linux, `Cmd` + `Shift` + `P` on macOS) and search for `dbt`.

:::practice 1.06.1 | Generate & Serve Docs | warmup
Generate the documentation site and serve it locally. Open it in a browser and find `top_skills` and the `raw` source.

### Solution
```bash
uv run dbt docs generate
uv run dbt docs serve
```

Open the URL printed by dbt. In the left sidebar, look under **Models** for `top_skills` and under **Sources** for `raw`. Click `top_skills` and open the **Lineage** view to see the source feeding it.

If no models appear, generate docs again after running `uv run dbt build`. Stop the server with `Ctrl` + `C`.
:::

:::practice 1.06.2 | Create role_scorecard from Three Models | warmup
Create `models/role_scorecard.sql` that joins posting counts, median salary, and remote share by role. It must use `postings`, `salary_posts`, and `remote_by_role`. Build it and inspect the result.

### Solution
Make sure `salary_posts` includes the `role` column from `postings`. Then create:

```sql
with posting_counts as (
    select
        role,
        count(*) as postings
    from {{ ref('postings') }}
    where role is not null
    group by role
),

salaries as (
    select
        role,
        round(median(salary_year_avg), 0) as median_salary
    from {{ ref('salary_posts') }}
    where role is not null
    group by role
),

remote as (
    select
        role,
        remote_share
    from {{ ref('remote_by_role') }}
)

select
    p.role,
    p.postings,
    s.median_salary,
    r.remote_share
from posting_counts p
left join salaries s on p.role = s.role
left join remote r on p.role = r.role
order by p.postings desc
```

```bash
uv run dbt run --select role_scorecard
uv run dbt show --select role_scorecard
```

Use a left join from the posting counts so a role with no salary rows still appears, with `NULL` for `median_salary`.
:::

:::practice 1.06.3 | Regenerate Docs After an Edit | core
Add a sentence to the description of `role_scorecard` in `models/_models.yml`. Regenerate the docs and confirm the new description appears.

### Solution
Add the description:

```yaml
  - name: role_scorecard
    description: "One row per data role with posting count, median yearly salary, and remote share."
```

Then:

```bash
uv run dbt docs generate
```

Refresh the docs page. If you are still running an old `dbt docs serve`, stop it with `Ctrl` + `C`, then start it again. The site reads the generated files from `target/`, so it must be regenerated after every metadata or model change.
:::

:::practice 1.06.4 | Preview & Compile in dbt Extension | core
Open `top_skills.sql` in VS Code. Use the dbt extension to preview the model and view its compiled SQL. What does `source('raw', 'job_skills')` become in the compiled output?

### Solution
1. Open `top_skills.sql`.
2. Run the extension's **Preview** action. You should see the top skills and their posting counts.
3. Run **Compile** and open the compiled SQL for the model. Look for the fully qualified table name dbt generated.

In the compiled SQL, `{{ source('raw', 'job_skills') }}` is replaced by dbt with the resolved relation, something like `"dev"."main"."raw_job_skills"` in DuckDB. The exact quoting and schema depend on your target.

Previews can fail while your warehouse is not running or your profile is wrong. If preview fails, run `uv run dbt debug` and fix the connection first.
:::

:::practice 1.06.5 | Navigate Models in dbt Extension | core
Open the extension's lineage view for `role_scorecard`. Identify its three upstream models, then follow `postings` upstream to its source. Open `remote_by_role.sql` from the graph.

### Solution
Open the extension's lineage panel (or run the dbt lineage command from the Command Palette). Select `role_scorecard`. Its direct parents are `postings`, `salary_posts`, and `remote_by_role`.

From `postings`, expand upstream to find `raw.job_postings`. From there you can open any model's file with a click or double-click. The extension draws the same graph that `dbt docs generate` writes, so use whichever view is faster while you work.

The key habit: when an error names a column or a table, follow the edge upstream before you guess.
:::

Next, you will choose how dbt stores each model: as a view, as a table, or as a temporary CTE that disappears after the build.
