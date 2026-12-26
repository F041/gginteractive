# Sito di GG Interactive

Sito statico in HTML e CSS, senza build: i file sono pubblicati così come sono con GitHub Pages.

- `index.html`: versione italiana
- `en/index.html`: versione inglese. Ogni modifica ai testi va fatta in entrambi i file.
- `stile.css`: stile comune
- `img/`, `fonts/`: immagini e font. I font sono Uncial Antiqua e Almendra, con licenza OFL nella stessa cartella. Il paesaggio è un disegno originale.

Per aggiungere un gioco, copiare il blocco `<article>` in entrambi i file HTML: le schede si dispongono da sole.

Per vederlo in locale: `python3 -m http.server`, poi http://localhost:8000

Se arriva un dominio, sostituire `https://f041.github.io/gginteractive/` nei due file HTML e aggiungere un file `CNAME`.

Testi e immagini di Viva l'Italia: © 2025-2026 Viva l'Italia, tutti i diritti riservati.
