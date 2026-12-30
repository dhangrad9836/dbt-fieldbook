Welcome. You are about to learn dbt the way a data engineer actually meets it: in a terminal, inside a real project, with messy data that refuses to cooperate.

This field book follows the outline of **Luke Barousse's dbt course** and turns it into a readable companion. Every chapter pairs the core idea with working code, a short practice lab, and solutions you can open when you are ready. It is an independent study guide, not an official course product.

## What you will build

You will work through two projects that mirror the two halves of the course:

| Project | Stack | What it proves |
| --- | --- | --- |
| **Local dbt pipeline** | DuckDB, uv, Git, GitHub Actions | You can model raw data, test it, document it, and automate it on a schedule. |
| **Production cloud pipeline** | Databricks, dbt, Databricks Jobs | You can build layered models, snapshots, and incremental tables for a real warehouse. |

The projects use scraped data job postings and skills. That data is small enough to run on a laptop and messy enough to teach you why good pipelines need tests.

## How this book works

Each chapter opens with a map, then one focused reading lesson.

- **Read** the concept and the worked example. The sections are short on purpose.
- **Try** the practice lab before you open the solution. Getting stuck for two minutes is part of the lesson.
- **Mark** the lesson complete. Your progress stays in this browser, so you can close the tab and come back later.

You do not need prior dbt experience. You do need basic SQL: `select`, `where`, `group by`, and joins. If you have never opened a terminal, the optional terminal chapter will get you comfortable with the commands used in the course.

> The outline labels practice tasks green, amber, and red. This book keeps that idea as **Warm-up**, **Core**, and **Stretch** so you know how much effort to expect before you start.

## Three habits that make dbt easier

**1. Make the smallest change that works.** Run one model. Read one error. Fix one thing. dbt is designed for short feedback loops.

**2. Write down the grain.** Before you write a model, say what one row means. "One row per job posting" and "one row per job posting per scrape day" are different models.

**3. Let the tool do the bookkeeping.** `ref()` resolves table names. Tests check assumptions. `dbt build` runs the steps in dependency order. You are there to make good modeling decisions.

## Before you turn the page

You need a computer where you can install software, a GitHub account for Project 1, and a free Databricks workspace for Project 2. Nothing else. We set up each tool in the chapter where it first matters.

Ready? Let us start with the question behind the whole tool: what does dbt actually do?
