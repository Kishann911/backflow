# Changelog

## 0.2.0, 1 January 2027

Backflow is now a kit: one program for your terminal, editor, coding agent and pull requests.

New

- `backflow dev` checks and tests on every save, and explains what fails.
- `backflow cover` shows which lines the tests run. It writes LCOV, and `--min` fails below a percentage.
- `backflow dap` lets editors step back and run in reverse. There's a VS Code extension, and a setup for Neovim.
- `backflow mcp` gives coding agents four tools to look inside a run.
- A GitHub Action marks the line that failed, explains it, and keeps the recording.
- A failure now says where the values on that line came from.
- The installer downloads a ready-made program, and checks it. Blood is still needed to record.

Faster

- Recording a test settles only the code that test can reach. The first one in bloodshell went from 53 s to 9 s, and in blood-i18n
  (45,698 lines) from 241 s to 43 s.
- After an edit, only the functions you changed are settled again. It used to be whole files.

Changed

- `backflow test` exits with 0 when every test passes. It used to exit with 1.

Fixed

- Names from a `match` arm no longer reach the code after it, which made large projects take extra rounds.
- The methods of a `layer` are recorded when only one test is.

## 0.1.0, 31 December 2026

The first release, for Blood 0.0.28.

- `backflow test` and `backflow run` record a test or a program.
- `backflow view` steps through a recording in the browser, forwards and backwards.
- `backflow why` follows a value back to where it came from.
- `backflow show` prints a step in the terminal.
- `backflow check` says how much of a project can be recorded.
- Every command takes `--json`.
