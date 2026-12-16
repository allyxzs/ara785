import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor, PORTA } from "../src/servidor.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((r) => servidor.listen(0, "127.0.0.1", r));
  const endereco = servidor.address() as { port: number };
  base = `http://127.0.0.1:${endereco.port}`;
});
after(() => servidor.close());

test("health responde agente e porta", async () => {
  const r = await (await fetch(`${base}/api/health`)).json() as Record<string, unknown>;
  assert.deepEqual(r, { ok: true, agente: "ara785", porta: 7850 });
  assert.equal(PORTA, 7850);
});

test("demo via API traz a colmeia completa", async () => {
  const r = await (await fetch(`${base}/api/demo`)).json() as { abelhas: unknown[]; travados_detectados: string[] };
  assert.equal(r.abelhas.length, 6);
  assert.deepEqual(r.travados_detectados, ["abelha-04"]);
});

test("POST /api/simular simula e rejeita config inválida", async () => {
  const ok = await fetch(`${base}/api/simular`, { method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trabalhadores: 2, tarefas: [{ nome: "a", duracao_ms: 1000 }] }) });
  assert.equal(ok.status, 200);
  const rel = await ok.json() as { makespan_ms: number };
  assert.equal(rel.makespan_ms, 1000);

  const ruim = await fetch(`${base}/api/simular`, { method: "POST",
    headers: { "Content-Type": "application/json" }, body: "{quebrado" });
  assert.equal(ruim.status, 400);
});

test("página é a colmeia de favos hexagonais", async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /Workers Studio/);
  assert.match(html, /clip-path:polygon\(50% 0/);
  assert.match(html, /favo/);
  assert.match(html, /Soltar as abelhas/);
});
