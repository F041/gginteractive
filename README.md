# Sito di GG Interactive

Sito statico in HTML e CSS, senza build: i file vanno pubblicati così come sono con GitHub Pages.

- `index.html`: versione italiana
- `en/index.html`: versione inglese. Ogni modifica ai testi va fatta in entrambi i file.
- `stile.css`: stile comune
- `img/`: logo, icona e uno stemma per ogni gioco. Gli stemmi sono modelli 3D fatti con Blender.
- `fonts/`: Montserrat, con licenza OFL nella stessa cartella

Per aggiungere un gioco, copiare un blocco `<article>` in entrambi i file HTML: le schede si dispongono da sole.

Per vederlo in locale: `python3 -m http.server`, poi http://localhost:8000

Se arriva un dominio, sostituire `https://f041.github.io/gginteractive/` nei due file HTML e aggiungere un file `CNAME`.

La carta d'Italia nello stemma di Viva l'Italia usa dati di [Natural Earth](https://www.naturalearthdata.com/) e [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).

Testi e immagini: © 2025-2026 GG Interactive e Viva l'Italia, tutti i diritti riservati.
