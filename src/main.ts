import { readFileSync } from "node:fs";
import { simular, type ConfigColmeia } from "./colmeia.ts";
import { relatorioDemo, resumoTexto } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir, PORTA } from "./servidor.ts";

export const VERSAO = "1.0.0";

const USO = `ARA 785 — Workers Studio (colmeia de processos)
Pool de workers observável: heartbeat, tarefas e escala. Nada sai da máquina.

Uso:
  ara785 demo                      simulação determinística da colmeia de exemplo
  ara785 simular <colmeia.json>    simula o pool descrito no arquivo JSON
  ara785 grafico                   SVG de utilização da demo (stdout)
  ara785 serve                     interface web em http://127.0.0.1:${PORTA}
  ara785 --version | --help
`;

const [comando, ...resto] = process.argv.slice(2);
switch (comando) {
  case undefined:
  case "--help":
  case "-h":
    process.stdout.write(USO);
    break;
  case "--version":
  case "-v":
    console.log("ara785", VERSAO);
    break;
  case "demo":
    process.stdout.write(resumoTexto(relatorioDemo()));
    break;
  case "grafico":
    process.stdout.write(graficoSVG());
    break;
  case "serve":
    servir();
    break;
  case "simular": {
    const arquivo = resto.find((a) => !a.startsWith("--"));
    if (!arquivo) { console.error("informe o arquivo JSON da colmeia"); process.exit(1); }
    try {
      const cfg = JSON.parse(readFileSync(arquivo, "utf8")) as ConfigColmeia;
      process.stdout.write(resumoTexto(simular(cfg)));
    } catch (e) {
      console.error("erro:", e instanceof Error ? e.message : e);
      process.exit(1);
    }
    break;
  }
  default:
    console.error("comando desconhecido:", comando);
    process.stdout.write(USO);
    process.exit(1);
}
