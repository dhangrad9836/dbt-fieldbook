Salary is the field most likely to embarrass a job-market pipeline. One posting says `$120,000 - $150,000` per year. Another says `60 - 75` per hour. Another leaves pay blank. A third writes `120k` and trusts you to infer the rest.

The goal is not perfect pay data. The goal is a consistent, documented annual estimate with clear limits.

## Step 1: Get a number with SQL

When salary arrives as text, first extract numeric values. In Databricks SQL, `regexp_extract_all` returns an array of every number in the string:

```sql
with extracted as (
    select
        job_id,
        lower(trim(pay_period)) as pay_period,
        regexp_extract_all(salary_text, '([0-9]+(?:\\.[0-9]+)?)') as numbers
    from {{ source('raw', 'salary_snapshots') }}
),

parsed as (
    select
        job_id,
        pay_period,
        size(numbers) as number_count,
        aggregate(
            transform(numbers, n -> try_cast(n as double)),
            0.0,
            (acc, x) -> acc + x
        ) / nullif(size(numbers), 0) as amount
    from extracted
)

select
    job_id,
    pay_period,
    amount,
    number_count
from parsed
where number_count > 0
```

A range like `120,000 - 150,000` yields two numbers, and the expression returns their mean: `135,000`. A single number is its own mean. `number_count` lets you flag rows with no parseable number.

This SQL step is deliberately visible. Before you hide parsing in a macro, check it on real examples. Ranges, commas, decimals, and missing values should all behave the way you expect.

> Regex extraction is a starting point, not a promise. `120k` extracts `120`, not `120000`. If your data uses suffixes, add an explicit multiplier rule and test it. Never let a quick parse silently turn an hourly wage into a yearly salary.

## Step 2: Annualize with a macro

Once you have a numeric `amount` and a normalized `unit`, every row needs the same conversion. That is a good job for a macro. Create `macros/parse_salary.sql`:

```sql
{#
    Convert a pay amount to an annual estimate.
    Assumptions: 12 months/year, 52 weeks/year,
    260 workdays/year, 2080 hours/year.
    Returns NULL for unknown units instead of guessing.
#}
{% macro parse_salary(amount_col, period_col) %}
    case lower(trim({{ period_col }}))
        when 'year'   then try_cast({{ amount_col }} as double)
        when 'month'  then try_cast({{ amount_col }} as double) * 12
        when 'week'   then try_cast({{ amount_col }} as double) * 52
        when 'day'    then try_cast({{ amount_col }} as double) * 260
        when 'hour'   then try_cast({{ amount_col }} as double) * 2080
    end
{% endmacro %}
```

Use it on the parsed CTE:

```sql
select
    job_id,
    pay_period,
    amount,
    number_count,
    {{ parse_salary('amount', 'pay_period') }} as annual_salary_est
from parsed
where number_count > 0
```

The macro takes expressions, not only column names. You could pass `'(min_amount + max_amount) / 2'` directly. Taking column names here keeps the call readable.

The assumptions belong in comments next to the macro and in the model's YAML description. A monthly salary multiplied by 12 is not the same as a yearly salary with a bonus. An hourly worker may not work 2,080 hours. You are producing an estimate for comparison, not a payroll calculation.

## Step 3: Check the edges

Run a quick profile on the output before trusting it:

```sql
select
    pay_period,
    count(*) as rows,
    count(annual_salary_est) as with_estimate,
    min(annual_salary_est) as min_estimate,
    max(annual_salary_est) as max_estimate
from {{ ref('int_salaries') }}
group by pay_period
order by rows desc;
```

Look for:

- A `year` row with a median near 100 that is probably hourly data mislabeled as yearly.
- A `NULL` period with a plausible amount.
- Extreme annual values caused by a unit mismatch or a unit included in the amount.

You will guard pay units with a test in the tests chapter. For now, notice how the SQL cleanup step and the annualization macro have different jobs: SQL extracts and normalizes, Jinja packages the conversion rule.

## Try it: use parse_salary

:::practice 3.06.1 | Build and call parse_salary | core
Create `macros/parse_salary.sql`. Then create an analysis with three sample rows: `(120000, 'year')`, `(6000, 'month')`, and `(60, 'hour')`. Call the macro to produce an annual estimate for each and check that the results are 120000, 72000, and 124800.

### Solution
`macros/parse_salary.sql`:

```sql
{% macro parse_salary(amount_col, period_col) %}
    case lower(trim({{ period_col }}))
        when 'year'   then try_cast({{ amount_col }} as double)
        when 'month'  then try_cast({{ amount_col }} as double) * 12
        when 'week'   then try_cast({{ amount_col }} as double) * 52
        when 'day'    then try_cast({{ amount_col }} as double) * 260
        when 'hour'   then try_cast({{ amount_col }} as double) * 2080
    end
{% endmacro %}
```

`analyses/parse_salary_sample.sql`:

```sql
with sample as (
    select 120000 as amount, 'year' as unit
    union all
    select 6000, 'month'
    union all
    select 60, 'hour'
)

select
    amount,
    unit,
    {{ parse_salary('amount', 'unit') }} as annual_salary_est
from sample
```

```bash
uv run --env-file .env dbt compile
```

Open the compiled analysis and run it in Databricks. The three estimates should be `120000`, `72000`, and `124800`. Add a fourth row with `'fortnight'` and confirm the macro returns `NULL` instead of guessing.
:::

The salary macro is reusable, documented, and returns `NULL` when it does not know the unit. Next, you organize the Auditor into a star schema so facts, dimensions, and the job-skill bridge have clear grains.
