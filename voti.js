// Pulsante "Mi interessa". data-servizio: indirizzo della funzione, oppure "prova" per non inviare nulla.
// data-chiave: chiave pubblica di Turnstile, l'antibot di Cloudflare. Si carica solo quando qualcuno aggiunge un voto.
(() => {
  const { servizio, chiave } = document.currentScript.dataset;
  if (!servizio) return;
  const inglese = document.documentElement.lang === "en";
  const errore = inglese ? "Not saved, try again" : "Non salvato, riprova";
  const controllo = inglese ? "Checking you’re not a bot…" : "Controllo antibot…";
  // Il nome comprende quello del sito: su github.io tutti i siti dello stesso account condividono questa memoria.
  const MEMORIA = "gginteractive-voti";
  const stato = { chi: null, giochi: [] };
  try {
    const { chi, giochi } = JSON.parse(localStorage.getItem(MEMORIA));
    if (typeof chi === "string" && Array.isArray(giochi)) Object.assign(stato, { chi, giochi });
  } catch {}
  const salva = () => { try { localStorage.setItem(MEMORIA, JSON.stringify(stato)); } catch {} };

  // Il totale lo vede solo chi ha votato quel gioco. Se la richiesta non riesce, semplicemente non si vede.
  const testo = (n) => n === 1 ? (inglese ? "Yours is the first vote" : "Il primo voto è il tuo") : inglese ? `${n} people are interested` : `Interessa a ${n} persone`;
  async function mostraTotali() {
    let totali = {};
    if (stato.giochi.length) {
      try {
        if (servizio === "prova") totali = Object.fromEntries(stato.giochi.map((g) => [g, 1]));
        else {
          const r = await fetch(new URL("/totali", servizio), {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chi: stato.chi }), signal: AbortSignal.timeout(10000),
          });
          if (r.ok) totali = await r.json();
        }
      } catch {}
    }
    for (const tasto of document.querySelectorAll(".voto")) {
      const n = stato.giochi.includes(tasto.dataset.gioco) && totali[tasto.dataset.gioco];
      tasto.parentElement.querySelector(".totale").textContent = n ? testo(n) : "";
    }
  }

  let antibot;
  const caricaAntibot = () => antibot ||= new Promise((ok, no) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = ok;
    script.onerror = () => { antibot = null; script.remove(); no(new Error("antibot non caricato")); };
    document.head.append(script);
  });

  // Restituisce un gettone, valido per un solo voto. Il riquadro si vede solo se Cloudflare chiede una conferma.
  async function chiediGettone(avviso) {
    await caricaAntibot();
    const riquadro = document.createElement("div");
    riquadro.className = "antibot";
    avviso.after(riquadro);
    let id;
    try {
      return await new Promise((ok, no) => {
        const fallito = () => { no(new Error("antibot")); return true; };
        id = turnstile.render(riquadro, {
          sitekey: chiave, action: "voto", appearance: "interaction-only", theme: "light", language: inglese ? "en" : "it",
          size: riquadro.clientWidth < 300 ? "compact" : "flexible", retry: "never", "response-field": false,
          callback: ok, "error-callback": fallito, "timeout-callback": fallito, "unsupported-callback": fallito,
        });
      });
    } finally {
      if (id) turnstile.remove(id);
      riquadro.remove();
    }
  }

  for (const tasto of document.querySelectorAll(".voto")) {
    const gioco = tasto.dataset.gioco, avviso = tasto.nextElementSibling;
    const mostra = () => tasto.setAttribute("aria-pressed", stato.giochi.includes(gioco));
    const cambia = (si) => { stato.giochi = stato.giochi.filter((g) => g !== gioco).concat(si ? gioco : []); mostra(); };
    let occupato = false;
    mostra();
    tasto.hidden = false;
    tasto.addEventListener("click", async () => {
      if (occupato) return;
      occupato = true;
      const si = !stato.giochi.includes(gioco);
      stato.chi ||= crypto.randomUUID();
      avviso.textContent = "";
      cambia(si);
      try {
        if (servizio !== "prova") {
          let gettone;
          if (si) {
            avviso.textContent = controllo;
            gettone = await chiediGettone(avviso);
          }
          const r = await fetch(servizio, {
            method: si ? "POST" : "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ gioco, chi: stato.chi, lingua: inglese ? "en" : "it", gettone }),
            signal: AbortSignal.timeout(10000),
          });
          if (!r.ok) throw new Error(r.status);
        }
        salva();
        avviso.textContent = "";
        mostraTotali();
      } catch {
        cambia(!si);
        avviso.textContent = errore;
      }
      occupato = false;
    });
  }
  mostraTotali();
})();
