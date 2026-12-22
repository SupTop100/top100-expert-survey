# -*- coding: utf-8 -*-
"""Сводка опроса экспертов: python3 tools/survey_summary.py [--file ответы.json] [--cut "2026-12-26 18:00"]

Без --file читает ответы с сервера бота-помощника (GET /survey/results). Ключ берёт из
~/.config/top100/helper_bot.env (ADMIN_KEY) и никуда его не печатает. Формулировки — из questions.js.
Эксперты = ссылка из канала (channel) и без метки (direct), коллеги (team) — отдельно.
Ответы позже среза (по умолчанию config.js → closeAt) в сводку не идут, их число печатаем.
"""
import argparse
import json
import os
import re
import sys
import urllib.request
from collections import Counter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://suptop100-top100-helper-bot-01f4.twc1.net/survey/results"


def load_questions():
    s = open(os.path.join(HERE, "questions.js"), encoding="utf-8").read()
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


def default_cut():
    s = open(os.path.join(HERE, "config.js"), encoding="utf-8").read()
    m = re.search(r"closeAt:\s*'(\d{4}-\d\d-\d\d)T(\d\d:\d\d)", s)
    return f"{m.group(1)} {m.group(2)}" if m else "9999-12-31 23:59"


def fetch(survey):
    key = ""
    for line in open(os.path.expanduser("~/.config/top100/helper_bot.env"), encoding="utf-8"):
        if line.strip().startswith("ADMIN_KEY="):
            key = line.split("=", 1)[1].strip().strip("'\"")
    if not key:
        sys.exit("нет ADMIN_KEY в ~/.config/top100/helper_bot.env")
    req = urllib.request.Request(f"{URL}?key={key}&s={survey}", headers={"User-Agent": "top100-survey-summary"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def pct(k, n):
    return f"{k} из {n}"


def summarize(S, rows, title):
    out = [f"## {title} — ответов: {len(rows)}", ""]
    if not rows:
        return out + ["Ответов нет.", ""]
    for b in S["blocks"]:
        out.append(f"### {b['title']}")
        for q in b["q"]:
            vals = [r["a"][q["id"]] for r in rows if q["id"] in r["a"]]
            n = len(vals)
            out.append(f"**{q['text']}** — ответили {n}")
            if q["type"] in ("scale", "nps"):
                nums = [v for v in vals if isinstance(v, int)]
                na = sum(1 for v in vals if v == "na")
                lo, hi = (1, 5) if q["type"] == "scale" else (0, 10)
                c = Counter(nums)
                if nums:
                    avg = sum(nums) / len(nums)
                    dist = " · ".join(f"{i}: {c[i]}" for i in range(lo, hi + 1) if c[i])
                    out.append(f"- среднее {avg:.1f} из {hi}, оценок: {len(nums)}; {dist}")
                    if q["type"] == "nps":
                        pro = sum(1 for v in nums if v >= 9)
                        det = sum(1 for v in nums if v <= 6)
                        out.append(f"- рекомендуют (9–10): {pro}, нейтральны (7–8): {len(nums) - pro - det}, "
                                   f"не рекомендуют (0–6): {det}; NPS {round(100 * (pro - det) / len(nums))}")
                if na:
                    out.append(f"- «{q.get('na', 'нет ответа')}»: {na}")
            elif q["type"] in ("single", "multi"):
                c = Counter()
                for v in vals:
                    for x in (v if isinstance(v, list) else [v]):
                        c[x] += 1
                none = q.get("none") or []
                order = q["options"] + (none if isinstance(none, list) else [none]) + [x for x in (q.get("other"),) if x]
                for o in order + [x for x in c if x not in order]:
                    if c[o]:
                        out.append(f"- {o}: {pct(c[o], n)}")
                others = [r["a"][q["id"] + "_other"] for r in rows if q["id"] + "_other" in r["a"]]
                for t in others:
                    out.append(f"  - свой вариант: «{t}»")
            elif q["type"] == "text":
                for r in rows:
                    if q["id"] in r["a"]:
                        who = r["a"].get("name")
                        out.append(f"- «{r['a'][q['id']]}»" + (f" — {who}" if who else ""))
            elif q["type"] == "name":
                out += [f"- {t}" for t in vals]
            out.append("")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file")
    ap.add_argument("--cut", default=None)
    args = ap.parse_args()
    S = load_questions()
    cut = args.cut or default_cut()
    data = json.load(open(args.file, encoding="utf-8")) if args.file else fetch(S["id"])
    rows = [r for r in data["answers"] if r["at"] <= cut]
    late = len(data["answers"]) - len(rows)
    experts = [r for r in rows if r["src"] in ("channel", "direct")]
    team = [r for r in rows if r["src"] == "team"]
    src = Counter(r["src"] for r in rows)
    lines = [f"# Опрос «{S['title']}» — итоги на {cut} МСК", "",
             f"Всего ответов до среза: {len(rows)} (из канала {src['channel']}, без метки {src['direct']}, коллеги {src['team']})"
             + (f"; после среза ещё {late} — в сводку не вошли" if late else ""), ""]
    lines += summarize(S, experts, "Эксперты (канал и без метки)")
    lines += summarize(S, team, "Коллеги (проверка, не итоги)")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
