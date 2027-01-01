# Backflow for Blood

Debug [Blood](https://github.com/anomalyco/blood) backwards, in VS Code's own debugger.

![The debugger has run in reverse to the line that changed the count](https://raw.githubusercontent.com/Kishann911/backflow/main/docs/assets/vscode.png)

## What you can do

- **Rewind a test.** Click **Rewind** above it. The debugger opens where the test failed.
- **Step back.** Every step has all its values, so you can move in both directions.
- **Run in reverse.** Set a breakpoint, press **Reverse**, and stop at the last time that line ran. In the Variables list, a
  breakpoint on a value stops where it changed.
- **Ask where a value came from.** Right-click a variable and choose **Where Did This Value Come From?** Pick a line to go to it.
- **See what the tests miss.** Run **Backflow: Show Which Lines the Tests Run** from the command palette.
- **Test on every save.** Run **Backflow: Check and Test on Every Save**.

![Every line that changed day.count, newest first](https://raw.githubusercontent.com/Kishann911/backflow/main/docs/assets/vscode-why.png)

## What you need

macOS on Apple silicon or Linux, [Blood](https://github.com/anomalyco/blood) 0.0.28, and Backflow:

```sh
curl -fsSL https://raw.githubusercontent.com/Kishann911/backflow/main/install.sh | sh
```

If the extension can't find it, set **Backflow: Path** in the settings.

This extension doesn't colour Blood code or complete it. It works next to the extensions that do.

## A launch configuration

You don't need one, but you can add it to `.vscode/launch.json`:

```json
{
  "type": "backflow",
  "request": "launch",
  "name": "Rewind the program",
  "mode": "run",
  "args": ["input.txt"],
  "cwd": "${workspaceFolder}"
}
```

`mode` is `test`, `run` or `last`. `last` opens the last recording without running anything.

## Good to know

Your code runs when you rewind it, with its usual effects. Backflow works on a copy, and keeps the recording in
`~/.cache/backflow`. Nothing is sent anywhere. [The limits are listed here.](https://github.com/Kishann911/backflow#limits)
