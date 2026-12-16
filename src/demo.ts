import { simular, type ConfigColmeia, type RelatorioColmeia } from "./colmeia.ts";

// Demo determinística: dados fictícios fixos, sem relógio nem sorteio.
export const CONFIG_DEMO: ConfigColmeia = {
  trabalhadores: 6,
  heartbeat_ms: 1000,
  limiar_travado_ms: 3000,
  latencia_base_ms: 12,
  alvo_utilizacao_pct: 70,
  travados: ["abelha-04"],
  tarefas: [
    { nome: "enviar-e-mails", duracao_ms: 4200, prioridade: 2 },
    { nome: "miniaturas-fotos", duracao_ms: 6800, prioridade: 1 },
    { nome: "relatorio-vendas", duracao_ms: 9100, prioridade: 3 },
    { nome: "indexar-busca", duracao_ms: 5400 },
    { nome: "backup-incremental", duracao_ms: 12000 },
    { nome: "transcodificar-video", duracao_ms: 15000 },
    { nome: "sincronizar-estoque", duracao_ms: 3300, prioridade: 2 },
    { nome: "gerar-boletos", duracao_ms: 4700, prioridade: 1 },
    { nome: "limpar-sessoes", duracao_ms: 1800 },
    { nome: "exportar-planilha", duracao_ms: 2600 },
    { nome: "notificacoes-push", duracao_ms: 3900, prioridade: 2 },
    { nome: "auditoria-acessos", duracao_ms: 7200 },
    { nome: "redimensionar-banners", duracao_ms: 5100 },
    { nome: "fechamento-caixa", duracao_ms: 8600, prioridade: 3 },
  ],
};

export function relatorioDemo(): RelatorioColmeia {
  return simular(CONFIG_DEMO);
}

const ROTULO: Record<string, string> = {
  operaria: "operária", ociosa: "ociosa", sobrecarregada: "sobrecarregada", travada: "TRAVADA",
};

export function resumoTexto(rel: RelatorioColmeia): string {
  const linhas: string[] = [];
  linhas.push("ARA 785 — Workers Studio (colmeia de processos)");
  linhas.push(`${rel.trabalhadores} workers · ${rel.total_tarefas} tarefas · trabalho total ${rel.trabalho_total_ms} ms`);
  linhas.push(`makespan ${rel.makespan_ms} ms · vazão ${rel.vazao_tarefas_min} tarefas/min · utilização média ${rel.utilizacao_media_pct}%`);
  linhas.push(`espera média ${rel.espera_media_ms} ms · espera p95 ${rel.espera_p95_ms} ms`);
  linhas.push("");
  for (const a of rel.abelhas) {
    const tarefas = a.tarefas.map((t) => t.nome + (t.redistribuida ? "*" : "")).join(", ") || "—";
    linhas.push(
      `${a.nome} [${ROTULO[a.estado]}] util ${a.utilizacao_pct}% · ocupado ${a.ocupado_ms} ms · ` +
      `heartbeat x${a.heartbeats} lat ${a.latencia_media_ms} ms · silêncio máx ${a.maior_silencio_ms} ms`,
    );
    linhas.push(`  tarefas: ${tarefas}`);
  }
  linhas.push("");
  if (rel.travados_detectados.length > 0)
    linhas.push(`travados detectados pelo heartbeat: ${rel.travados_detectados.join(", ")} (${rel.tarefas_redistribuidas} tarefa(s) redistribuída(s), marcadas com *)`);
  linhas.push(`escala: ${rel.escala.acao} — ${rel.escala.trabalhadores_atuais} → ${rel.escala.trabalhadores_sugeridos} workers`);
  for (const m of rel.escala.motivos) linhas.push(`  · ${m}`);
  return linhas.join("\n") + "\n";
}
