#!/usr/bin/env python3
"""Talks to `backflow dap` the way an editor does, and checks the answers. Usage: editor.py PATH/TO/backflow"""
import json, os, subprocess, sys

top = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
refund = os.path.join(top, "examples", "refund")
main = os.path.join(refund, "main.blood")
bad = 0


def expect(name, ok, got=None):
    global bad
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else f": {got}"))
    bad |= not ok


class Editor:
    def __init__(self, program):
        self.p = subprocess.Popen([program, "dap"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, cwd=top)
        self.seq = 0
        self.events = []

    def read(self):
        size = 0
        while True:
            line = self.p.stdout.readline()
            if not line:
                raise SystemExit("FAIL the adapter stopped early")
            if line.strip() == b"":
                break
            if line.lower().startswith(b"content-length:"):
                size = int(line.split(b":")[1])
        return json.loads(self.p.stdout.read(size))

    def ask(self, command, **arguments):
        self.seq += 1
        body = json.dumps({"seq": self.seq, "type": "request", "command": command, "arguments": arguments}).encode()
        self.p.stdin.write(b"Content-Length: %d\r\n\r\n" % len(body) + body)
        self.p.stdin.flush()
        while True:
            m = self.read()
            if m["type"] == "event":
                self.events.append(m)
            elif m["request_seq"] == self.seq:
                return m

    def wait(self, name):
        while True:
            for i, e in enumerate(self.events):
                if e["event"] == name:
                    return self.events.pop(i).get("body", {})
            self.events.append(self.read())

    def top(self):
        f = self.ask("stackTrace", threadId=1)["body"]["stackFrames"][0]
        return f["name"], f["line"]

    def variables(self, ref=None):
        if ref is None:
            ref = self.ask("scopes", frameId=self.ask("stackTrace", threadId=1)["body"]["stackFrames"][0]["id"])["body"]["scopes"][0]["variablesReference"]
        return {v["name"]: v for v in self.ask("variables", variablesReference=ref)["body"]["variables"]}

    def go(self, command, **arguments):
        r = self.ask(command, threadId=1, **arguments)
        assert r["success"], r
        return self.wait("stopped")


e = Editor(sys.argv[1])
can = e.ask("initialize", adapterID="backflow", linesStartAt1=True)["body"]
expect("it can step back", can["supportsStepBack"] and can["supportsDataBreakpoints"], can)
r = e.ask("launch", cwd=refund, test="no such test")
expect("a launch that can't work says why", not r["success"] and "No test matches" in r["message"], r)
r = e.ask("launch", cwd=refund)
expect("it launches on the failing test", r["success"], r)
e.wait("initialized")
b = e.ask("setBreakpoints", source={"path": main}, breakpoints=[{"line": 33}, {"line": 57}])["body"]["breakpoints"]
expect("a line that ran can hold a breakpoint", b[0]["verified"] and b[0]["line"] == 33, b)
expect("a line that didn't run says so", not b[1]["verified"] and "didn't run" in b[1]["message"], b)
e.ask("configurationDone")
s = e.wait("stopped")
expect("it stops at the failure", s["reason"] == "exception" and s["text"] == "division_by_zero", s)
expect("in the function that failed", e.top() == ("refund.average", 46), e.top())
v = e.variables()
expect("it shows the values there", v["day"]["value"].startswith("Day { count: 0"), v)
f = e.variables(v["day"]["variablesReference"])
expect("a struct opens into its fields", f["count"]["value"] == "0" and f["count"]["evaluateName"] == "day.count", f)
expect("hovering a field works", e.ask("evaluate", expression="day.total", context="hover")["body"]["result"] == "2150")
expect("hovering anything else fails quietly", not e.ask("evaluate", expression="nope()", context="hover")["success"])
x = e.ask("exceptionInfo", threadId=1)["body"]
expect("the exception says where the value came from", "last changed at main.blood:33" in x["details"]["stackTrace"], x)
w = e.ask("backflow/why", name="day.count")["body"]["trail"]
expect("a value's trail has the line that changed it", any(h["line"] == 33 and h["says"] == "count: 1 -> 0" for h in w), w)
d = e.ask("dataBreakpointInfo", name="count", variablesReference=v["day"]["variablesReference"])["body"]
expect("a field can be watched", d["dataId"] == "day.count", d)
e.ask("setBreakpoints", source={"path": main}, breakpoints=[])
expect("and it does change", e.ask("setDataBreakpoints", breakpoints=[{"dataId": "day.count"}])["body"]["breakpoints"][0]["verified"])
s = e.go("reverseContinue")
expect("running backwards stops where it changed", s["reason"] == "data breakpoint" and e.top() == ("refund.add", 33), (s, e.top()))
expect("with the value it had before", e.variables()["day"]["value"].startswith("Day { count: 1"), e.variables())
e.ask("setDataBreakpoints", breakpoints=[])
here = e.top()
e.go("stepBack")
expect("stepping back stays in the function", e.top()[0] == "refund.add" and e.top()[1] < here[1], e.top())
e.go("next")
expect("and forwards again", e.top() == here, e.top())
e.go("stepOut")
expect("stepping out returns to the caller", e.top()[0] != "refund.add", e.top())
s = e.go("reverseContinue")
expect("it runs back to the start", s["description"] == "Start of the recording", s)
s = e.go("continue")
expect("and forwards to the failure", s["reason"] == "exception", s)
c = e.ask("evaluate", expression="why day", context="repl")["body"]["result"]
expect("the console explains a value", "count: 1 -> 0" in c, c)
e.ask("evaluate", expression="goto 20", context="repl")
e.wait("stopped")
t = e.ask("threads")["body"]["threads"][0]["name"]
expect("the console moves to a step", "step 20 of 28" in t, t)
expect("it ends when asked", e.ask("terminate")["success"] and e.wait("terminated") == {} and e.ask("disconnect")["success"])
e.p.stdin.close()
expect("and leaves quietly", e.p.wait(10) == 0)

e = Editor(sys.argv[1])
e.ask("initialize")
r = e.ask("launch", cwd=refund, mode="last", stopAt="start")
e.wait("initialized")
e.ask("configurationDone")
expect("the last recording opens without running anything", e.wait("stopped")["reason"] == "entry")
e.ask("disconnect")
sys.exit(1 if bad else 0)
