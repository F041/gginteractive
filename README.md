# Sito di GG Interactive

Sito statico in HTML e CSS, senza build: i file vanno pubblicati così come sono con GitHub Pages. L'unico script è il pulsante "Mi interessa".

- `index.html`: versione italiana
- `en/index.html`: versione inglese. Ogni modifica ai testi va fatta in entrambi i file.
- `privacy.html` e `en/privacy.html`: pagina privacy. Va aggiornata se cambia un dato raccolto, il contatto o la durata.
- `stile.css`: stile comune
- `voti.js`: pulsante "Mi interessa". L'indirizzo della funzione è in `data-servizio`, in fondo alle due pagine iniziali. Quando si aggiunge un voto carica Turnstile, l'antibot di Cloudflare.
- `voti/`: funzione Cloudflare che salva i voti, con le sue prove (`npm test`)
- `img/`: logo, icona, anteprima per i social e un'immagine per ogni gioco, modelli 3D fatti con Blender. `viva-*`: tre schermate prese dal sito di Viva l'Italia, ognuna anche in versione piccola.
- `fonts/`: Montserrat, con licenza OFL nella stessa cartella

Per aggiungere un gioco, copiare un blocco `<article>` in entrambi i file HTML: le schede si dispongono da sole.

Per vederlo in locale: `python3 -m http.server`, poi http://localhost:8000

Ogni pagina dichiara da dove può caricare file e a chi può inviare dati (`Content-Security-Policy`). Se cambia l'indirizzo della funzione, va cambiato anche lì.

Se arriva un dominio, sostituire `https://f041.github.io/gginteractive/` nei quattro file HTML, aggiungere un file `CNAME` e mettere il nuovo indirizzo in `ORIGINI` di `voti/wrangler.toml`.

Il titolo di Economia Industriale usa lettere ricavate da [STIX Two](https://github.com/stipub/stixfonts), licenza OFL, modificate.

Testi e immagini: © 2025-2026 GG Interactive e Viva l'Italia, tutti i diritti riservati.
