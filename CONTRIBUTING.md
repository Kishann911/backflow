# Contributing

The most useful thing you can send is a Blood project that Backflow can't record.

## Report a problem

Open an issue with the command you ran, what it printed, and the versions from `backflow version` and `blood --version`.

If Backflow says it couldn't add its probes, attach `settling.log` from the project's folder in `~/.cache/backflow`. The log
and recordings can contain your source code and values, so read them before you share them.

## Send a change

1. Fork the repository and make a branch.
2. Make the change, with a test. Unit tests sit next to the code; whole programs go in `tests/cases`.
3. Run the checks:

   ```sh
   blood check && blood lint && blood test
   sh tools/embed.sh --check
   blood build -o backflow && sh tests/e2e.sh ./backflow
   ```

4. Open a pull request that says what was wrong and how you know it's fixed.

## Three rules

- Backflow never writes to the project it's debugging, only to its copy.
- The compiler decides which probes are allowed. Don't add special cases that guess at Blood's rules.
- The README claims only what was measured.

`trail.blood` and `follow()` in `viewer/viewer.html` are the same algorithm in two languages. Change both together, then run
`sh tools/embed.sh`.
