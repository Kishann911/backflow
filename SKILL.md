---
name: backflow
description: Find out why a Blood test or program fails by recording it and reading its values at any step, instead of adding dbg calls and running again. Use when a Blood test fails, traps, hangs or gives a wrong value and the cause isn't clear from the message.
---

# Debugging Blood with Backflow

If you have the `backflow` MCP tools (`record_test`, `record_program`, `why`, `show_step`), use those and follow the same steps.

Run these inside the Blood project. Backflow works on a copy and doesn't change the project.

1. Record the failure.
   - `backflow test --json` finds the first failing test and records it. `backflow test "NAME" --json` records one test.
   - `backflow run --json -- ARGS` records a program. Add `--timeout 5` if it hangs.
   - The answer has the `outcome`, the last `step`, its `function`, `path`, `line` and `source`, the `values` there, and
     `called_from`.
2. Pick the value that is wrong and ask where it came from: `backflow why NAME --json`.
   - `trail` is newest first. `kind` is `set` where the value was made, `in` where it was passed in, `returned` where a call
     returned it, and `during` where a call changed it in place.
   - Look for the first `set` where `value` is wrong and `was` is right. That line is usually the cause.
3. Look around that moment: `backflow show STEP --json`. It gives the values just before that line ran.
4. Fix the cause, then run `blood test`.

`backflow why NAME --step N` asks the same question from an earlier step.

Notes

- A run that fails exits with 1, and so does a problem with recording it. With `--json`, a recording prints JSON on stdout
  and a problem prints text on stderr.
- `backflow cover --json` lists the lines no test runs, which helps when you write tests for a change.
- `value` is what Blood's `Show` prints, cut at 2,000 bytes. Strings inside structs have no quotes.
- Recordings hold real values. Don't post one publicly without reading it.
