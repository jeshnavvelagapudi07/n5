"""Production-readiness register → human-readable checklist.

The register (docs/audit/register.json) is the source of truth. This script checks every item
has all fields and valid values, then writes docs/production/MASTER_CHECKLIST.md.

  python3 -I tools/audit_checklist.py          # rewrite CHECKLIST.md
  python3 -I tools/audit_checklist.py --check  # fail if CHECKLIST.md is out of date (CI)
"""
import json
import os
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(ROOT, "docs", "audit", "register.json")
OUT = os.path.join(ROOT, "docs", "production", "MASTER_CHECKLIST.md")
FIELDS = ["id", "category", "requirement", "reference", "status", "priority", "severity", "launch_blocking", "location",
          "evidence", "existing", "missing", "remediation", "complexity", "dependencies", "acceptance", "verification"]
SEVERITIES = ["Critical", "High", "Medium", "Low", "Info"]
COMPLEXITY = ["S", "M", "L", "-"]


def load():
    d = json.load(open(REG, encoding="utf-8"))
    errors, seen = [], set()
    for it in d["items"]:
        missing = [f for f in FIELDS if f not in it or it[f] in (None, "")]
        if missing:
            errors.append(f"{it.get('id', '?')}: missing {', '.join(missing)}")
        if it.get("id") in seen:
            errors.append(f"{it['id']}: duplicate id")
        seen.add(it.get("id"))
        if it.get("status") not in d["statuses"]:
            errors.append(f"{it.get('id')}: bad status {it.get('status')!r}")
        if it.get("priority") not in d["priorities"]:
            errors.append(f"{it.get('id')}: bad priority {it.get('priority')!r}")
        if it.get("severity") not in SEVERITIES:
            errors.append(f"{it.get('id')}: bad severity {it.get('severity')!r}")
        if it.get("complexity") not in COMPLEXITY:
            errors.append(f"{it.get('id')}: bad complexity {it.get('complexity')!r}")
        if not isinstance(it.get("launch_blocking"), bool):
            errors.append(f"{it.get('id')}: launch_blocking must be true/false")
        if it.get("status") == "PASS" and it.get("launch_blocking"):
            errors.append(f"{it.get('id')}: a PASS item can't block launch")
    if errors:
        sys.exit("register.json problems:\n  " + "\n  ".join(errors))
    return d


AREAS = [("Application security", ["SEC-"]), ("Authentication & sessions", ["AUTH-"]), ("Authorization", ["AZ-"]),
         ("API quality & data integrity", ["API-", "SYNC-", "CLK-", "ROB-"]), ("Database", ["DB-"]), ("Code maintainability & testing", ["CQ-", "FE-03"]),
         ("Exams & learning UX", ["EX-"]), ("Accessibility", ["A11Y-"]), ("Performance", ["FE-01", "FE-02"]),
         ("Scalability", ["SCL-"]), ("Infrastructure", ["INF-"]), ("Deployment & operations", ["OPS-"]),
         ("Privacy", ["PRV-"]), ("Content & IP", ["IP-", "CNT-"]), ("Mobile & stores", ["MOB-"]), ("SEO", ["SEO-"]),
         ("Monetization", ["PAY-"])]
WEIGHT = {"P0": 4, "P1": 3, "P2": 2, "P3": 1}
CREDIT = {"PASS": 1.0, "PARTIAL": 0.5}


def scores(items):
    """Per area: weighted share of applicable checkpoints proven (PASS 1, PARTIAL 0.5, anything unproven 0)."""
    rows = []
    for name, prefixes in AREAS:
        group = [i for i in items if any(i["id"].startswith(p) for p in prefixes)]
        applicable = [i for i in group if i["status"] != "NOT APPLICABLE"]
        blockers = [i["id"] + (" (P0)" if i["priority"] == "P0" else "") for i in group if i["launch_blocking"]]
        if not applicable:
            rows.append((name, None, len(group), blockers))
            continue
        total = sum(WEIGHT[i["priority"]] for i in applicable)
        got = sum(WEIGHT[i["priority"]] * CREDIT.get(i["status"], 0) for i in applicable)
        rows.append((name, round(got / total, 2), len(applicable), blockers))
    return rows


def cell(s):
    return str(s).replace("|", "\\|").replace("\n", " ")


def render(d):
    items = d["items"]
    order = {p: i for i, p in enumerate(d["priorities"])}
    by_status = Counter(i["status"] for i in items)
    blockers = [i for i in items if i["launch_blocking"]]
    lines = [
        "# Production readiness checklist",
        "",
        f"Generated from [docs/audit/register.json](../audit/register.json) by `tools/audit_checklist.py`; edit the register, not this file. "
        f"Baseline commit `{d['baseline_commit']}`, audited {d['audited']}. Full report: [docs/audit/README.md](../audit/README.md). Tasks: [IMPLEMENTATION_TASKS.md](IMPLEMENTATION_TASKS.md).",
        "",
        "Statuses: " + ", ".join(f"{s} {by_status.get(s, 0)}" for s in d["statuses"]) + f" — {len(items)} checkpoints.",
        "",
        f"## Launch blockers ({len(blockers)} open)",
        "",
        "| ID | Priority | Status | Requirement | Next step |",
        "|---|---|---|---|---|",
    ]
    for i in sorted(blockers, key=lambda i: (order[i["priority"]], i["id"])):
        lines.append(f"| {i['id']} | {i['priority']} | {i['status']} | {cell(i['requirement'])} | {cell(i['remediation'])} |")
    lines += ["", "## Readiness scores", "",
              "Weighted share of applicable checkpoints that are proven: PASS = 1, PARTIAL = 0.5, FAIL / NOT VERIFIED / BLOCKED = 0; "
              "weights P0 4, P1 3, P2 2, P3 1. Not averaged on purpose: an area with an open P0 is blocked whatever its score.", "",
              "| Area | Score | Applicable checkpoints | Open launch blockers |", "|---|---|---|---|"]
    for name, sc, n, bl in scores(items):
        lines.append(f"| {name} | {'n/a' if sc is None else f'{sc:.2f}'} | {n} | {', '.join(bl) or '—'} |")
    lines += ["", "## All checkpoints by priority", ""]
    for p in d["priorities"]:
        group = sorted((i for i in items if i["priority"] == p), key=lambda i: i["id"])
        if not group:
            continue
        lines += [f"### {p}", "", "| ID | Category | Requirement | Status | Severity | Blocks launch | Where |", "|---|---|---|---|---|---|---|"]
        for i in group:
            lines.append(f"| [{i['id']}](#{i['id'].lower()}) | {cell(i['category'])} | {cell(i['requirement'])} | {i['status']} | {i['severity']} | "
                         f"{'yes' if i['launch_blocking'] else 'no'} | {cell(i['location'])} |")
        lines.append("")
    lines += ["## Details", ""]
    for i in sorted(items, key=lambda i: i["id"]):
        lines += [
            f"### {i['id']}",
            "",
            f"**{i['requirement']}** — {i['category']} · {i['priority']} · {i['status']} · severity {i['severity']} · "
            f"{'blocks launch' if i['launch_blocking'] else 'does not block launch'} · complexity {i['complexity']}",
            "",
            f"- Reference: {i['reference']}",
            f"- Where: {i['location']}",
            f"- Evidence: {i['evidence']}",
            f"- Existing: {i['existing']}",
            f"- Missing: {i['missing']}",
            f"- Remediation: {i['remediation']}",
            f"- Depends on: {i['dependencies']}",
            f"- Accepted when: {i['acceptance']}",
            f"- Verified by: {i['verification']}",
            "",
        ]
    return "\n".join(lines)


def main():
    text = render(load())
    if "--check" in sys.argv:
        current = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
        if current != text:
            sys.exit("docs/production/MASTER_CHECKLIST.md is out of date: run python3 -I tools/audit_checklist.py")
        print("audit checklist up to date")
        return
    open(OUT, "w", encoding="utf-8").write(text)
    print(f"wrote {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main()
