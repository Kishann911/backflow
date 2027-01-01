#!/usr/bin/env python3
"""Talks to `backflow mcp` the way a coding agent does, and checks the answers. Usage: agent.py PATH/TO/backflow"""
import json, os, subprocess, sys

top = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
bad = 0


def expect(name, ok, got=None):
    global bad
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else f": {got}"))
    bad |= not ok


new = {"_meta": {"io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {}}}
refund = {"project": os.path.join(top, "examples", "refund")}


def call(tool, meta=None, **arguments):
    return ("tools/call", {"name": tool, "arguments": {**refund, **arguments}, **(meta or {})})


asked = [
    ("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "test", "version": "1"}}),
    ("tools/list", {}),
    ("server/discover", new),
    ("tools/list", new),
    call("record_test", new),
    call("why", name="day.count"),
    call("show_step", step=20),
    call("why", name="nothing"),
    call("record_program"),
    call("nope"),
    ("tools/list", {"_meta": {"io.modelcontextprotocol/protocolVersion": "1900-01-01"}}),
    ("server/discover", {}),
    ("resources/list", {}),
]
lines = [json.dumps({"jsonrpc": "2.0", "id": i, "method": m, "params": p}) for i, (m, p) in enumerate(asked)]
lines.insert(1, json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}))
lines.append("not json")
p = subprocess.run([sys.argv[1], "mcp"], input="\n".join(lines) + "\n", capture_output=True, text=True, cwd=top)
out = [json.loads(line) for line in p.stdout.splitlines()]
expect("one answer each, and none to a notification", len(out) == len(asked) + 1, len(out))
r = [m.get("result") or m.get("error") for m in out]
text = lambda i: r[i]["content"][0]["text"]
expect("the older opening gets the version it asked for", r[0]["protocolVersion"] == "2025-06-18" and "tools" in r[0]["capabilities"], r[0])
expect("tools are listed", [t["name"] for t in r[1]["tools"]] == ["record_test", "record_program", "why", "show_step"] and "resultType" not in r[1], r[1])
expect("the newer protocol is found", r[2]["supportedVersions"] == ["2026-07-28"] and r[2]["resultType"] == "complete" and r[2]["ttlMs"] > 0, r[2])
expect("and lists the same tools", r[3]["tools"] == r[1]["tools"] and r[3]["cacheScope"] == "public", r[3])
expect("a failing test is recorded and explained", "division_by_zero at main.blood:46" in text(4) and "last changed at main.blood:33" in text(4) and not r[4]["isError"], r[4])
expect("one field is followed", "count: 1 -> 0" in text(5) and "total" not in text(5).split("\n")[3], text(5))
expect("any step can be read", "step 20 of 28" in text(6), text(6))
expect("an unknown name is a tool's error", r[7]["isError"], r[7])
expect("a program is recorded with what it printed", "2 orders, 1075 cents each" in text(8), r[8])
expect("an unknown tool is the caller's error", r[9]["code"] == -32602, r[9])
expect("an unknown version is refused with the known one", r[10]["code"] == -32022 and r[10]["data"]["supported"] == ["2026-07-28"], r[10])
expect("a request without its version is refused", r[11]["code"] == -32602, r[11])
expect("so is an unknown method", r[12]["code"] == -32601, r[12])
expect("and anything but JSON", r[13]["code"] == -32700, r[13])
expect("stderr stays quiet", p.stderr == "", p.stderr)
sys.exit(1 if bad else 0)
