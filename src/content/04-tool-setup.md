Before you write a model, you need a workshop: an editor, a terminal, version control, a Python environment manager, and a local SQL engine.

This chapter sets up the tools used in Project 1. Install them in the order below. If one tool is already on your machine, check its version and move on.

## The toolbox

| Tool | Job | Why the course uses it |
| --- | --- | --- |
| **VS Code** | Editor and integrated terminal | One window for SQL, YAML, Markdown, and shell commands |
| **Terminal** | Runs commands | dbt, Git, uv, and DuckDB are command-line tools |
| **Git** | Version control | Tracks changes and connects your work to GitHub |
| **uv** | Python project and environment manager | Installs dbt and its adapter inside a project, not globally |
| **DuckDB CLI** | Local analytical database | Lets you open the database dbt just built and inspect tables |

You do not need Docker or a cloud account for Project 1. Everything runs locally.

## Install VS Code and open a terminal

Download VS Code from [code.visualstudio.com](https://code.visualstudio.com/) and install it. The integrated terminal is built in. On macOS press `Control` + `` ` ``, on Windows press `Ctrl` + `` ` ``. You can also use **Terminal → New Terminal** from the menu.

VS Code is where you will spend most of your time. Open the whole repository folder, not a single file, so the file tree, Git panel, and terminal all share the same working directory.

## Install Git

Git is probably installed already. Check with:

```bash
git --version
```

If the command is missing, install Git from [git-scm.com](https://git-scm.com/) or with your package manager, then set your identity once:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Use the email linked to your GitHub account when you push Project 1.

## Understand environments

An **environment** is the set of tools and packages a project uses. If you install dbt globally, every project on your computer shares one version. Soon, project A needs an older adapter and project B needs a newer one, and both break.

`uv` gives each project its own environment:

- `pyproject.toml` lists the project's direct dependencies.
- `uv.lock` records the exact versions that were resolved.
- `.venv/` holds the installed packages. It stays out of Git.

When you run `uv run dbt ...`, uv uses that project's environment. No activation step, no surprises.

Install uv with the command for your system:

```bash
# macOS or Linux
curl -LsSf https://astral.sh/uv/install.sh | sh
```

```powershell
# Windows PowerShell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

On macOS you can also use Homebrew: `brew install uv`. Restart the terminal after installing so the `uv` command is on your `PATH`.

## Install the DuckDB CLI

DuckDB is the database for Project 1. The dbt adapter includes the Python package, but the standalone command-line tool is useful for inspecting the file.

```bash
# macOS (Homebrew)
brew install duckdb

# Windows (winget)
winget install DuckDB.cli
```

On Linux, download the CLI binary for your architecture from the [DuckDB installation guide](https://duckdb.org/docs/installation/). Then check that it starts:

```bash
duckdb --version
```

## Verify your workshop

Run all five checks in the terminal. You should see a version for each tool.

```bash
code --version
git --version
uv --version
duckdb --version
```

If `code --version` fails on macOS, open VS Code, press `Cmd` + `Shift` + `P`, and run **Shell Command: Install 'code' command in PATH**.

> You can install a tool again at any time. Nothing in this chapter is permanent or risky. If a command is not found, close and reopen the terminal before you debug anything else.

## One environment per project

From now on, you will create an environment per project and install dependencies into it. For example, in the Explorer project you will run:

```bash
uv init
uv add dbt-duckdb
```

That is the whole setup idea. Your project's Python packages live in `.venv`, and Git ignores them.

Next, you will pick up the terminal skills you need to move around the project. If you already use `cd`, `ls`, and `mkdir` comfortably, skim the chapter and go straight to the practice lab.
