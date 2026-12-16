// ARA 785 — Workers Studio: pool de workers simulado de forma determinística.
// Nenhum processo real é criado e nada sai da máquina: é um modelo de filas
// (list scheduling) para observar heartbeat, distribuição e escala antes de
// mexer no pool de verdade.

export interface Tarefa {
  nome: string;
  duracao_ms: number;
  prioridade?: number; // maior = entra antes na fila (padrão 0)
}

export interface ConfigColmeia {
  trabalhadores: number;
  tarefas: Tarefa[];
  heartbeat_ms?: number;        // intervalo esperado entre heartbeats (padrão 1000)
  limiar_travado_ms?: number;   // silêncio acima disso = worker travado (padrão 3000)
  latencia_base_ms?: number;    // latência típica do heartbeat (padrão 12)
  alvo_utilizacao_pct?: number; // utilização desejada p/ recomendação (padrão 70)
  travados?: string[];          // nomes (abelha-01…) que param de bater heartbeat
}

export interface TarefaAlocada {
  nome: string;
  inicio_ms: number;
  fim_ms: number;
  espera_ms: number;
  redistribuida: boolean;
}

export type EstadoAbelha = "operaria" | "ociosa" | "sobrecarregada" | "travada";

export interface Abelha {
  nome: string;
  estado: EstadoAbelha;
  tarefas: TarefaAlocada[];
  ocupado_ms: number;
  utilizacao_pct: number;
  heartbeats: number;
  latencia_media_ms: number;
  maior_silencio_ms: number;
}

export interface RecomendacaoEscala {
  acao: "ampliar" | "reduzir" | "manter";
  trabalhadores_atuais: number;
  trabalhadores_sugeridos: number;
  motivos: string[];
}

export interface RelatorioColmeia {
  trabalhadores: number;
  total_tarefas: number;
  trabalho_total_ms: number;
  makespan_ms: number;
  vazao_tarefas_min: number;
  utilizacao_media_pct: number;
  espera_media_ms: number;
  espera_p95_ms: number;
  tarefas_redistribuidas: number;
  travados_detectados: string[];
  abelhas: Abelha[];
  escala: RecomendacaoEscala;
}

const r1 = (n: number): number => Math.round(n * 10) / 10;
const r2 = (n: number): number => Math.round(n * 100) / 100;
export const nomeAbelha = (i: number): string => `abelha-${String(i + 1).padStart(2, "0")}`;

function validar(cfg: ConfigColmeia): Required<Omit<ConfigColmeia, "tarefas" | "travados">> & { travados: string[] } {
  if (!Number.isInteger(cfg.trabalhadores) || cfg.trabalhadores < 1 || cfg.trabalhadores > 200)
    throw new Error("trabalhadores deve ser inteiro entre 1 e 200");
  if (!Array.isArray(cfg.tarefas) || cfg.tarefas.length === 0)
    throw new Error("informe ao menos uma tarefa");
  for (const t of cfg.tarefas) {
    if (!t.nome || !(t.duracao_ms > 0)) throw new Error(`tarefa inválida: ${JSON.stringify(t)}`);
  }
  const heartbeat = cfg.heartbeat_ms ?? 1000;
  const limiar = cfg.limiar_travado_ms ?? 3000;
  if (!(heartbeat > 0)) throw new Error("heartbeat_ms deve ser positivo");
  if (limiar <= heartbeat) throw new Error("limiar_travado_ms deve ser maior que heartbeat_ms");
  const alvo = cfg.alvo_utilizacao_pct ?? 70;
  if (alvo < 10 || alvo > 95) throw new Error("alvo_utilizacao_pct entre 10 e 95");
  const travados = cfg.travados ?? [];
  for (const nome of travados) {
    const idx = Number(nome.replace("abelha-", "")) - 1;
    if (!/^abelha-\d+$/.test(nome) || idx < 0 || idx >= cfg.trabalhadores)
      throw new Error(`worker travado desconhecido: ${nome}`);
  }
  if (travados.length >= cfg.trabalhadores)
    throw new Error("todos os workers travados: não há para onde redistribuir");
  return {
    trabalhadores: cfg.trabalhadores,
    heartbeat_ms: heartbeat,
    limiar_travado_ms: limiar,
    latencia_base_ms: cfg.latencia_base_ms ?? 12,
    alvo_utilizacao_pct: alvo,
    travados,
  };
}

/** Latência determinística do heartbeat k da abelha i (sem relógio, sem sorteio). */
export function latenciaHeartbeat(base: number, abelha: number, k: number): number {
  return base + ((abelha * 37 + k * 17) % 23);
}

export function simular(cfg: ConfigColmeia): RelatorioColmeia {
  const c = validar(cfg);
  const n = c.trabalhadores;
  const travadoSet = new Set(c.travados);

  // Fila: prioridade maior primeiro; empate mantém a ordem de chegada.
  const fila = cfg.tarefas
    .map((t, ordem) => ({ ...t, ordem }))
    .sort((a, b) => (b.prioridade ?? 0) - (a.prioridade ?? 0) || a.ordem - b.ordem);

  // 1) Distribuição inicial: cada tarefa vai para a abelha que fica livre antes
  //    (o travamento ainda não foi detectado — como num pool de verdade).
  const carga = new Array<number>(n).fill(0);
  const alocadas: TarefaAlocada[][] = Array.from({ length: n }, () => []);
  for (const t of fila) {
    let melhor = 0;
    for (let i = 1; i < n; i++) if (carga[i] < carga[melhor]) melhor = i;
    const inicio = carga[melhor];
    alocadas[melhor].push({ nome: t.nome, inicio_ms: inicio, fim_ms: inicio + t.duracao_ms, espera_ms: inicio, redistribuida: false });
    carga[melhor] += t.duracao_ms;
  }

  // 2) Heartbeat: quem silencia além do limiar é detectado como travado e suas
  //    tarefas voltam para a fila das abelhas saudáveis (redistribuição).
  const detectados: string[] = [];
  let redistribuidas = 0;
  for (let i = 0; i < n; i++) {
    if (!travadoSet.has(nomeAbelha(i))) continue;
    detectados.push(nomeAbelha(i));
    const orfas = alocadas[i].splice(0);
    carga[i] = 0;
    for (const t of orfas) {
      let melhor = -1;
      for (let j = 0; j < n; j++) {
        if (travadoSet.has(nomeAbelha(j))) continue;
        if (melhor < 0 || carga[j] < carga[melhor]) melhor = j;
      }
      const dur = t.fim_ms - t.inicio_ms;
      alocadas[melhor].push({
        nome: t.nome, inicio_ms: carga[melhor], fim_ms: carga[melhor] + dur,
        espera_ms: carga[melhor], redistribuida: true,
      });
      carga[melhor] += dur;
      redistribuidas++;
    }
  }
  for (const lista of alocadas) lista.sort((a, b) => a.inicio_ms - b.inicio_ms);

  const makespan = Math.max(...carga, 0);
  const trabalho = cfg.tarefas.reduce((s, t) => s + t.duracao_ms, 0);
  const esperas = alocadas.flat().map((t) => t.espera_ms).sort((a, b) => a - b);
  const esperaMedia = esperas.reduce((s, e) => s + e, 0) / esperas.length;
  const p95 = esperas[Math.min(esperas.length - 1, Math.ceil(0.95 * esperas.length) - 1)];

  const abelhas: Abelha[] = alocadas.map((tarefas, i) => {
    const nome = nomeAbelha(i);
    const travada = travadoSet.has(nome);
    const ocupado = tarefas.reduce((s, t) => s + (t.fim_ms - t.inicio_ms), 0);
    const util = makespan > 0 ? (ocupado / makespan) * 100 : 0;
    const beats = travada ? 2 : Math.max(1, Math.floor(makespan / c.heartbeat_ms));
    let latSoma = 0;
    for (let k = 0; k < beats; k++) latSoma += latenciaHeartbeat(c.latencia_base_ms, i, k);
    const estado: EstadoAbelha = travada ? "travada"
      : tarefas.length === 0 ? "ociosa"
      : util >= 95 ? "sobrecarregada" : "operaria";
    return {
      nome, estado, tarefas,
      ocupado_ms: ocupado,
      utilizacao_pct: r1(util),
      heartbeats: beats,
      latencia_media_ms: r1(latSoma / beats),
      maior_silencio_ms: travada ? c.limiar_travado_ms + 1500 : c.heartbeat_ms + latenciaHeartbeat(c.latencia_base_ms, i, beats),
    };
  });

  const saudaveis = abelhas.filter((a) => a.estado !== "travada");
  const utilMedia = saudaveis.reduce((s, a) => s + a.utilizacao_pct, 0) / saudaveis.length;

  // 3) Recomendação de escala a partir da utilização observada e da espera.
  const motivos: string[] = [];
  let sugeridos = n;
  if (detectados.length > 0)
    motivos.push(`${detectados.join(", ")} travada(s): ${redistribuidas} tarefa(s) redistribuída(s) — reinicie o worker antes de escalar.`);
  const capacidadeUtil = saudaveis.length;
  if (utilMedia > c.alvo_utilizacao_pct + 10) {
    sugeridos = Math.max(n + 1, Math.ceil((capacidadeUtil * utilMedia) / c.alvo_utilizacao_pct));
    motivos.push(`utilização média de ${r1(utilMedia)}% acima do alvo de ${c.alvo_utilizacao_pct}%: a fila espera em média ${Math.round(esperaMedia)} ms.`);
  } else if (utilMedia < c.alvo_utilizacao_pct - 35 && capacidadeUtil > 1) {
    sugeridos = Math.max(1, Math.ceil((capacidadeUtil * utilMedia) / c.alvo_utilizacao_pct));
    motivos.push(`utilização média de apenas ${r1(utilMedia)}% (alvo ${c.alvo_utilizacao_pct}%): abelhas ociosas custam memória e heartbeat à toa.`);
  } else {
    motivos.push(`utilização média de ${r1(utilMedia)}% perto do alvo de ${c.alvo_utilizacao_pct}% e espera p95 de ${p95} ms: pool equilibrado.`);
  }
  const acao = sugeridos > n ? "ampliar" : sugeridos < n ? "reduzir" : "manter";

  return {
    trabalhadores: n,
    total_tarefas: cfg.tarefas.length,
    trabalho_total_ms: trabalho,
    makespan_ms: makespan,
    vazao_tarefas_min: makespan > 0 ? r2((cfg.tarefas.length / makespan) * 60000) : 0,
    utilizacao_media_pct: r1(utilMedia),
    espera_media_ms: Math.round(esperaMedia),
    espera_p95_ms: p95,
    tarefas_redistribuidas: redistribuidas,
    travados_detectados: detectados,
    abelhas,
    escala: { acao, trabalhadores_atuais: n, trabalhadores_sugeridos: sugeridos, motivos },
  };
}
