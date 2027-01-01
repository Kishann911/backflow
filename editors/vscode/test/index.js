// Runs inside VS Code. Start it with: sh test/run.sh PATH/TO/backflow
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vscode = require("vscode");

const refund = path.resolve(__dirname, "../../../examples/refund");
const main = vscode.Uri.file(path.join(refund, "main.blood"));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function until(what, check, ms = 40000) {
  const end = Date.now() + ms;
  for (;;) {
    const got = await check();
    if (got) return got;
    if (Date.now() > end) throw new Error("waited too long for " + what);
    await wait(100);
  }
}

exports.run = async function () {
  const log = [];
  const ok = (name) => log.push("ok   " + name);
  try {
    await vscode.workspace.getConfiguration("backflow").update("path", process.env.BACKFLOW_BIN, vscode.ConfigurationTarget.Global);
    const document = await vscode.workspace.openTextDocument(main);
    const editor = await vscode.window.showTextDocument(document);
    assert.strictEqual(document.languageId, "blood");

    const lenses = await until("code lenses", async () => {
      const all = await vscode.commands.executeCommand("vscode.executeCodeLensProvider", main);
      return all && all.length ? all : undefined;
    });
    assert.deepStrictEqual(lenses.map((l) => l.range.start.line + 1), [55, 60, 64]);
    ok("Rewind is above main and each test");

    let stops = 0;
    let session;
    vscode.debug.registerDebugAdapterTrackerFactory("backflow", { createDebugAdapterTracker: (s) => ({ onDidSendMessage: (m) => m.event === "stopped" && ((session = s), stops++) }) });
    const top = async () => (await session.customRequest("stackTrace", { threadId: 1 })).stackFrames[0];
    const act = async (command) => {
      const before = stops;
      await vscode.commands.executeCommand("workbench.action.debug." + command);
      await until(command, () => stops > before);
      return top();
    };

    await vscode.commands.executeCommand(lenses[2].command.command, ...lenses[2].command.arguments);
    await until("the failure", () => stops === 1);
    let at = await top();
    assert.strictEqual(at.line, 46);
    ok("the lens records the test and stops at the failure");
    await until("the editor to follow", () => vscode.window.activeTextEditor && vscode.window.activeTextEditor.selection.active.line === 45);
    ok("the editor shows the line");

    const back = await act("stepBack");
    assert.ok(back.line < 46 || back.name !== at.name, JSON.stringify(back));
    ok("step back works");
    const forth = await act("stepOver");
    assert.strictEqual(forth.line, 46);
    ok("and so does step over");

    vscode.debug.addBreakpoints([new vscode.SourceBreakpoint(new vscode.Location(main, new vscode.Position(32, 0)))]);
    await wait(500);
    at = await act("reverseContinue");
    assert.strictEqual(at.line, 33);
    ok("running in reverse stops at a breakpoint");

    const { trail } = await session.customRequest("backflow/why", { name: "day.count" });
    assert.ok(trail.length);
    ok("a value's history is there to pick from");

    const values = await vscode.commands.executeCommand("vscode.executeInlineValueProvider", main, new vscode.Range(0, 0, 68, 0), { frameId: 1, stoppedLocation: new vscode.Range(32, 0, 32, 0) });
    assert.ok(values.some((v) => v.variableName === "day"), JSON.stringify(values));
    ok("values are shown beside the code");
    if (process.env.BACKFLOW_HOLD) await wait(+process.env.BACKFLOW_HOLD);
    await vscode.debug.stopDebugging();
    await until("the session to end", () => !vscode.debug.activeDebugSession, 5000);
    ok("stopping ends the session");

    editor.selection = new vscode.Selection(0, 0, 0, 0);
    await vscode.commands.executeCommand("backflow.cover");
    ok("coverage can be drawn");
    fs.writeFileSync(process.env.BACKFLOW_LOG, log.join("\n") + "\npassed\n");
  } catch (e) {
    fs.writeFileSync(process.env.BACKFLOW_LOG, log.join("\n") + "\nFAIL " + (e.stack || e) + "\n");
    throw e;
  }
};
