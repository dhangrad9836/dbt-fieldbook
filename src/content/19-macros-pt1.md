A macro is a reusable piece of Jinja that returns SQL. When the same expression appears in three models, or when dbt's default behavior does not fit your project, a macro keeps the logic in one place.

## Define and call a macro

Macros live in `macros/` as `.sql` files:

```sql
-- macros/share_of_total.sql
{% macro share_of_total(part, whole) %}
    round(100.0 * ({{ part }}) / nullif(({{ whole }}), 0), 1)
{% endmacro %}
```

Use it in a model or analysis like a function:

```sql
select
    company_name,
    posting_count,
    {{ share_of_total('posting_count', 'total_postings') }} as share_pct
from {{ ref('company_totals') }}
```

Macros can take arguments, call other macros, and use Jinja logic. They return text that becomes part of the compiled SQL, so write them as SQL fragments rather than complete statements unless that is the contract you want.

Good macro candidates repeat at least three times, hide a tricky rule, or enforce one convention across the project. A macro that wraps a single trivial expression can make a model harder to read, not easier.

## Override a built-in macro for schemas

dbt decides where a model is written using built-in macros, including `generate_schema_name`. By default, if you set a custom schema on a model, dbt joins it to the target schema with an underscore. For example, `target.schema = default` and `+schema: staging` produces `default_staging`.

In the Auditor, dev and prod already use different catalogs, so cleaner schema names are safe. Copy the behavior you want into `macros/generate_schema_name.sql`:

```sql
{% macro generate_schema_name(custom_schema_name, node) -%}
    {%- if custom_schema_name is none -%}
        {{ target.schema }}
    {%- else -%}
        {{ custom_schema_name | trim }}
    {%- endif -%}
{%- endmacro %}
```

Now configure schemas by folder in `dbt_project.yml`:

```yaml
models:
  auditor:
    staging:
      +materialized: view
      +schema: staging
    intermediate:
      +materialized: view
      +schema: intermediate
    marts:
      +materialized: table
      +schema: marts
```

On the next run, `stg_postings` is written to `<dev catalog>.staging` and `dim_jobs` goes to `<dev catalog>.marts`. When you run with `--target prod`, the same models go to `<prod catalog>.staging` and `<prod catalog>.marts`.

> Overriding schema naming removes the automatic target-name prefix. That is safe only because dev and prod point at different catalogs. If two targets share a catalog, include `target.name` in the schema override so they cannot overwrite each other.

Copying a built-in macro into your project and editing it is the documented way to change behavior. Override only what you need, and leave a comment explaining why the built-in default was not enough.

## Install a package

The `dbt_utils` package, maintained by dbt Labs, provides tested macros for common problems: pivoting, generating surrogate keys, finding unique combinations, fetching column values, and more.

Create `packages.yml` in the project root:

```yaml
packages:
  - package: dbt-labs/dbt_utils
    version: [">=1.1.0,<2.0.0"]
```

Install it:

```bash
uv run --env-file .env dbt deps
```

dbt downloads the package into `dbt_packages/` and records exact versions in `package-lock.yml`. Commit `packages.yml` and `package-lock.yml`; ignore `dbt_packages/` because `dbt deps` can recreate it.

Inside a model or analysis, call package macros with the package namespace:

```sql
{% set pay_units = dbt_utils.get_column_values(
    table=ref('stg_postings'),
    column='pay_period'
) %}
```

`get_column_values` runs a query against the warehouse while dbt compiles, then returns a list. It is useful for generating columns or filters from values that actually exist in the data instead of hardcoding a list that drifts.

## Keep macros boring

- Give arguments clear names and use named arguments at call sites.
- Keep each macro focused on one SQL fragment.
- Comment the contract: what the macro expects, what it returns, and any warehouse-specific behavior.
- If a macro contains business logic, test the model that uses it. Macros define behavior; tests protect it.

## Practice lab

These tasks follow the Macros Pt.1 chapter. Run commands from the dbt project folder with `--env-file .env`.

:::practice 3.05.1 | Copy the Schema Override | core
Create `macros/generate_schema_name.sql` so a custom schema is used exactly as written, while models without a custom schema still land in `target.schema`. Add `+schema` configs for staging, intermediate, and marts. Build the project and confirm where the models land in the dev catalog.

### Solution
`macros/generate_schema_name.sql`:

```sql
{% macro generate_schema_name(custom_schema_name, node) -%}
    {%- if custom_schema_name is none -%}
        {{ target.schema }}
    {%- else -%}
        {{ custom_schema_name | trim }}
    {%- endif -%}
{%- endmacro %}
```

`dbt_project.yml`:

```yaml
models:
  auditor:
    staging:
      +materialized: view
      +schema: staging
    intermediate:
      +materialized: view
      +schema: intermediate
    marts:
      +materialized: table
      +schema: marts
```

```bash
uv run --env-file .env dbt build
```

To confirm the schemas, run this in the Databricks SQL editor:

```sql
show tables in auditor_dev.staging;
show tables in auditor_dev.marts;
```

If the old relations remain in the default schema, they are stale copies from earlier runs. Query the new schemas and drop the old objects when you no longer need them.
:::

:::practice 3.05.2 | Write a null_check Macro | stretch
Create a macro `null_check(column_name)` that returns an aggregate expression counting `NULL` values in a column. Use it in an analysis to count missing `job_location` and `salary_year_avg` in `stg_postings`.

### Solution
`macros/null_check.sql`:

```sql
{% macro null_check(column_name) %}
    sum(case when {{ column_name }} is null then 1 else 0 end)
{% endmacro %}
```

`analyses/null_checks_with_macro.sql`:

```sql
select
    {{ null_check('job_location') }} as missing_location,
    {{ null_check('salary_year_avg') }} as missing_salary
from {{ ref('stg_postings') }}
```

```bash
uv run --env-file .env dbt compile
```

Open the compiled analysis and run it in Databricks. The macro expands into two aggregate expressions. If you need to treat empty strings as missing too, add a `trim(cast(...)) = ''` branch to the macro and test it on a text column.
:::

:::practice 3.05.3 | List Pay Units with dbt_utils | warmup
Install `dbt_utils`. Create `analyses/pay_units.sql` that uses `dbt_utils.get_column_values` to fetch the distinct `pay_period` values from `stg_postings`, then emits one row per unit. Compile and run it.

### Solution
`packages.yml`:

```yaml
packages:
  - package: dbt-labs/dbt_utils
    version: [">=1.1.0,<2.0.0"]
```

```bash
uv run --env-file .env dbt deps
```

`analyses/pay_units.sql`:

```sql
{% set pay_units = dbt_utils.get_column_values(
    table=ref('stg_postings'),
    column='pay_period'
) %}

{% for unit in pay_units %}
select '{{ unit }}' as pay_unit
{% if not loop.last %}union all{% endif %}
{% endfor %}
```

```bash
uv run --env-file .env dbt compile
```

Run the compiled SQL in Databricks. You should get one row per distinct pay unit found in the data. `get_column_values` queries the warehouse at compile time, so `stg_postings` must exist before you compile this analysis.
:::

You now know how to extend dbt and borrow tested macros. Next, you put both to work on the messiest field in the Auditor: salary text.
