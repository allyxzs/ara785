# Changelog

## 1.0.0 — 2026-12-16

- Pool de workers simulado e determinístico: distribuição de tarefas por prioridade, heartbeat com latência, detecção de worker travado pelo silêncio e redistribuição das tarefas.
- Recomendação de escala (ampliar/reduzir/manter) a partir da utilização média e do alvo configurado.
- Interface colmeia de favos hexagonais com abelhas operárias em 127.0.0.1:7850, CLI e API JSON.
