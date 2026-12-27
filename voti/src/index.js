// Voti "Mi interessa" del sito GG Interactive.
// POST aggiunge un voto, DELETE lo toglie. Corpo: { gioco, chi, lingua, gettone }.
// POST /totali con { chi } dice quanti voti ha ogni gioco votato da quel codice: chi non ha votato un gioco non vede il suo totale.
// "gettone" è la prova di Turnstile, l'antibot di Cloudflare: serve solo per aggiungere un voto.
// "chi" è un codice casuale creato dal browser: niente nome, email o indirizzo IP nel database.
const GIOCHI = ["viva-l-italia", "winteruno-nights", "il-bomber", "red-train", "volgare", "stanza-180", "economia-industriale"];
const CODICE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// Chiede a Cloudflare se il gettone è buono, è stato creato sul sito e per un voto.
async function umano(gettone, origine, env) {
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: env.TURNSTILE_SEGRETO, response: gettone }),
    signal: AbortSignal.timeout(5000),
  });
  const esito = await r.json();
  return esito.success === true && esito.hostname === new URL(origine).hostname && esito.action === "voto";
}

export default {
  async fetch(richiesta, env) {
    const origine = richiesta.headers.get("Origin");
    const ammessa = env.ORIGINI.split(",").includes(origine);
    const cors = ammessa ? {
      "Access-Control-Allow-Origin": origine,
      "Access-Control-Allow-Methods": "POST, DELETE",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    } : {};
    const rispondi = (stato) => new Response(null, { status: stato, headers: cors });
    const via = new URL(richiesta.url).pathname;

    if (!ammessa) return rispondi(403);
    if (via !== "/voti" && via !== "/totali") return rispondi(404);
    if (richiesta.method === "OPTIONS") return rispondi(204);
    if (richiesta.method !== "POST" && (richiesta.method !== "DELETE" || via === "/totali")) return rispondi(405);

    // L'indirizzo IP serve solo a frenare le raffiche, non viene salvato.
    // In IPv6 una sola linea ha miliardi di indirizzi: si conta il prefisso, cioè i primi quattro gruppi.
    const ip = richiesta.headers.get("CF-Connecting-IP") ?? "ignoto";
    const { success } = await env.FRENO.limit({ key: ip.split("::")[0].split(":", 4).join(":") });
    if (!success) return rispondi(429);

    // Si guarda la lunghezza dichiarata prima di leggere, così un corpo enorme non viene mai caricato.
    const lunghezza = Number(richiesta.headers.get("Content-Length") ?? NaN);
    if (!(lunghezza <= 2400)) return rispondi(413);
    let voto;
    try { voto = await richiesta.json(); } catch { return rispondi(400); }
    if (typeof voto?.chi !== "string" || !CODICE.test(voto.chi)) return rispondi(400);

    if (via === "/totali") {
      const { results } = await env.DB.prepare("SELECT tutti.gioco, COUNT(*) AS totale FROM voti AS mio JOIN voti AS tutti ON tutti.gioco = mio.gioco WHERE mio.chi = ? GROUP BY tutti.gioco")
        .bind(voto.chi).all();
      const totali = Object.fromEntries(results.map((r) => [r.gioco, r.totale]));
      return Response.json(totali, { headers: { ...cors, "Cache-Control": "no-store" } });
    }

    if (!GIOCHI.includes(voto.gioco)) return rispondi(400);

    if (richiesta.method === "DELETE") {
      await env.DB.prepare("DELETE FROM voti WHERE gioco = ? AND chi = ?").bind(voto.gioco, voto.chi).run();
    } else {
      if (typeof voto.gettone !== "string" || !voto.gettone || voto.gettone.length > 2048) return rispondi(400);
      let buono;
      try { buono = await umano(voto.gettone, origine, env); } catch { return rispondi(503); }
      if (!buono) return rispondi(403);
      await env.DB.prepare("INSERT OR IGNORE INTO voti (gioco, chi, lingua) VALUES (?, ?, ?)")
        .bind(voto.gioco, voto.chi, voto.lingua === "en" ? "en" : "it").run();
    }
    return rispondi(204);
  },
  // Una volta al mese cancella i voti più vecchi di 24 mesi, come promesso nella pagina privacy.
  async scheduled(evento, env) {
    await env.DB.prepare("DELETE FROM voti WHERE giorno < date('now', '-24 months')").run();
  },
};
