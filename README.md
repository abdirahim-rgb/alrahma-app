# Al-Rahma Borlänge – appen

Webbappen för Al-Rahma Borlänge: **morgonens adhkar** enligt Hisn al-Muslim med svensk och somalisk översättning och uppläsning, **bönetider** för moskén och **moskén i 3D**.

## Mappar

| Mapp | Innehåll |
|---|---|
| `app/` | Hela appen. `index.html` (allt i en fil), `las.js` (kodlås, gäller bara inne i claude.ai), `globe.mp4`, `a/` (ljudfiler). |
| `app/sw.js`, `app/manifest.webmanifest`, `app/ikon/` | Offline (service worker) och installation på hemskärmen. |
| `app/a/lista.json` | Lista över alla ljudfiler, används av knappen "Spara allt ljud". Skapa om den när ljudfiler läggs till eller tas bort. |
| `3d/` | Fristående sida med den handbyggda 3D-modellen av moskén. |

## Källor

- **Koranverserna (kort 1–4):** uppläsning av Mahmoud Khalil al-Husary (al-Muallim) och Mishary Alafasy från [everyayah.com](https://everyayah.com). Ordtider från [cpfair/quran-align](https://github.com/cpfair/quran-align) (CC BY 4.0).
- **Adhkar (kort 5–24):** uppläsning av Hamad al-Duraihem från [hisnmuslim.com](https://www.hisnmuslim.com).
- **Bönetider:** [alrahmaborlange.se/prayer-times](https://alrahmaborlange.se/prayer-times).
- **3D:** [three.js](https://threejs.org) 0.128 (MIT).

## Köra lokalt

    cd app
    python3 -m http.server 8000

Öppna sedan http://localhost:8000.
