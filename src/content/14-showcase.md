The pipeline works. Now make it legible. A README, a live docs site, and a short write-up turn a private exercise into proof that you can build something other people can trust.

## Write a README that answers real questions

A README is not a diary of every command you ran. It should answer four questions in under a minute:

1. **What is this?** One sentence: a dbt project that transforms scraped data job postings into analytics-ready tables.
2. **What does it build?** A small DAG, the main marts, and the questions they answer.
3. **How do I run it?** Setup, build, test, and docs commands that actually work on a fresh machine.
4. **What did you decide, and why?** Grain, filters, caveats, and what you would improve next.

Here is a usable skeleton:

```markdown
# dbt Explorer: Data Job Market Pipeline

A local dbt project that turns raw data job postings into tested, documented tables with DuckDB.

## What it builds

- `role_scorecard` — postings, median yearly salary, and remote share by role
- `top_companies` — the ten companies with the most postings
- `top_skills` — skills ranked by distinct postings that mention them

## Run it locally

```bash
uv sync
uv run dbt seed
uv run dbt build
uv run dbt docs serve
```

## Design notes

- Grain: `postings` is one row per posting; re-scrapes are handled in Project 2.
- Job-board aggregators are excluded from posting-based marts. See `models/_models.yml`.
- Missing pay periods are inferred from salary fields or marked `unknown`.

## Tests and docs

`dbt build` runs every model and data test. The automated build runs in GitHub Actions.
```

Keep the README honest. If something is unfinished, say so in a "Next steps" section. If a practice depends on the course's supporter dataset, do not claim results you did not run.

## Publish docs to GitHub Pages

`dbt docs serve` only works on your laptop because it serves files from `target/`. GitHub Pages can host the same files at a public URL.

Add `.github/workflows/pages.yml`:

```yaml
name: Deploy dbt docs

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
          explorer:
            target: prod
            outputs:
              prod:
                type: duckdb
                path: prod.duckdb
                threads: 4
          EOF

      - name: Build and generate docs
        run: |
          uv run dbt build --target prod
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

Then open the repository on GitHub:

1. Go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push the workflow and watch the **Deploy dbt docs** run finish.
4. Open the URL shown in the deployment environment.

The docs site is generated from your YAML descriptions and relationships. If a description is empty, the page is empty. If a model lacks `ref()` edges, its lineage is incomplete. The docs are a mirror of the project.

Do not upload `.env`, `profiles.yml`, or any secrets with the artifact. The `target/` folder contains compiled SQL, metadata, and the docs site; it does not need credentials.

## Share the work without oversharing

A short post is enough: what you built, two things you learned, a link to the repo, and a link to the docs. Use specifics from your data. "I tested uniqueness on job IDs and caught duplicates from re-scrapes" says more than "Learned dbt."

A simple structure:

- **What I built:** a local dbt pipeline for data job postings, automated with GitHub Actions.
- **One thing that surprised me:** how much time went into defining the grain before writing SQL.
- **One thing I would change next:** add source freshness checks or move the warehouse to the cloud.
- **Links:** GitHub repo and docs site.

## Pause: the mid-course check-in

You have finished the local half of the course. Before you start Databricks, take stock:

- Can you explain what `ref()`, `source()`, and `dbt build` do without looking them up?
- Can you read a failing test query and find the bad rows?
- Does your repo pass `dbt build --target prod` from a clean checkout?
- Is there one part of the project you could explain to someone else on a whiteboard?

If the answer to any of these is no, revisit that chapter before you move on. The course includes a mid-course survey; use it as a moment to check your confidence, not just to click through. The advanced half assumes the basics are automatic.

## Practice: finish the Project 1 showcase

:::practice P1.2 | Write the README and publish the docs | core
Write a README with the four sections above. Publish the dbt docs site with GitHub Actions and open the docs for `role_scorecard` from the public URL. Then write three sentences you could use to describe the project to a hiring manager.

### Solution
Use the README skeleton and workflow in this chapter. Before you publish, verify these commands locally from a clean checkout:

```bash
uv sync
uv run dbt build --target prod
uv run dbt docs generate --target prod
```

Then commit and push:

```bash
git add README.md .github/workflows/pages.yml
git commit -m "Document project and publish dbt docs to GitHub Pages"
git push
```

In the repository settings, set Pages to **GitHub Actions**. After deployment, open the public URL, click `role_scorecard`, and confirm that its description, columns, and three upstream models appear.

For the three-sentence summary, be concrete: name the data, the tools, and one judgment call. For example: "I built a dbt pipeline on DuckDB that turns scraped data job postings into role-level analytics. The project models postings, skills, companies, and salaries, with sources, data tests, and generated documentation. I excluded job-board aggregators and handled missing pay periods with explicit rules so the counts stay trustworthy."
:::

Project 1 is complete: tested locally, built on every push, documented, and shareable. Take a short break. The next project moves the same ideas into a cloud warehouse and adds the harder problems: changing terms, many-to-many relationships, snapshots, and incremental models.
