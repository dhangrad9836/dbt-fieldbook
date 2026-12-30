The terminal is a text interface to your computer. You type a command, press Enter, and read the result. That is the whole interaction.

You do not need to memorize a hundred commands. You need five ideas: where am I, what is here, how do I move, how do I create or remove something, and how do I ask for help.

> This chapter is optional. It follows the course's terminal primer. If you are already comfortable in a shell, try the seven practice tasks as a quick check.

## Open the terminal in the right place

In VS Code, open the repo folder with **File → Open Folder**. Then open the integrated terminal with `Ctrl` + `` ` ``. The terminal starts in that folder, which is your **working directory**.

That matters because relative paths are resolved from the working directory. `models/staging` means "a folder called `models`, then a folder called `staging`, inside wherever I am now."

## Where am I? What is here?

| Command | Meaning | Example output |
| --- | --- | --- |
| `pwd` | Print working directory | `/Users/you/dbt-explorer` |
| `ls` | List files and folders | `models  seeds  dbt_project.yml` |
| `ls -la` | List everything, including hidden files | Shows `.git`, `.venv`, and permissions |

Run `pwd` and `ls` after every move until it becomes a habit. Most "file not found" errors are really "you are in the wrong folder" errors.

## Move around

| Command | What it does |
| --- | --- |
| `cd folder` | Go into `folder` |
| `cd ..` | Go up one folder |
| `cd ~` | Go to your home folder |
| `cd -` | Go back to the previous folder |
| `cd path/to/folder` | Follow a multi-level path |

Press `Tab` while typing a path. The shell completes the name for you. This is faster and avoids typos.

## Create, copy, read, remove

| Task | Command |
| --- | --- |
| Make a folder | `mkdir folder-name` |
| Make an empty file | `touch notes.txt` |
| Copy a file | `cp notes.txt notes-backup.txt` |
| Rename or move | `mv old.txt new.txt` |
| Print a file | `cat notes.txt` |
| Overwrite a file | `echo "new content" > notes.txt` |
| Append to a file | `echo "another line" >> notes.txt` |
| Delete a file | `rm notes-backup.txt` |
| Delete an empty folder | `rmdir folder-name` |
| Delete a folder and its contents | `rm -r folder-name` |

The difference between `>` and `>>` matters. `>` replaces the file content. `>>` adds to the end. Using the wrong one deletes work silently, so check the file with `cat` afterwards.

## Get help

Three ways to ask:

```bash
ls --help          # short usage notes for a command
man ls             # full manual page (press q to quit)
uv --help          # every uv subcommand
```

You can also type a command with no arguments. Many tools print their help text when they do not know what you want.

## Handle spaces and be careful with delete

Wrap names with spaces in quotes: `cd "My Project"`. Use `Tab` completion so the shell quotes them for you.

`rm` is permanent. It does not use the Trash. Before you run `rm -r`, run `pwd` and `ls` and check that you are standing where you think you are. Never copy a delete command blindly from the internet.

> **On Windows PowerShell:** `touch`, `cp -r`, and some other aliases differ from macOS and Linux. Use `New-Item notes.txt` to create a file, `Set-Content notes.txt "text"` to overwrite, and `Add-Content notes.txt "text"` to append. The practice solutions below use macOS/Linux commands; the ideas are identical.

## Try it: seven small drills

Open a fresh terminal. Do these in order, in one scratch folder. They are the exact practice set from the course outline.

:::practice 1.01b.1 | Explore Working Directory | warmup
Find out which directory your terminal is currently in, then list its contents (including hidden files). Which folder are you in, and what does the hidden `.git` folder tell you?

### Solution
```bash
pwd
ls -la
```

`pwd` prints the absolute path of the working directory. `ls -la` lists normal and hidden entries. If you see `.git`, this folder is a Git repository.
:::

:::practice 1.01b.2 | Create New Folder | warmup
Create a new folder called `terminal-practice` and confirm that it exists.

### Solution
```bash
mkdir terminal-practice
ls
```

`mkdir` makes the directory. `ls` should show `terminal-practice` alongside the existing files.
:::

:::practice 1.01b.3 | Change Directory and List Contents | warmup
Move into `terminal-practice`, confirm where you are, and list its contents.

### Solution
```bash
cd terminal-practice
pwd
ls
```

`pwd` should end in `/terminal-practice`. `ls` prints nothing because the folder is empty.
:::

:::practice 1.01b.4 | Create Text File | core
Create an empty file called `notes.txt` inside `terminal-practice`, then confirm it is there.

### Solution
```bash
touch notes.txt
ls
```

In PowerShell, use `New-Item notes.txt`. You should see `notes.txt` in the listing.
:::

:::practice 1.01b.5 | Copy and Rename File | core
Copy `notes.txt` to a new file called `notes-backup.txt`. Then list the folder.

### Solution
```bash
cp notes.txt notes-backup.txt
ls
```

You now have two files. `cp` keeps the original and creates a copy with the new name.
:::

:::practice 1.01b.6 | Overwrite and Append Text | core
Put the text `"First line"` into `notes.txt`. Then append `"Second line"` on a new line. Print the file to prove both actions worked.

### Solution
```bash
printf 'First line\n' > notes.txt
printf 'Second line\n' >> notes.txt
cat notes.txt
```

The first command overwrites the file because it uses `>`. The second appends because it uses `>>`. `cat` shows both lines. In PowerShell, use `Set-Content` and `Add-Content` instead.
:::

:::practice 1.01b.7 | Remove Files and Directory | stretch
Delete `notes-backup.txt`, go back to the parent folder, then delete `terminal-practice` and everything inside it. Confirm both are gone. Run `pwd` before the recursive delete.

### Solution
```bash
rm notes-backup.txt
cat notes.txt
cd ..
pwd
ls
rm -r terminal-practice
ls
```

`rm notes-backup.txt` removes only the backup. `cat notes.txt` confirms the original is still there before you delete the folder. After `cd ..`, `pwd` should show the parent folder. `rm -r terminal-practice` removes the folder and its remaining file. In PowerShell, use `Remove-Item -Recurse -Force terminal-practice`.
:::

You now know enough terminal to follow the rest of the course. The commands will become muscle memory as you use them inside a real dbt project.
