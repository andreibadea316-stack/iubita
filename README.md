# Puzzle-ul nostru

Site static romantic, gata pentru GitHub Pages.

## Cum îl pui pe GitHub

1. Creează un repository nou pe GitHub.
2. Urcă toate fișierele din acest folder.
3. În GitHub, mergi la `Settings` -> `Pages`.
4. La `Build and deployment`, alege `Deploy from a branch`.
5. Alege branch-ul principal și folderul `/root`, apoi salvează.
6. După câteva minute primești linkul site-ului.

## Verificare locală

Poți porni o previzualizare locală cu:

```bash
node local-server.mjs
```

Apoi deschizi `http://127.0.0.1:5173`.

Pozele sunt criptate în `assets/data.js` și se decriptează în browser numai după parola stabilită.
