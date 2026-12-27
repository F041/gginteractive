# Voti "Mi interessa"

Funzione Cloudflare (Worker) con un database D1. Il sito resta statico: `voti.js` manda qui i voti.

Prova in locale:

    npx wrangler d1 migrations apply gginteractive --local
    npx wrangler dev --var ORIGINI:http://localhost:8000

Classifica:

    npx wrangler d1 execute gginteractive --remote --command "SELECT gioco, COUNT(*) AS voti FROM voti GROUP BY gioco ORDER BY voti DESC"

Online dal 27 dicembre 2026: funzione `https://gginteractive.contact-ggiordano.workers.dev/voti`, database D1 `gginteractive` in
giurisdizione UE (si sceglie solo alla creazione: `wrangler d1 create gginteractive --jurisdiction eu`).
Per aggiornare la funzione: `npx wrangler deploy`. Il sito la usa quando il suo indirizzo è in `data-servizio` nei due file HTML.

Antibot: per aggiungere un voto serve un gettone di Turnstile, che la funzione verifica con Cloudflare. La chiave segreta è nel secret
`TURNSTILE_SEGRETO` del Worker (`npx wrangler secret put TURNSTILE_SEGRETO`) e non va mai scritta nei file. La chiave pubblica è in
`data-chiave` nei due file HTML. Il riquadro è autorizzato solo per `f041.github.io`: se cambia l'indirizzo del sito va aggiunto lì.
Sulla copia locale quindi il voto non passa. `npm test` prova la funzione senza chiamare Cloudflare.

Un browser può dare un voto per gioco. Chi cambia browser o svuota i dati può votare di nuovo: è un segnale, non un'elezione.

`POST /totali` con `{ chi }` restituisce quanti voti hanno i giochi votati da quel codice, per esempio `{"volgare": 2}`. Chi non ha votato riceve `{}`.
