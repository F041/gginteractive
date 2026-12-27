import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import funzione from "../src/index.js";

const SITO = "https://f041.github.io";
const CHI = "3f2b8c1e-5a4d-4e6f-9a7b-1c2d3e4f5a6b";
const GETTONE = "prova";
const BUONO = { success: true, hostname: "f041.github.io", action: "voto" };

// Al posto di Cloudflare: risponde con "esito", oppure va in errore se è null.
let esito, domande;
beforeEach(() => {
  esito = BUONO;
  domande = [];
  globalThis.fetch = async (url, { body }) => {
    domande.push({ url, ...JSON.parse(body) });
    if (!esito) throw new Error("rete");
    return Response.json(esito);
  };
});

function ambiente(libero = true) {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0001_voti.sql", import.meta.url), "utf8"));
  const chiavi = [];
  return {
    db, chiavi, ORIGINI: SITO, TURNSTILE_SEGRETO: "segreto",
    FRENO: { limit: async ({ key }) => (chiavi.push(key), { success: libero }) },
    DB: { prepare: (sql) => {
      const q = db.prepare(sql), esegui = (...v) => ({ run: async () => q.run(...v), all: async () => ({ results: q.all(...v) }) });
      return { bind: esegui, ...esegui() };
    } },
  };
}
const righe = (env) => env.db.prepare("SELECT gioco, chi, lingua FROM voti").all().map((r) => ({ ...r }));
async function manda(env, { metodo = "POST", corpo = { gioco: "volgare", chi: CHI, lingua: "it", gettone: GETTONE }, origine = SITO, via = "/voti", ip = "192.0.2.1" } = {}) {
  const testo = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  const conCorpo = metodo === "POST" || metodo === "DELETE";
  const headers = { "CF-Connecting-IP": ip, ...(origine && { Origin: origine }), ...(conCorpo && { "Content-Length": String(Buffer.byteLength(testo)) }) };
  return funzione.fetch(new Request("https://voti.example" + via, { method: metodo, headers, body: conCorpo ? testo : undefined }), env);
}

test("vota, non conta due volte, toglie il voto", async () => {
  const env = ambiente();
  assert.equal((await manda(env)).status, 204);
  assert.equal((await manda(env)).status, 204);
  assert.deepEqual(righe(env), [{ gioco: "volgare", chi: CHI, lingua: "it" }]);
  assert.equal((await manda(env, { metodo: "DELETE" })).status, 204);
  assert.deepEqual(righe(env), []);
});

test("rifiuta le richieste sbagliate senza scrivere nulla", async () => {
  const env = ambiente();
  const casi = [
    [{ origine: null }, 403], [{ origine: "https://altro.example" }, 403], [{ origine: "null" }, 403],
    [{ via: "/" }, 404], [{ metodo: "GET" }, 405], [{ metodo: "PUT" }, 405],
    [{ corpo: "{" }, 400], [{ corpo: "null" }, 400], [{ corpo: "[]" }, 400],
    [{ corpo: { gioco: "altro", chi: CHI, gettone: GETTONE } }, 400], [{ corpo: { gioco: "volgare", chi: "1' OR '1'='1", gettone: GETTONE } }, 400],
    [{ corpo: { gioco: ["volgare"], chi: CHI, gettone: GETTONE } }, 400], [{ corpo: { gioco: "volgare", chi: [CHI], gettone: GETTONE } }, 400],
    [{ corpo: "x".repeat(2401) }, 413],
  ];
  for (const [richiesta, stato] of casi) assert.equal((await manda(env, richiesta)).status, stato, JSON.stringify(richiesta).slice(0, 80));
  assert.deepEqual(righe(env), []);
});

test("un voto passa solo con il gettone di Turnstile", async () => {
  const env = ambiente(), voto = { gioco: "volgare", chi: CHI, lingua: "it" };
  for (const gettone of [undefined, "", [GETTONE], "x".repeat(2049)]) {
    assert.equal((await manda(env, { corpo: { ...voto, gettone } })).status, 400);
  }
  assert.deepEqual(domande, []);
  for (const no of [{ success: false }, { ...BUONO, hostname: "altro.example" }, { ...BUONO, action: "altro" }, { ...BUONO, success: "true" }]) {
    esito = no;
    assert.equal((await manda(env)).status, 403, JSON.stringify(no));
  }
  esito = null;
  assert.equal((await manda(env)).status, 503);
  assert.deepEqual(righe(env), []);

  esito = BUONO;
  assert.equal((await manda(env)).status, 204);
  assert.deepEqual(domande.at(-1), { url: "https://challenges.cloudflare.com/turnstile/v0/siteverify", secret: "segreto", response: GETTONE });
});

test("per togliere un voto il gettone non serve", async () => {
  const env = ambiente();
  await manda(env);
  domande = [];
  assert.equal((await manda(env, { metodo: "DELETE", corpo: { gioco: "volgare", chi: CHI } })).status, 204);
  assert.deepEqual(righe(env), []);
  assert.deepEqual(domande, []);
});

test("i totali li vede solo chi ha votato, e solo per i suoi giochi", async () => {
  const env = ambiente(), altro = CHI.replace("3f", "4f");
  await manda(env);
  await manda(env, { corpo: { gioco: "volgare", chi: altro, lingua: "en", gettone: GETTONE } });
  await manda(env, { corpo: { gioco: "red-train", chi: altro, lingua: "en", gettone: GETTONE } });
  const totali = async (chi) => (await manda(env, { via: "/totali", corpo: { chi } })).json();
  assert.deepEqual(await totali(CHI), { volgare: 2 });
  assert.deepEqual(await totali(altro), { volgare: 2, "red-train": 1 });
  assert.deepEqual(await totali(CHI.replace("3f", "5f")), {});
  for (const chi of [undefined, [CHI], "' OR 1=1 --"]) assert.equal((await manda(env, { via: "/totali", corpo: { chi } })).status, 400);
  assert.equal((await manda(env, { via: "/totali", metodo: "DELETE", corpo: { chi: CHI } })).status, 405);
  assert.equal((await manda(env, { via: "/totali", origine: "https://altro.example", corpo: { chi: CHI } })).status, 403);
});

test("un corpo senza lunghezza dichiarata non viene letto", async () => {
  const richiesta = new Request("https://voti.example/voti", { method: "POST", headers: { Origin: SITO }, body: "{}" });
  assert.equal((await funzione.fetch(richiesta, ambiente())).status, 413);
});

test("il freno vale per linea, anche in IPv6", async () => {
  const env = ambiente(false);
  assert.equal((await manda(env, { ip: "2001:db8:1:2:aaaa::1" })).status, 429);
  assert.equal((await manda(env, { ip: "2001:db8:1:2:bbbb::9" })).status, 429);
  assert.deepEqual(env.chiavi, ["2001:db8:1:2", "2001:db8:1:2"]);
});

test("CORS solo per il sito", async () => {
  const env = ambiente();
  const si = await manda(env, { metodo: "OPTIONS" }), no = await manda(env, { metodo: "OPTIONS", origine: "https://altro.example" });
  assert.equal(si.headers.get("Access-Control-Allow-Origin"), SITO);
  assert.equal(no.headers.get("Access-Control-Allow-Origin"), null);
});

test("cancella i voti più vecchi di 24 mesi", async () => {
  const env = ambiente();
  env.db.exec("INSERT INTO voti VALUES ('volgare','vecchio','it',date('now','-25 months')),('volgare','nuovo','it',date('now','-23 months'))");
  await funzione.scheduled({}, env);
  assert.deepEqual(righe(env).map((r) => r.chi), ["nuovo"]);
});
