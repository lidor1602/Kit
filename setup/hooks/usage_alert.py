"""Claude usage alert in every Claude Code chat: a visible note each time the 5-hour or weekly
window crosses another 20% (20/40/60/80/100), once per chat. Hook: UserPromptSubmit + SessionStart.

Reads the account usage endpoint at most every 5 minutes;
any failure stays silent so a chat is never blocked.
"""

import json
import sys
import time
import urllib.request
from datetime import datetime
from pathlib import Path

HOME = Path.home() / ".claude"
CACHE = HOME / ".usage-alert.json"
STEP, TTL, KEEP = 20, 300, 7 * 86400
LABELS = {"five_hour": "5-hour", "seven_day": "weekly"}


def fetch() -> dict:
    tok = json.loads((HOME / ".credentials.json").read_text())["claudeAiOauth"]["accessToken"]
    req = urllib.request.Request(
        "https://api.anthropic.com/api/oauth/usage",
        headers={"Authorization": "Bearer " + tok, "anthropic-beta": "oauth-2025-04-20"},
    )
    with urllib.request.urlopen(req, timeout=8) as r:
        d = json.load(r)
    return {k: d[k] for k in LABELS if d.get(k)}


def alerts(windows: dict, seen: dict) -> tuple[list[str], dict]:
    """Lines for windows past a new 20% step since this chat last saw them, plus the new steps."""
    out, steps = [], {}
    for k, w in windows.items():
        pct = float(w.get("utilization") or 0)
        steps[k] = int(pct // STEP) * STEP
        if steps[k] > seen.get(k, 0):
            when = w.get("resets_at")
            reset = f", resets {datetime.fromisoformat(when).astimezone():%H:%M}" if when else ""
            out.append(f"{LABELS[k]} at {pct:.0f}%{reset}")
    return out, steps


def main() -> None:
    session = json.load(sys.stdin).get("session_id", "?")
    now = time.time()
    state = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    if now - state.get("at", 0) > TTL:
        state.update(at=now, windows=fetch())
    chats = {s: v for s, v in state.get("chats", {}).items() if now - v.get("t", 0) < KEEP}
    lines, steps = alerts(state["windows"], chats.get(session, {}))
    chats[session] = {**steps, "t": now}
    CACHE.write_text(json.dumps({**state, "chats": chats}))
    if lines:
        top = max(float(w.get("utilization") or 0) for w in state["windows"].values())
        tail = " The VPS build stops at 90%." if top < 90 else " The build is paused; you're in your last 10%."
        print(json.dumps({"systemMessage": "📊 Claude usage: " + "; ".join(lines) + "." + tail}))


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        w = {"five_hour": {"utilization": 43.0, "resets_at": None}, "seven_day": {"utilization": 12.0}}
        a, s = alerts(w, {"five_hour": 20})
        assert a == ["5-hour at 43%"] and s == {"five_hour": 40, "seven_day": 0}, (a, s)
        assert alerts(w, {"five_hour": 40})[0] == []
        print("ok")
    else:
        try:
            main()
        except Exception:
            pass  # never block a chat over an alert
