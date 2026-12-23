#!/usr/bin/env python3
"""Hämtar månadens bönetider från Al-Rahma Borlänges webbplats och sparar dem som JSON.

Användning: python3 verktyg/hamta_bonetider.py <utmapp>

Skriver <utmapp>/ÅÅÅÅ-MM.json för den månad som sidan visar, men bara om alla
kontroller går igenom. Annars avslutas skriptet med felkod och skriver inget,
så att felaktiga tider aldrig hamnar i appen. Bara Pythons standardbibliotek.
"""
import calendar
import datetime as dt
import html
import json
import os
import re
import sys
import urllib.request

KALLA = "https://alrahmaborlange.se/prayer-times"
BONER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]
MANADER = {
    "januari": 1, "februari": 2, "mars": 3, "april": 4, "maj": 5, "juni": 6,
    "juli": 7, "augusti": 8, "september": 9, "oktober": 10, "november": 11, "december": 12,
}
TID = r"(\d{1,2}):(\d{2})\s*([AaPp])\.?\s*[Mm]\.?"


def hamta(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "alrahma-app-bonetider/1.0"})
    with urllib.request.urlopen(req, timeout=30) as svar:
        return svar.read().decode("utf-8", errors="replace")


def till_text(sida: str) -> str:
    sida = re.sub(r"(?is)<(script|style|noscript)\b.*?</\1>", " ", sida)
    sida = re.sub(r"(?s)<[^>]+>", " ", sida)
    return re.sub(r"\s+", " ", html.unescape(sida))


def till_24h(h: str, m: str, ap: str) -> str:
    h, m = int(h), int(m)
    if not (1 <= h <= 12 and 0 <= m <= 59):
        raise ValueError(f"ogiltig tid {h}:{m:02d} {ap}")
    ap = ap.upper()
    if ap == "A":
        h = 0 if h == 12 else h
    else:
        h = 12 if h == 12 else h + 12
    return f"{h:02d}:{m:02d}"


def tolka(text: str) -> tuple[str, list[str]]:
    rubrik = re.search(r"B[öo]neschema\s*[-–]\s*([A-Za-zÅÄÖåäö]+)\s+(\d{4})", text, re.I)
    if not rubrik:
        raise ValueError("hittade ingen rubrik 'Böneschema - MÅNAD ÅR'")
    manad = MANADER.get(rubrik.group(1).lower())
    if not manad:
        raise ValueError(f"okänd månad {rubrik.group(1)!r}")
    ar = int(rubrik.group(2))
    antal = calendar.monthrange(ar, manad)[1]

    rad = re.compile(r"(?<![\d:])(\d{1,2})\s+" + r"\s+".join([TID] * 5))
    dagar = {}
    for m in rad.finditer(text, rubrik.end()):
        dag = int(m.group(1))
        g = m.groups()[1:]
        tider = [till_24h(*g[i * 3:i * 3 + 3]) for i in range(5)]
        if dag in dagar and dagar[dag] != tider:
            raise ValueError(f"dag {dag} förekommer två gånger med olika tider")
        dagar[dag] = tider

    if sorted(dagar) != list(range(1, antal + 1)):
        saknas = sorted(set(range(1, antal + 1)) - set(dagar))
        extra = sorted(set(dagar) - set(range(1, antal + 1)))
        raise ValueError(f"fel dagar för månaden ({antal} dagar): saknas {saknas[:10]}, oväntade {extra[:10]}")

    def minuter(tider: list[str]) -> list[int]:
        m = [int(t[:2]) * 60 + int(t[3:]) for t in tider]
        # Sommartid: Isha kan ligga efter midnatt (t.ex. 00:10). Räkna den då som nästa dygn.
        if m[4] < m[3] and m[4] < 4 * 60:
            m[4] += 24 * 60
        return m

    for dag, tider in dagar.items():
        m = minuter(tider)
        if m != sorted(m) or len(set(m)) != 5:
            raise ValueError(f"dag {dag}: tiderna är inte i ordning {tider}")
        if not (0 <= m[0] <= 8 * 60 + 30 and 11 * 60 <= m[1] <= 14 * 60):
            raise ValueError(f"dag {dag}: orimliga tider {tider}")
    for dag in range(2, antal + 1):
        a, b = minuter(dagar[dag - 1]), minuter(dagar[dag])
        for i in range(5):
            if abs(a[i] - b[i]) > 70:  # sommartid ger 60 min, mer än så är ett fel
                raise ValueError(f"dag {dag}: {BONER[i]} hoppar {abs(a[i] - b[i])} min från dagen innan")

    return f"{ar}-{manad:02d}", [" ".join(dagar[d]) for d in range(1, antal + 1)]


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    utmapp = sys.argv[1]
    text = till_text(hamta(KALLA))
    try:
        manad, dagar = tolka(text)
    except ValueError as fel:
        print(f"FEL: {fel}", file=sys.stderr)
        print("Början av sidans text (för felsökning):", file=sys.stderr)
        print(text[:1500], file=sys.stderr)
        return 1
    os.makedirs(utmapp, exist_ok=True)
    data = {
        "month": manad,
        "source": KALLA,
        "fetched": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "names": BONER,
        "days": dagar,
    }
    with open(os.path.join(utmapp, f"{manad}.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"MANAD={manad}")
    gh = os.environ.get("GITHUB_OUTPUT")
    if gh:
        with open(gh, "a", encoding="utf-8") as f:
            f.write(f"manad={manad}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
