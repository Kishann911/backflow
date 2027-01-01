<p align="center">
  <a href="https://backflow-blood.vercel.app"><img src="docs/assets/banner.png" alt="Backflow. The bug is on line 33. It crashed on line 46. A time-travel debugger for Blood, written in Blood." width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/Kishann911/backflow/actions/workflows/ci.yml"><img src="https://github.com/Kishann911/backflow/actions/workflows/ci.yml/badge.svg" alt="Checks"></a>
  <a href="https://github.com/anomalyco/blood"><img src="https://img.shields.io/badge/Blood-0.0.28-dc1f3a" alt="Blood 0.0.28"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-1f3dff" alt="MIT licence"></a>
</p>

<p align="center">
  <a href="https://backflow-blood.vercel.app"><b>Website</b></a> &nbsp;·&nbsp;
  <a href="https://backflow-blood.vercel.app/play"><b>Try it online</b></a> &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a> &nbsp;·&nbsp;
  <a href="#in-your-editor"><b>Editors</b></a> &nbsp;·&nbsp;
  <a href="#with-a-coding-agent"><b>Agents</b></a> &nbsp;·&nbsp;
  <a href="#on-github"><b>GitHub</b></a> &nbsp;·&nbsp;
  <a href="#limits"><b>Limits</b></a>
</p>

# Backflow

**See what your [Blood](https://github.com/anomalyco/blood) code really did.**

`blood` builds your code. Backflow is the other half: it records a run, so you can step backwards from a crash, ask where a
value came from, and see which lines your tests never reach. It's one free program, and there's nothing to add to your code.

![Stepping back from a crash to the line that caused it](docs/backflow.gif)

| You want to | Use |
| --- | --- |
| Know what broke, every time you save | `backflow dev` |
| Step back from a crash to the line that caused it | `backflow test`, then `backflow view` |
| Know where a wrong value came from | `backflow why NAME` |
| See which lines no test runs | `backflow cover` |
| Do all of that in your editor | [VS Code, Neovim and others](#in-your-editor) |
| Let a coding agent look instead of guess | [`backflow mcp`](#with-a-coding-agent) |
| See why a pull request fails | [The GitHub Action](#on-github) |

You can also [try it in your browser](https://backflow-blood.vercel.app/play) without installing anything. **Copy link** there
gives you a link to your code, which opens ready to run.

## Install

You need macOS on Apple silicon, or Linux.

**1. Install Blood,** if you don't have it. Backflow works with version 0.0.28.

```sh
curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version 0.0.28
```

**2. Install Backflow.**

```sh
curl -fsSL https://raw.githubusercontent.com/Kishann911/backflow/main/install.sh | sh
```

**3. Check that it works.**

```sh
backflow version
```

If your terminal says `command not found`, add this line to `~/.zshrc` (Mac) or `~/.bashrc` (Linux), then open a new terminal:

```sh
export PATH="$HOME/.local/bin:$HOME/.blood/bin:$PATH"
```

To update Backflow, run step 2 again. To remove it, delete `~/.local/bin/backflow` and `~/.cache/backflow`.

<details>
<summary>Build it yourself instead</summary>

```sh
git clone https://github.com/Kishann911/backflow
cd backflow
mkdir -p ~/.local/bin
blood build --release -o ~/.local/bin/backflow
```

Backflow uses the `blood` on your path, or the one in `~/.blood/bin`. To use another, set `BACKFLOW_BLOOD`.
</details>

## Your first rewind

This repository has a small program with a bug in it. Download it and go to its folder:

```sh
git clone https://github.com/Kishann911/backflow
cd backflow/examples/refund
```

**Record the crash.** Backflow finds the failing test by itself, and already names the lines to look at.

```
$ backflow test

  division_by_zero at main.blood:46

  Where the values on that line came from
  day.total is 2150: last changed at main.blood:30, from 1250 to 2150
    step 17  day.total += cents
  day.count is 0: last changed at main.blood:33, from 1 to 0
    step 24  day.count -= 1
```

**Rewind it.** This opens the recording in your browser. Press `←` to step back and watch the values change.

```
$ backflow view
```

**Or ask.** The program divided by `day.count`, which was 0. This follows it back through every call:

```
$ backflow why day.count
```

It crashed on line 46, but line 33 is what made `count` 0. Delete line 33, run `blood test`, and both tests pass.

Now do the same in your own project: go to its folder and run `backflow test`.

## While you work

```sh
backflow dev
```

Leave this running in a terminal. Each time you save a Blood file, it checks the project and runs the tests. If one fails, it
records it and shows which lines changed the values that broke it. `backflow dev --once` does a single round, for a commit hook.

## Which lines do the tests run?

```
$ backflow cover

  main.blood   75%      18 of 24  10, 20, 32, 45-50

  Total        75%      18 of 24  lines run by 4 tests. The last column lists the lines that never ran.
```

`--lcov coverage.lcov` also writes a file for Codecov and similar services, and `--min 80` fails below 80%. In VS Code, the
same result appears beside your code: green ran, red didn't.

![Coverage in VS Code, with a green bar beside each line that the tests ran](docs/assets/vscode-coverage.png)

## In your editor

### VS Code

![Backflow in VS Code: the debugger has run in reverse to the line that changed the count](docs/assets/vscode.png)

The extension comes straight from this repository. It isn't in the Marketplace.

```sh
curl -fsSLo /tmp/backflow.vsix https://github.com/Kishann911/backflow/releases/latest/download/backflow.vsix
code --install-extension /tmp/backflow.vsix
```

If your terminal doesn't know `code`, download
[`backflow.vsix`](https://github.com/Kishann911/backflow/releases/latest/download/backflow.vsix), then choose **Install from
VSIX…** in the `…` menu of VS Code's Extensions view. To update, do the same again.

Click **Rewind** above any test. VS Code's own debugger opens where the test failed, with two buttons that other languages
rarely get: **Step Back** and **Reverse**.

- Set a breakpoint and press **Reverse** to run back to the last time that line ran.
- Right-click a variable and choose **Where Did This Value Come From?** to see every line that changed it, and go to one.
- Run **Backflow: Show Which Lines the Tests Run** to see coverage beside your code.

![Every line that changed day.count, newest first. Pick one to go back to it](docs/assets/vscode-why.png)

[More about the extension](editors/vscode/README.md)

### Neovim

With [nvim-dap](https://github.com/mfussenegger/nvim-dap):

```lua
vim.filetype.add({ extension = { blood = "blood" } })
local dap = require("dap")
dap.adapters.backflow = { type = "executable", command = "backflow", args = { "dap" } }
dap.configurations.blood = {
  { type = "backflow", request = "launch", name = "Rewind the failing test", mode = "test", cwd = "${fileDirname}" },
  { type = "backflow", request = "launch", name = "Rewind the program", mode = "run", cwd = "${fileDirname}" },
}
```

`:lua require("dap").step_back()` steps back, and `:lua require("dap").reverse_continue()` runs in reverse.

### Other editors

`backflow dap` speaks the [Debug Adapter Protocol](https://microsoft.github.io/debug-adapter-protocol/) on stdin and stdout, so
any editor with a debugger for it can use Backflow. VS Code and Neovim are the two that have been tested.

## With a coding agent

An agent that can see what a value was doesn't have to guess, add prints and run everything again. `backflow mcp` gives it four
tools: record a test, record a program, ask where a value came from, and look at a step.

| Agent | How to add it |
| --- | --- |
| Claude Code | `claude mcp add backflow -- backflow mcp` |
| Codex | `codex mcp add backflow -- backflow mcp` |
| Cursor, in `.cursor/mcp.json` | `{"mcpServers": {"backflow": {"command": "backflow", "args": ["mcp"]}}}` |
| OpenCode, in `opencode.json` | `{"mcp": {"backflow": {"type": "local", "command": ["backflow", "mcp"]}}}` |

The tools run on your computer. The agent sees the values your program had, and so does the company behind its model. Without
MCP, every command takes `--json`, and [`SKILL.md`](SKILL.md) tells an agent how to use them.

## On GitHub

```yaml
name: test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      - uses: Kishann911/backflow@v0.2.0
        with:
          min-coverage: 80   # optional
```

When a test fails, the pull request gets a note on the line that failed. The job's summary says which lines changed the values
there, and the run keeps the recording for you to download and step through. A recording contains your source and your tests'
values, and anyone who can see the run can download it.

## All the commands

Run it anywhere inside a Blood project.

| Command | What it does |
| --- | --- |
| `backflow dev [NAME]` | Checks and tests on every save, and explains what fails |
| `backflow test` | Finds the first failing test and records it |
| `backflow test "NAME"` | Records that test, whether it passes or fails |
| `backflow run [ENTRY] -- ARGS` | Records a program |
| `backflow cover` | Shows which lines the tests run |
| `backflow view` | Opens the recording in your browser |
| `backflow why NAME` | Follows a value back through every call that passed, returned or changed it |
| `backflow show [STEP]` | Prints the code, values and calls at a step |
| `backflow check` | Says how much of the project can be recorded |
| `backflow dap` | The debug adapter, for editors |
| `backflow mcp` | The server for coding agents |

`backflow help` lists the options. For an infinite loop, use `backflow run --timeout 5`: it stops the program and shows
what it was doing.

In the browser, `←` and `→` step, `Shift` skips over calls, `↑` goes to the caller and `/` finds a value. Click a line
number to go back to when that line last ran, and click a value to see where it came from.

`backflow view --out bug.html` writes one file that needs nothing else, so you can attach a bug to an issue. It contains
your source and the values it shows, so read it before you share it.

## How it works

Everything above is one engine with different fronts. Blood's debug information doesn't cover enums, `Option`, `Box` or many loop variables yet, so a debugger that relies on it
can't show them. Backflow doesn't use it.

1. It copies your project to a cache folder. It never writes to the project itself.
2. In the copy, it adds a small probe after each statement, which prints the variables that statement may have changed.
3. It asks the compiler. Blood's ownership rules mean that some probes aren't allowed: the value may have moved, or have no
   way to be printed. Backflow reads each refusal, changes or removes that probe, and asks again until the copy compiles.
4. It runs the copy, and turns what the probes print into a recording.

The compiler decides which probes are safe, so Backflow doesn't have to guess at Blood's rules.

### Does it work on real code?

This is `backflow check` on eleven public projects, about 132,000 lines in all, with Blood 0.0.28 on an Apple silicon Mac on
1 January 2027. They were compiled with their probes, not run.

| Project | Lines | Statements | Values | Whole project, first time |
| --- | ---: | ---: | ---: | ---: |
| [blood-i18n](https://github.com/FernandoX7/blood-i18n) | 45,698 | 24,852 of 24,887 | 18,581 of 20,455 | 150 s |
| [osm_xml](https://github.com/Ftoy99/osm_xml) | 20,268 | 11,086 of 11,086 | 9,065 of 9,890 | 14 s |
| [llama.blood](https://github.com/Heman10x-NGU/llama.blood) | 15,252 | 8,703 of 8,703 | 7,492 of 7,794 | 39 s |
| [biopsy](https://github.com/AhmetSIRIM/biopsy) | 13,302 | 7,096 of 7,096 | 6,768 of 6,903 | 10 s |
| [tourniquet](https://github.com/Andrea-Cavallo/tourniquet) | 12,370 | 7,911 of 7,911 | 5,777 of 6,563 | 80 s |
| [opendrive_xml](https://github.com/Ftoy99/opendrive_xml) | 7,670 | 4,336 of 4,336 | 4,022 of 4,120 | 5 s |
| [tahlil](https://github.com/AhmetSIRIM/tahlil) | 5,729 | 3,463 of 3,463 | 2,165 of 2,236 | 4 s |
| [Aorta](https://github.com/CoreyRo/Aorta) | 4,811 | 3,050 of 3,050 | 1,602 of 1,756 | 3 s |
| [bloodshell](https://github.com/0x7C2f/bloodshell) | 3,085 | 1,770 of 1,770 | 1,059 of 1,226 | 63 s |
| [bgzip](https://github.com/ChargingTrex/bgzip) | 2,136 | 1,054 of 1,054 | 763 of 763 | 1 s |
| [serum](https://github.com/JRH89/serum) | 1,589 | 996 of 996 | 764 of 783 | 2 s |

"Statements" are the ones Backflow puts a probe on. The next section lists the code it leaves alone.

You rarely wait for a whole project. Recording one test settles only the code which that test can reach, and remembers it:

| Recording one test | First time | Again |
| --- | ---: | ---: |
| blood-i18n, 45,698 lines | 43 s | 0.5 s |
| tourniquet, 12,370 lines | 61 s | 8 s |
| bloodshell, 3,085 lines | 9 s | 2 s |

After an edit, only the functions you changed are settled again.

Ten other projects couldn't be tried: seven are pinned to an older Blood, Blood Browser among them, and three don't compile
with 0.0.28.

To check that probes don't change what a program does, Backflow's own tests also run with probes in every function
([`tests/e2e.sh`](tests/e2e.sh)).

### What's tested

| Part | How |
| --- | --- |
| The commands | 42 unit tests, and 29 checks that record real programs ([`tests/e2e.sh`](tests/e2e.sh)) |
| VS Code | 10 checks inside the real editor, such as stepping back and running in reverse ([`editors/vscode/test`](editors/vscode/test)) |
| Other editors | A scripted debugging session on every change, and by hand in Neovim with nvim-dap |
| Coding agents | A scripted session on every change, and by hand with the official MCP Inspector |
| The GitHub Action | Runs on every change, on a project with a failing test |

Everything except the editors themselves runs on every change, on macOS and on Linux for Intel and Arm processors.

## Limits

- **It's slow in tight loops.** Each step costs about 1.7 µs. A loop that took 0.02 s took 2.5 s to record.
- **Coverage counts lines, not branches.** An `if` on one line counts as run, whichever way it went. For branches, look at
  [blood-cov](https://github.com/jah2488/blood-cov).
- **Long runs keep only their end.** The default is the last 200,000 events. Change it with `--limit`.
- **Concurrent code isn't separated.** Backflow doesn't look inside `all`, `race`, `fork` and `spawn` blocks. When tasks take
  turns, their calls can be shown in the wrong function, and Backflow tells you when that happened.
- **Some code isn't recorded:** functions with `@budget`, `defer` blocks, closures on one line, and dependencies outside the
  project.
- **Some values can't be printed,** such as open files and types with no `Show`. They're listed without a value.
- **Values live a little longer** in the copy, because a probe reads them after your last use.
- **A test that hangs can't be recorded,** because Blood keeps no output from a test it stops. Call the same code from a
  `main` and use `backflow run --timeout`.
- **`why` can stop early.** It moves between functions only when the value is the same on both sides.
- **Secrets:** variables whose names look like a password or a key are hidden, and files such as `.env` and `*.pem` aren't
  copied. Everything else a program holds is saved as plain text in `~/.cache/backflow`.
- **Platforms:** macOS on Apple silicon and Linux (tested on Ubuntu 24.04). Windows isn't supported.

Blood changes quickly and so will this. If Backflow says it couldn't add its probes, that's a bug in Backflow: please open an
issue with the `settling.log` from the project's folder in `~/.cache/backflow`.

## Work on it

```sh
blood test && blood lint
blood build --release -o backflow && sh tests/e2e.sh ./backflow
sh editors/vscode/test/run.sh ./backflow   # needs VS Code
```

| File | What it does |
| --- | --- |
| `lex.blood`, `weave.blood` | Reads Blood source and decides where probes go |
| `agree.blood` | Settles the probes with the compiler |
| `runtime.blood` | The code the probes call |
| `record.blood` | Runs the copy and builds the recording |
| `session.blood` | What the commands, the editors and the agents all use to record |
| `trail.blood`, `blame.blood` | Follow a value back, and pick the values that matter on the line that failed |
| `cover.blood`, `dev.blood` | Coverage, and checking on every save |
| `dap.blood`, `mcp.blood` | The protocols that editors and coding agents speak |
| `editors/vscode` | The VS Code extension |
| `action.yml`, `tools/action.sh` | The GitHub Action |
| `report.blood`, `page.blood` | Terminal, JSON and HTML output |
| `viewer/viewer.html` | The viewer. Run `sh tools/embed.sh` after changing it |

[CONTRIBUTING.md](CONTRIBUTING.md) says how to send a change, and [SECURITY.md](SECURITY.md) how to report a problem privately.

## Licence

[MIT](LICENSE), by [Kishan Ojha](https://github.com/Kishann911). [NOTICE.md](NOTICE.md) covers the Blood logo.

Backflow is an independent community project. It isn't affiliated with Anomaly or the Blood project.
