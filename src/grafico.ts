import { relatorioDemo } from "./demo.ts";

// SVG determinístico gerado pelo próprio código: utilização por abelha,
// com a linha do alvo e a travada em vermelho.
export function graficoSVG(): string {
  const rel = relatorioDemo();
  const W = 880, H = 420, base = 350, topo = 60;
  const alturaMax = base - topo;
  const n = rel.abelhas.length;
  const passo = (W - 120) / n;
  const larg = Math.min(84, passo - 18);
  const alvoY = base - (70 / 100) * alturaMax;
  let barras = "";
  rel.abelhas.forEach((a, i) => {
    const x = 70 + i * passo + (passo - larg) / 2;
    const h = Math.max(3, (a.utilizacao_pct / 100) * alturaMax);
    const cor = a.estado === "travada" ? "#b3402e" : a.estado === "sobrecarregada" ? "#d97c16" : "#e9a319";
    barras += `<rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${larg}" height="${h.toFixed(1)}" rx="6" fill="${cor}" stroke="#7a4a12" stroke-width="2"/>`;
    // listras da abelha sobre a barra
    for (let s = 1; s <= 3; s++) {
      const y = base - (h * s) / 4;
      barras += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + larg).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#4a2f0d" stroke-width="5" opacity="0.55"/>`;
    }
    barras += `<text x="${(x + larg / 2).toFixed(1)}" y="${(base - h - 10).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="bold" fill="#4a2f0d">${a.utilizacao_pct}%</text>`;
    barras += `<text x="${(x + larg / 2).toFixed(1)}" y="${base + 24}" text-anchor="middle" font-size="14" fill="#4a2f0d">${a.nome}</text>`;
    barras += `<text x="${(x + larg / 2).toFixed(1)}" y="${base + 44}" text-anchor="middle" font-size="12" fill="${a.estado === "travada" ? "#b3402e" : "#8a6a35"}">${a.estado === "travada" ? "TRAVADA" : `${a.tarefas.length} tarefas`}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#fdf6e0"/>
<text x="40" y="38" font-family="Georgia,serif" font-size="24" font-weight="bold" fill="#4a2f0d">ARA 785 · utilização por worker (demo)</text>
<line x1="60" y1="${alvoY.toFixed(1)}" x2="${W - 40}" y2="${alvoY.toFixed(1)}" stroke="#5c7a3a" stroke-width="2" stroke-dasharray="7 5"/>
<text x="${W - 44}" y="${(alvoY - 8).toFixed(1)}" text-anchor="end" font-size="13" fill="#5c7a3a">alvo 70%</text>
${barras}
<line x1="60" y1="${base}" x2="${W - 40}" y2="${base}" stroke="#7a4a12" stroke-width="3"/>
<text x="40" y="${H - 12}" font-size="13" fill="#8a6a35">makespan ${rel.makespan_ms} ms · vazão ${rel.vazao_tarefas_min} tarefas/min · escala: ${rel.escala.acao} (${rel.escala.trabalhadores_atuais} → ${rel.escala.trabalhadores_sugeridos})</text>
</svg>
`;
}
