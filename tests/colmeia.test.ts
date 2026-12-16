import { test } from "node:test";
import assert from "node:assert/strict";
import { simular, latenciaHeartbeat, nomeAbelha } from "../src/colmeia.ts";
import { relatorioDemo, CONFIG_DEMO } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

const tarefas = (n: number, dur: number) =>
  Array.from({ length: n }, (_, i) => ({ nome: `t${i}`, duracao_ms: dur }));

test("distribui tarefas para a abelha que fica livre antes", () => {
  const rel = simular({ trabalhadores: 2, tarefas: [
    { nome: "a", duracao_ms: 1000 }, { nome: "b", duracao_ms: 3000 }, { nome: "c", duracao_ms: 1000 },
  ]});
  assert.equal(rel.makespan_ms, 3000);
  assert.deepEqual(rel.abelhas[0].tarefas.map((t) => t.nome), ["a", "c"]);
  assert.equal(rel.abelhas[0].tarefas[1].espera_ms, 1000);
});

test("prioridade maior entra antes na fila", () => {
  const rel = simular({ trabalhadores: 1, tarefas: [
    { nome: "normal", duracao_ms: 100 }, { nome: "urgente", duracao_ms: 100, prioridade: 5 },
  ]});
  assert.equal(rel.abelhas[0].tarefas[0].nome, "urgente");
});

test("worker travado é detectado pelo silêncio e tarefas são redistribuídas", () => {
  const rel = simular({ trabalhadores: 3, travados: ["abelha-02"], limiar_travado_ms: 3000,
    tarefas: tarefas(6, 2000) });
  assert.deepEqual(rel.travados_detectados, ["abelha-02"]);
  const travada = rel.abelhas[1];
  assert.equal(travada.estado, "travada");
  assert.equal(travada.tarefas.length, 0);
  assert.ok(travada.maior_silencio_ms > 3000);
  assert.equal(rel.tarefas_redistribuidas, 2);
  const todas = rel.abelhas.flatMap((a) => a.tarefas);
  assert.equal(todas.length, 6);
  assert.equal(todas.filter((t) => t.redistribuida).length, 2);
});

test("heartbeat: latência determinística e contagem pelo makespan", () => {
  assert.equal(latenciaHeartbeat(12, 0, 0), 12);
  assert.equal(latenciaHeartbeat(12, 1, 0), 12 + (37 % 23));
  const rel = simular({ trabalhadores: 1, heartbeat_ms: 1000, tarefas: tarefas(2, 5000) });
  assert.equal(rel.abelhas[0].heartbeats, 10);
  assert.ok(rel.abelhas[0].maior_silencio_ms <= 1000 + 12 + 22);
});

test("escala: amplia com utilização alta, reduz com ociosidade, mantém no alvo", () => {
  const cheia = simular({ trabalhadores: 2, alvo_utilizacao_pct: 70, tarefas: tarefas(10, 4000) });
  assert.equal(cheia.utilizacao_media_pct, 100);
  assert.equal(cheia.escala.acao, "ampliar");
  assert.ok(cheia.escala.trabalhadores_sugeridos > 2);

  const vazia = simular({ trabalhadores: 8, alvo_utilizacao_pct: 70, tarefas: tarefas(2, 1000) });
  assert.equal(vazia.escala.acao, "reduzir");
  assert.ok(vazia.escala.trabalhadores_sugeridos < 8);

  const equilibrada = simular({ trabalhadores: 4, alvo_utilizacao_pct: 70,
    tarefas: [{ nome: "longa", duracao_ms: 10000 }, ...tarefas(3, 6000)] });
  assert.equal(equilibrada.escala.acao, "manter");
});

test("validação rejeita configs inválidas", () => {
  assert.throws(() => simular({ trabalhadores: 0, tarefas: tarefas(1, 100) }), /trabalhadores/);
  assert.throws(() => simular({ trabalhadores: 2, tarefas: [] }), /tarefa/);
  assert.throws(() => simular({ trabalhadores: 2, tarefas: [{ nome: "x", duracao_ms: 0 }] }), /inválida/);
  assert.throws(() => simular({ trabalhadores: 2, travados: ["abelha-09"], tarefas: tarefas(1, 100) }), /desconhecido/);
  assert.throws(() => simular({ trabalhadores: 1, travados: ["abelha-01"], tarefas: tarefas(1, 100) }), /todos/);
  assert.throws(() => simular({ trabalhadores: 2, heartbeat_ms: 3000, limiar_travado_ms: 3000, tarefas: tarefas(1, 100) }), /limiar/);
});

test("demo é determinística e completa", () => {
  const a = relatorioDemo(), b = relatorioDemo();
  assert.deepEqual(a, b);
  assert.equal(a.trabalhadores, 6);
  assert.equal(a.total_tarefas, CONFIG_DEMO.tarefas.length);
  assert.deepEqual(a.travados_detectados, ["abelha-04"]);
  assert.ok(a.makespan_ms > 0 && a.vazao_tarefas_min > 0);
  assert.equal(a.abelhas.flatMap((x) => x.tarefas).length, a.total_tarefas);
  assert.equal(nomeAbelha(0), "abelha-01");
});

test("grafico SVG determinístico com alvo e travada", () => {
  const svg = graficoSVG();
  assert.equal(svg, graficoSVG());
  assert.match(svg, /alvo 70%/);
  assert.match(svg, /TRAVADA/);
  assert.match(svg, /abelha-04/);
});
