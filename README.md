# Al-Rahma Borlänge – appen

Webbappen för Al-Rahma Borlänge: **morgonens adhkar** enligt Hisn al-Muslim med svensk och somalisk översättning och uppläsning, **bönetider** för moskén och **moskén i 3D**.

## Mappar

| Mapp | Innehåll |
|---|---|
| `app/` | Hela appen. `index.html` (allt i en fil), `las.js` (kodlås, gäller bara inne i claude.ai), `globe.mp4`, `a/` (ljudfiler). |
| `3d/` | Fristående sida med den handbyggda 3D-modellen av moskén. |

## Källor

- **Koranverserna (kort 1–4):** uppläsning av Mahmoud Khalil al-Husary (al-Muallim) och Mishary Alafasy från [everyayah.com](https://everyayah.com). Ordtider från [cpfair/quran-align](https://github.com/cpfair/quran-align) (CC BY 4.0).
- **Adhkar (kort 5–24):** uppläsning av Hamad al-Duraihem från [hisnmuslim.com](https://www.hisnmuslim.com).
- **Bönetider:** [alrahmaborlange.se/prayer-times](https://alrahmaborlange.se/prayer-times).
- **3D:** [three.js](https://threejs.org) 0.128.0 (MIT, släppt 2021-04-23), hämtad från npm och lagrad i `app/vendor/three/`.
- **Typsnitt:** Amiri, Literata och DM Sans (SIL Open Font License 1.1) från Google Fonts, lagrade i `app/vendor/fonts/` så att inga uppgifter skickas till Google.

## Köra lokalt

    cd app
    python3 -m http.server 8000

Öppna sedan http://localhost:8000.

## Offline och hemskärmen

- `app/sw.js` (service worker) sparar appen, bönetiderna och ljud som spelats, så att appen fungerar utan internet. Sidan hämtas alltid från nätet först när det finns, så uppdateringar når användarna direkt.
- `app/manifest.webmanifest` och `app/ikon/` gör att appen kan läggas på hemskärmen med egen ikon.
- `app/a/lista.json` listar alla ljudfiler och används av knappen "Spara allt ljud" i inställningarna. Skapa om den när ljudfiler läggs till eller tas bort.
- Fungerar bara på den egna adressen (GitHub Pages), inte inne i claude.ai.

## Inga externa anrop

Appen hämtar inget från andra webbplatser när den körs: three.js och typsnitten ligger i `app/vendor/`. 3D-sidan (`3d/`) använder samma filer via `../app/vendor/`. Länken till moskéns bönetidssida är bara en länk.
