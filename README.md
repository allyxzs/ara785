<p align="center"><img src="assets/demo.gif" alt="ARA 785 Workers Studio em ação: favos acendem e as abelhas operárias assumem as tarefas" width="880"></p>

<p align="center"><img src="assets/logo.svg" alt="Logo ARA 785: abelha operária dentro de um favo hexagonal" width="150"></p>

# ARA 785 — Workers Studio

**A colmeia dos seus processos em segundo plano: cada favo é um worker, cada abelha bate heartbeat — quem silencia, o apiário detecta.**

Pool de workers observável e simulável, 100% local: distribuição de tarefas por prioridade, heartbeat com latência, detecção de worker travado pelo silêncio, redistribuição automática das tarefas órfãs e recomendação de escala (ampliar, reduzir ou manter) a partir da utilização observada. Serve para dimensionar o pool e ensaiar falhas **antes** de mexer nos processos de verdade — nenhum processo real é criado e nada sai da máquina.

## O que ele faz

- **Distribuição de tarefas** (list scheduling): prioridade maior entra antes; cada tarefa vai para o worker que fica livre primeiro. Calcula makespan, vazão (tarefas/min), espera média e p95.
- **Heartbeat observável**: contagem de batidas, latência média determinística e maior silêncio de cada worker.
- **Worker travado detectado**: quem silencia além do limiar é marcado como travado e suas tarefas são redistribuídas para os saudáveis (marcadas com `*` no relatório).
- **Recomendação de escala**: compara a utilização média com o alvo configurado e sugere ampliar/reduzir/manter, com os motivos por escrito.
- **Interface colmeia**: quadro de madeira de apiário com favos hexagonais de cera e abelhas operárias listradas; a travada fica cinza, de cabeça para baixo. Ajuste workers, tarefas, travado e alvo, e solte as abelhas.

<p align="center"><img src="assets/print.png" alt="Print da colmeia: seis favos hexagonais com abelhas, a abelha-04 travada em cinza e o rótulo do pote de mel com a recomendação de escala" width="880"></p>

## Demo (saída real, determinística)

```text
ARA 785 — Workers Studio (colmeia de processos)
6 workers · 14 tarefas · trabalho total 89700 ms
makespan 21800 ms · vazão 38.53 tarefas/min · utilização média 82.3%
espera média 5857 ms · espera p95 14500 ms

abelha-01 [operária] util 74.8% · ocupado 16300 ms · heartbeat x21 lat 23.2 ms · silêncio máx 1024 ms
  tarefas: relatorio-vendas, auditoria-acessos
abelha-02 [operária] util 74.8% · ocupado 16300 ms · heartbeat x21 lat 23 ms · silêncio máx 1015 ms
  tarefas: fechamento-caixa, exportar-planilha, sincronizar-estoque*, limpar-sessoes*
abelha-03 [operária] util 74.3% · ocupado 16200 ms · heartbeat x21 lat 22.7 ms · silêncio máx 1029 ms
  tarefas: enviar-e-mails, backup-incremental
abelha-04 [TRAVADA] util 0% · ocupado 0 ms · heartbeat x2 lat 28 ms · silêncio máx 4500 ms
  tarefas: —
abelha-05 [operária] util 87.6% · ocupado 19100 ms · heartbeat x21 lat 22.2 ms · silêncio máx 1034 ms
  tarefas: notificacoes-push, indexar-busca, redimensionar-banners, gerar-boletos*
abelha-06 [sobrecarregada] util 100% · ocupado 21800 ms · heartbeat x21 lat 23.1 ms · silêncio máx 1025 ms
  tarefas: miniaturas-fotos, transcodificar-video

travados detectados pelo heartbeat: abelha-04 (3 tarefa(s) redistribuída(s), marcadas com *)
escala: ampliar — 6 → 7 workers
  · abelha-04 travada(s): 3 tarefa(s) redistribuída(s) — reinicie o worker antes de escalar.
  · utilização média de 82.3% acima do alvo de 70%: a fila espera em média 5857 ms.
```

<p align="center"><img src="assets/grafico.svg" alt="Gráfico de utilização por worker gerado pelo próprio código, com linha do alvo de 70% e a abelha-04 travada em vermelho" width="880"></p>

## Como rodar

Requer Node 22+ (type stripping nativo). Zero dependências, só biblioteca padrão.

```bash
./bin/ara785 demo                          # simulação determinística de exemplo
./bin/ara785 simular exemplo/colmeia.json  # simula o pool descrito no JSON
./bin/ara785 grafico > grafico.svg         # SVG de utilização da demo
./bin/ara785 serve                         # colmeia web em http://127.0.0.1:7850
./bin/ara785 --version
```

### Formato do arquivo da colmeia

```json
{
  "trabalhadores": 4,
  "heartbeat_ms": 500,
  "limiar_travado_ms": 2000,
  "latencia_base_ms": 8,
  "alvo_utilizacao_pct": 70,
  "travados": ["abelha-02"],
  "tarefas": [
    {"nome": "enviar-e-mails", "duracao_ms": 4200, "prioridade": 2},
    {"nome": "backup-incremental", "duracao_ms": 12000}
  ]
}
```

## API JSON (só localhost)

| Rota | Descrição |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara785","porta":7850}` |
| `GET /api/demo` | relatório completo da demo |
| `POST /api/simular` | corpo = config da colmeia (mesmo JSON do arquivo); devolve o relatório |

## Testes

```bash
make check   # testes + gráfico idêntico byte a byte + demo + exemplo
```

12 testes (`node:test`) cobrindo distribuição, prioridade, detecção de travado e redistribuição, heartbeat, os três caminhos da recomendação de escala, validação, determinismo da demo/gráfico e o servidor (health, demo, POST e página).

## Privacidade

Local e privado por construção: o servidor escuta só em `127.0.0.1:7850`, sem rede externa, sem CDN, sem telemetria e sem dependências. É um modelo de filas para planejamento — não cria, mata nem monitora processos reais do seu sistema.

## Licença

MIT © 2026 allyxzs
