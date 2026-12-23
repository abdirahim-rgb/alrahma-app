# Al-Rahma Borlänge – appen

Webbappen för Al-Rahma Borlänge: **morgonens adhkar** enligt Hisn al-Muslim med svensk och somalisk översättning och uppläsning, **bönetider** för moskén och **moskén i 3D**.

## Mappar

| Mapp | Innehåll |
|---|---|
| `app/` | Hela appen. `index.html` (allt i en fil), `las.js` (kodlås, gäller bara inne i claude.ai), `globe.mp4`, `a/` (ljudfiler). |
| `app/bonetider/` | Bönetider per månad (`ÅÅÅÅ-MM.json`). Hämtas automatiskt, se nedan. |
| `verktyg/` | `hamta_bonetider.py`: läser moskéns schema och kontrollerar det. |
| `3d/` | Fristående sida med den handbyggda 3D-modellen av moskén. |

## Källor

- **Koranverserna (kort 1–4):** uppläsning av Mahmoud Khalil al-Husary (al-Muallim) och Mishary Alafasy från [everyayah.com](https://everyayah.com). Ordtider från [cpfair/quran-align](https://github.com/cpfair/quran-align) (CC BY 4.0).
- **Adhkar (kort 5–24):** uppläsning av Hamad al-Duraihem från [hisnmuslim.com](https://www.hisnmuslim.com).
- **Bönetider:** [alrahmaborlange.se/prayer-times](https://alrahmaborlange.se/prayer-times).
- **3D:** [three.js](https://threejs.org) 0.128 (MIT).

## Automatiska bönetider

Arbetsflödet `.github/workflows/bonetider.yml` körs varje morgon. När moskéns sida visar en månad som inte finns i `app/bonetider/` (eller när moskén ändrat tiderna) hämtas schemat, kontrolleras (alla dagar, tiderna i ordning och rimliga) och läggs fram som en PR. Tiderna når appen först när PR:en slås ihop. Går något fel öppnas ett ärende och inget ändras. Inga externa Actions används.

Köra för hand: Actions → Bönetider → Run workflow.

## Adress (GitHub Pages)

Appen publiceras från grenen `main` med GitHub Pages: https://abdirahim-rgb.github.io/alrahma-app/ (skickar vidare till `app/`). `.nojekyll` gör att filerna serveras som de är. Allt som slås ihop till `main` syns där efter någon minut, även nya bönetider.

## Köra lokalt

    cd app
    python3 -m http.server 8000

Öppna sedan http://localhost:8000.
