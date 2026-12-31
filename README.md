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
  <a href="#limits"><b>Limits</b></a>
</p>

# Backflow

**A rewind button for code written in [Blood](https://github.com/anomalyco/blood).**

When a test fails, you see the line where it crashed. Often that line did nothing wrong: the real mistake happened earlier,
somewhere else. Backflow records the run, so you can step backwards from the crash until you find it. Think of it as CCTV for
your code.

![Stepping back from a crash to the line that caused it](docs/backflow.gif)

## Two ways to use it

| | Good for | What you need |
| --- | --- | --- |
| **[Online](https://backflow-blood.vercel.app/play)** | Writing and testing a small Blood program, or trying Backflow | Only a browser |
| **On your computer** | Your own projects | macOS or Linux, and a terminal |

Online, press **Run** to see what your code prints and which tests pass. Press **Rewind** to step back through it and see where
a value came from. The online version takes one file of up to 20,000 characters, and its programs can't use the internet.

## Install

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
blood build -o ~/.local/bin/backflow
```

Backflow uses the `blood` on your path, or the one in `~/.blood/bin`. To use another, set `BACKFLOW_BLOOD`.
</details>

## Your first rewind

This repository has a small program with a bug in it. Download it and go to its folder:

```sh
git clone https://github.com/Kishann911/backflow
cd backflow/examples/refund
```

**Record the crash.** Backflow finds the failing test by itself.

```
$ backflow test

  division_by_zero at main.blood:46
```

**Rewind it.** This opens the recording in your browser. Press `←` to step back and watch the values change.

```
$ backflow view
```

**Or ask.** The program divided by `day.count`, which was 0. Why?

```
$ backflow why day

  day is Day { count: 0, total: 2150, last_refund: Some(wrong colour) }

  step 27  main.blood:51  passed in by report                          let each = average(day)
  step 7   main.blood:50  returned to report                           let day = close(orders)
  step 25  main.blood:34  last_refund: arrived broken -> wrong colour  day.last_refund = .Some(reason.clone())
  step 24  main.blood:33  count: 1 -> 0                                day.count -= 1
  ...
```

It crashed on line 46, but line 33 is what made `count` 0. Delete line 33, run `blood test`, and both tests pass.

Now do the same in your own project: go to its folder and run `backflow test`.

## All the commands

Run it anywhere inside a Blood project. There's nothing to add to your code.

| Command | What it does |
| --- | --- |
| `backflow test` | Finds the first failing test and records it |
| `backflow test "NAME"` | Records that test, whether it passes or fails |
| `backflow run [ENTRY] -- ARGS` | Records a program |
| `backflow view` | Opens the recording in your browser |
| `backflow why NAME` | Follows a value back through every call that passed, returned or changed it |
| `backflow show [STEP]` | Prints the code, values and calls at a step |
| `backflow check` | Says how much of the project can be recorded |

`backflow help` lists the options. For an infinite loop, use `backflow run --timeout 5`: it stops the program and shows
what it was doing.

In the browser, `←` and `→` step, `Shift` skips over calls, `↑` goes to the caller and `/` finds a value. Click a line
number to go back to when that line last ran, and click a value to see where it came from.

`backflow view --out bug.html` writes one file that needs nothing else, so you can attach a bug to an issue. It contains
your source and the values it shows, so read it before you share it.

## Coding agents

Every command takes `--json`. An agent can ask what a value was and where it came from, instead of adding prints and
running again. [`SKILL.md`](SKILL.md) tells it how.

## How it works

Blood's debug information doesn't cover enums, `Option`, `Box` or many loop variables yet, so a debugger that relies on it
can't show them. Backflow doesn't use it.

1. It copies your project to a cache folder. It never writes to the project itself.
2. In the copy, it adds a small probe after each statement, which prints the variables that statement may have changed.
3. It asks the compiler. Blood's ownership rules mean that some probes aren't allowed: the value may have moved, or have no
   way to be printed. Backflow reads each refusal, changes or removes that probe, and asks again until the copy compiles.
4. It runs the copy, and turns what the probes print into a recording.

The compiler decides which probes are safe, so Backflow doesn't have to guess at Blood's rules.

### Does it work on real code?

This is `backflow check` on eleven public projects, about 132,000 lines in all, with Blood 0.0.28 on an Apple silicon Mac on
31 December 2026. They were compiled with their probes, not run.

| Project | Lines | Statements | Values | First time | Again |
| --- | ---: | ---: | ---: | ---: | ---: |
| [blood-i18n](https://github.com/FernandoX7/blood-i18n) | 45,698 | 24,852 of 24,887 | 18,581 of 20,488 | 241 s | 0.19 s |
| [osm_xml](https://github.com/Ftoy99/osm_xml) | 20,268 | 11,086 of 11,086 | 9,065 of 9,897 | 17 s | 0.10 s |
| [llama.blood](https://github.com/Heman10x-NGU/llama.blood) | 15,252 | 8,703 of 8,703 | 7,492 of 7,794 | 40 s | 0.09 s |
| [biopsy](https://github.com/AhmetSIRIM/biopsy) | 13,302 | 7,096 of 7,096 | 6,768 of 6,904 | 11 s | 0.05 s |
| [tourniquet](https://github.com/Andrea-Cavallo/tourniquet) | 12,370 | 7,911 of 7,911 | 5,777 of 6,564 | 90 s | 0.18 s |
| [opendrive_xml](https://github.com/Ftoy99/opendrive_xml) | 7,670 | 4,336 of 4,336 | 4,022 of 4,120 | 7 s | 0.04 s |
| [tahlil](https://github.com/AhmetSIRIM/tahlil) | 5,729 | 3,463 of 3,463 | 2,165 of 2,237 | 4 s | 0.04 s |
| [Aorta](https://github.com/CoreyRo/Aorta) | 4,811 | 3,050 of 3,050 | 1,602 of 1,756 | 2 s | 0.07 s |
| [bloodshell](https://github.com/0x7C2f/bloodshell) | 3,085 | 1,770 of 1,770 | 1,059 of 1,226 | 53 s | 0.10 s |
| [bgzip](https://github.com/ChargingTrex/bgzip) | 2,136 | 1,054 of 1,054 | 763 of 763 | 1 s | 0.02 s |
| [serum](https://github.com/JRH89/serum) | 1,589 | 996 of 996 | 764 of 784 | 3 s | 0.02 s |

"Statements" are the ones Backflow puts a probe on. The next section lists the code it leaves alone. The first time is slow
because the compiler checks the project several times. After that, only files you change are settled again.

Ten other projects couldn't be tried: seven are pinned to an older Blood, Blood Browser among them, and three don't compile
with 0.0.28.

To check that probes don't change what a program does, Backflow's own tests also run with probes in every function
([`tests/e2e.sh`](tests/e2e.sh)).

## Limits

- **It's slow in tight loops.** Each step costs about 1.7 µs. A loop that took 0.02 s took 2.5 s to record.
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
- **Platforms:** every change is tested on macOS and Linux (Ubuntu 24.04). Windows isn't supported.

Blood changes quickly and so will this. If Backflow says it couldn't add its probes, that's a bug in Backflow: please open an
issue with the `settling.log` from the project's folder in `~/.cache/backflow`.

## Work on it

```sh
blood test && blood lint
blood build -o backflow && sh tests/e2e.sh ./backflow
```

| File | What it does |
| --- | --- |
| `lex.blood`, `weave.blood` | Reads Blood source and decides where probes go |
| `agree.blood` | Settles the probes with the compiler |
| `runtime.blood` | The code the probes call |
| `record.blood` | Runs the copy and builds the recording |
| `trail.blood` | Follows a value back to where it came from |
| `report.blood`, `page.blood` | Terminal, JSON and HTML output |
| `viewer/viewer.html` | The viewer. Run `sh tools/embed.sh` after changing it |

[CONTRIBUTING.md](CONTRIBUTING.md) says how to send a change, and [SECURITY.md](SECURITY.md) how to report a problem privately.

## Licence

[MIT](LICENSE), by [Kishan Ojha](https://github.com/Kishann911). [NOTICE.md](NOTICE.md) covers the Blood logo.

Backflow is an independent community project. It isn't affiliated with Anomaly or the Blood project.
