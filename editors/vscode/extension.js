// The editor's side of Backflow. Everything about the recording itself comes from `backflow dap`.
const vscode = require("vscode");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");

const INSTALL = "curl -fsSL https://raw.githubusercontent.com/Kishann911/backflow/main/install.sh | sh";

/** The backflow program, or undefined. An editor started from the dock doesn't have the shell's PATH. */
function program() {
  const set = vscode.workspace.getConfiguration("backflow").get("path");
  if (set) return set.replace(/^~(?=\/)/, os.homedir());
  const folders = (process.env.PATH || "").split(path.delimiter).concat(path.join(os.homedir(), ".local", "bin"), "/usr/local/bin", "/opt/homebrew/bin");
  for (const folder of folders) {
    if (!folder) continue;
    const at = path.join(folder, "backflow");
    try {
      fs.accessSync(at, fs.constants.X_OK);
      return at;
    } catch {}
  }
}

async function missing() {
  const pick = await vscode.window.showErrorMessage("Backflow isn't installed, or isn't where this extension looks for it.", "Show How to Install", "Set Its Path");
  if (pick === "Set Its Path") vscode.commands.executeCommand("workbench.action.openSettings", "backflow.path");
  if (pick === "Show How to Install") {
    // Typed out but not run: it's the person's decision.
    const terminal = vscode.window.createTerminal("Install Backflow");
    terminal.show();
    terminal.sendText(INSTALL, false);
  }
}

/** A folder inside the project that the person is looking at. */
function folder() {
  const editor = vscode.window.activeTextEditor;
  if (editor && editor.document.languageId === "blood" && editor.document.uri.scheme === "file") return path.dirname(editor.document.uri.fsPath);
  const first = (vscode.workspace.workspaceFolders || [])[0];
  return first && first.uri.fsPath;
}

async function start(config) {
  await vscode.workspace.saveAll(false);
  const cwd = config.cwd || folder();
  if (!cwd) return vscode.window.showErrorMessage("Open a Blood project first.");
  return vscode.debug.startDebugging(vscode.workspace.getWorkspaceFolder(vscode.Uri.file(cwd)), { type: "backflow", request: "launch", ...config, cwd });
}

/** The tests and mains of a file: what they're called in full, and where they are. */
function runnable(text) {
  const found = [];
  let space = "";
  text.split(/\r?\n/).forEach((line, at) => {
    const n = /^\s*namespace\s+([\w.]+)/.exec(line);
    if (n) space = n[1] + ".";
    const t = /^\s*test\s+"((?:[^"\\]|\\.)*)"/.exec(line);
    if (t) found.push({ line: at, test: space + t[1].replace(/\\(.)/g, "$1") });
    else if (/^\s*pub\s+fn\s+main\s*\(/.test(line)) found.push({ line: at, entry: space + "main" });
  });
  return found;
}

/** The words on a line that could be variables, leaving out comments and plain text in strings. */
function words(line) {
  const out = [];
  const code = line.replace(/\/\/.*$/, "");
  const plain = code.replace(/"(?:[^"\\]|\\.)*"/g, (s) => s.replace(/\$\{[^}]*\}|\$\w+|[^$]/g, (x) => (x.length > 1 ? x : " ")));
  for (const m of plain.matchAll(/(?<![\w.])[a-z_]\w*/g)) if (plain[m.index + m[0].length] !== "(") out.push({ at: m.index, word: m[0] });
  return out;
}

/** The variable under the cursor, with the fields up to there: `day.count`. */
function underCursor(editor) {
  const range = editor.document.getWordRangeAtPosition(editor.selection.active, /[A-Za-z_]\w*(?:\.\w+)*/);
  if (!range) return;
  const text = editor.document.getText(range);
  const upto = editor.selection.active.character - range.start.character;
  const end = text.slice(upto).search(/\./);
  return end < 0 ? text : text.slice(0, upto + end);
}

function activate(context) {
  const add = (...x) => context.subscriptions.push(...x);
  const command = (name, run) => add(vscode.commands.registerCommand("backflow." + name, run));

  add(
    vscode.debug.registerDebugAdapterDescriptorFactory("backflow", {
      createDebugAdapterDescriptor(session) {
        const at = program();
        if (!at) {
          missing();
          return undefined;
        }
        return new vscode.DebugAdapterExecutable(at, ["dap"], { cwd: session.configuration.cwd });
      },
    }),
    vscode.debug.registerDebugConfigurationProvider("backflow", {
      // Pressing F5 with no launch.json sends an empty configuration.
      resolveDebugConfiguration(_folder, config) {
        if (!config.type) Object.assign(config, { type: "backflow", request: "launch", name: "Rewind the failing test", mode: "test" });
        if (!config.cwd) config.cwd = folder();
        return config.cwd ? config : undefined;
      },
    }),
    vscode.languages.registerCodeLensProvider({ language: "blood", scheme: "file" }, {
      provideCodeLenses(document) {
        if (!vscode.workspace.getConfiguration("backflow").get("codeLens")) return [];
        return runnable(document.getText()).map(
          (x) => new vscode.CodeLens(new vscode.Range(x.line, 0, x.line, 0), { title: "$(debug-reverse-continue) Rewind", tooltip: "Record it with Backflow, then step through it in either direction", command: "backflow.test", arguments: [x, path.dirname(document.uri.fsPath)] })
        );
      },
    }),
    vscode.languages.registerInlineValuesProvider({ language: "blood", scheme: "file" }, {
      provideInlineValues(document, view, at) {
        const last = at.stoppedLocation.end.line;
        let first = last;
        while (first > 0 && !/^\s*(pub\s+|priv\s+)?(fn|test)\b/.test(document.lineAt(first).text)) first--;
        const out = [];
        for (let n = Math.max(first, view.start.line); n <= last; n++)
          for (const w of words(document.lineAt(n).text)) out.push(new vscode.InlineValueVariableLookup(new vscode.Range(n, w.at, n, w.at + w.word.length), w.word, true));
        return out;
      },
    })
  );

  command("test", (x, cwd) => start(x.test ? { name: x.test, mode: "test", test: x.test, cwd } : { name: x.entry, mode: "run", entry: x.entry, cwd }));
  command("failing", () => start({ name: "Rewind the failing test", mode: "test" }));
  command("program", () => start({ name: "Rewind the program", mode: "run" }));
  command("last", () => start({ name: "The last recording", mode: "last" }));

  // Where the recording is, and a way to jump.
  const place = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  place.command = "backflow.goto";
  place.tooltip = "Go to another step of the recording";
  let position;
  add(
    place,
    vscode.debug.onDidReceiveDebugSessionCustomEvent((e) => {
      if (e.event !== "backflow/position") return;
      position = e.body;
      place.text = `$(history) Step ${position.step} of ${position.steps}`;
      place.show();
    }),
    vscode.debug.onDidTerminateDebugSession((s) => s.type === "backflow" && place.hide())
  );
  command("goto", async () => {
    const session = vscode.debug.activeDebugSession;
    if (!session || session.type !== "backflow" || !position) return;
    const typed = await vscode.window.showInputBox({ prompt: `A step from 1 to ${position.steps}`, value: String(position.step), validateInput: (v) => (/^\d+$/.test(v) && +v >= 1 && +v <= position.steps ? undefined : `A number from 1 to ${position.steps}`) });
    if (typed) session.customRequest("backflow/goto", { step: +typed });
  });

  // Every place a value came from. Picking one goes back to that moment.
  const mark = vscode.window.createTextEditorDecorationType({ isWholeLine: true, backgroundColor: new vscode.ThemeColor("editor.rangeHighlightBackground") });
  add(mark);
  command("why", async (picked) => {
    const session = vscode.debug.activeDebugSession;
    if (!session || session.type !== "backflow") return;
    const editor = vscode.window.activeTextEditor;
    const name = picked && picked.variable ? picked.variable.evaluateName || picked.variable.name : editor && underCursor(editor);
    if (!name) return vscode.window.showInformationMessage("Put the cursor on a variable first.");
    const { trail } = await session.customRequest("backflow/why", { name });
    if (!trail.length) return vscode.window.showInformationMessage(`No variable called ${name} was recorded before this point.`);
    const list = vscode.window.createQuickPick();
    list.title = `Where ${name} came from, newest first`;
    list.placeholder = "Pick a place to go back to it";
    list.matchOnDetail = list.matchOnDescription = true;
    list.items = trail.map((h) => ({ label: h.says, description: `${path.basename(h.path)}:${h.line}  ${h.step ? "step " + h.step : "before the recording"}`, detail: h.source, hop: h }));
    let shown;
    list.onDidChangeActive(async ([item]) => {
      if (!item) return;
      const at = new vscode.Range(item.hop.line - 1, 0, item.hop.line - 1, 0);
      try {
        shown = await vscode.window.showTextDocument(vscode.Uri.file(item.hop.path), { preserveFocus: true, preview: true, selection: at });
        shown.setDecorations(mark, [at]);
      } catch {}
    });
    list.onDidAccept(() => {
      const [item] = list.selectedItems;
      list.hide();
      if (item && item.hop.step) session.customRequest("backflow/goto", { step: item.hop.step });
    });
    list.onDidHide(() => {
      if (shown) shown.setDecorations(mark, []);
      list.dispose();
    });
    list.show();
  });

  // Lines the tests run, drawn beside the code.
  const bar = (color) => vscode.window.createTextEditorDecorationType({ isWholeLine: true, borderStyle: "solid", borderWidth: "0 0 0 3px", borderColor: new vscode.ThemeColor(color), overviewRulerColor: new vscode.ThemeColor(color), overviewRulerLane: vscode.OverviewRulerLane.Left });
  const ran = bar("testing.iconPassed");
  const idle = bar("testing.iconFailed");
  let lines = new Map();
  const draw = () => {
    for (const editor of vscode.window.visibleTextEditors) {
      const known = lines.get(editor.document.uri.fsPath) || [];
      const ranges = (hit) => known.filter((l) => l.hit === hit).map((l) => new vscode.Range(l.line - 1, 0, l.line - 1, 0));
      editor.setDecorations(ran, ranges(true));
      editor.setDecorations(idle, ranges(false));
    }
  };
  add(ran, idle, vscode.window.onDidChangeVisibleTextEditors(draw));
  command("uncover", () => {
    lines = new Map();
    draw();
  });
  command("cover", async () => {
    const at = program();
    const cwd = folder();
    if (!at) return missing();
    if (!cwd) return vscode.window.showErrorMessage("Open a Blood project first.");
    await vscode.workspace.saveAll(false);
    await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Backflow: running the tests to see which lines they run" }, async () => {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "backflow-")), "lcov.info");
      const said = await new Promise((done) => execFile(at, ["cover", "--json", "--lcov", file], { cwd, maxBuffer: 1 << 26 }, (_e, out, err) => done({ out, err })));
      if (!fs.existsSync(file)) return vscode.window.showErrorMessage("Backflow: " + (said.err.trim().split("\n")[0] || "nothing was measured"));
      const root = projectRoot(cwd);
      lines = new Map();
      let now;
      for (const l of fs.readFileSync(file, "utf8").split("\n")) {
        if (l.startsWith("SF:")) lines.set(path.join(root, l.slice(3)), (now = []));
        const d = /^DA:(\d+),(\d+)/.exec(l);
        if (d) now.push({ line: +d[1], hit: +d[2] > 0 });
      }
      fs.rmSync(path.dirname(file), { recursive: true, force: true });
      draw();
      const r = JSON.parse(said.out);
      vscode.window.setStatusBarMessage(`$(beaker) The tests run ${r.ran} of ${r.lines} lines (${r.lines ? Math.floor((r.ran * 100) / r.lines) : 100}%)`, 15000);
    });
  });

  command("dev", () => {
    const at = program();
    if (!at) return missing();
    const terminal = vscode.window.createTerminal({ name: "Backflow", cwd: folder(), shellPath: at, shellArgs: ["dev"], iconPath: new vscode.ThemeIcon("history") });
    terminal.show(true);
  });
}

/** The folder Backflow calls the project: the nearest workspace.blood, or else the nearest package.blood. */
function projectRoot(from) {
  let found;
  for (let at = fs.realpathSync(from); ; at = path.dirname(at)) {
    if (fs.existsSync(path.join(at, "workspace.blood"))) return at;
    if (!found && fs.existsSync(path.join(at, "package.blood"))) found = at;
    if (path.dirname(at) === at) return found || from;
  }
}

module.exports = { activate, deactivate() {}, runnable, words, projectRoot };
