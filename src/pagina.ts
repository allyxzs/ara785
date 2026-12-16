// Página-objeto: a colmeia. Quadro de madeira de apiário, favos hexagonais
// de cera, abelhas operárias com listras e asas; a travada fica cinza de
// cabeça para baixo. Nada de esqueleto genérico: o layout É o favo.
export function paginaHTML(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARA 785 — Workers Studio · colmeia</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:Georgia,'Times New Roman',serif;color:#4a2f0d;
    background:repeating-linear-gradient(90deg,#8a5a2b 0 118px,#7c4f24 118px 122px);}
  .quadro{max-width:1080px;margin:26px auto;background:#fdf3d3;border:14px solid #6e451c;
    border-radius:6px;box-shadow:0 18px 40px rgba(0,0,0,.45),inset 0 0 60px #f3df9e;padding:22px 26px 28px}
  h1{margin:0;font-size:30px;letter-spacing:.5px}
  h1 .num{color:#b97a10}
  .slogan{font-style:italic;color:#8a6a35;margin:4px 0 18px}
  .controles{display:flex;flex-wrap:wrap;gap:14px;align-items:end;background:#fbeec2;
    border:2px dashed #c9973f;border-radius:10px;padding:14px 16px;margin-bottom:20px}
  label{font-size:13px;font-weight:bold;display:flex;flex-direction:column;gap:5px}
  input,select{font-family:inherit;font-size:15px;padding:6px 8px;border:2px solid #c9973f;
    border-radius:6px;background:#fffdf4;color:#4a2f0d;width:130px}
  button{font-family:inherit;font-size:16px;font-weight:bold;cursor:pointer;color:#fff8e6;
    background:#d97c16;border:3px solid #7a4a12;border-radius:999px;padding:9px 22px;
    box-shadow:0 3px 0 #7a4a12}
  button:active{transform:translateY(2px);box-shadow:0 1px 0 #7a4a12}
  .favos{display:flex;flex-wrap:wrap;gap:6px 4px;justify-content:center;padding:10px 0 4px}
  .favo{width:158px;height:176px;position:relative;text-align:center;
    clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);
    background:#f6c453;padding:30px 14px 10px}
  .favo:nth-child(even){background:#eeb23c;margin-top:44px}
  .favo.sobrecarregada{background:#e08a2e}
  .favo.ociosa{background:#f9e2a0}
  .favo.travada{background:#cbbfa5}
  .abelha{width:54px;height:40px;margin:0 auto 4px;position:relative;border-radius:50%;
    background:repeating-linear-gradient(90deg,#f2b705 0 11px,#33240a 11px 20px);
    border:2px solid #33240a}
  .abelha::before,.abelha::after{content:"";position:absolute;top:-14px;width:26px;height:16px;
    background:rgba(230,244,255,.85);border:1.5px solid #9db8c4;border-radius:50%}
  .abelha::before{left:2px;transform:rotate(-24deg)}
  .abelha::after{right:2px;transform:rotate(24deg)}
  .favo.travada .abelha{transform:rotate(160deg);filter:grayscale(.8)}
  .nome{font-weight:bold;font-size:15px}
  .estado{font-size:12px;text-transform:uppercase;letter-spacing:1px}
  .travada .estado{color:#b3402e;font-weight:bold}
  .dados{font-size:12.5px;line-height:1.45;margin-top:3px}
  .rotulo{margin-top:20px;background:#fff8e0;border:2px solid #c9973f;border-radius:4px;
    padding:14px 18px;box-shadow:0 2px 0 #e3cf96}
  .rotulo h2{margin:0 0 6px;font-size:19px}
  .rotulo ul{margin:6px 0 0;padding-left:20px}
  .resumo{display:flex;flex-wrap:wrap;gap:10px 26px;font-size:15px;margin-top:6px}
  .resumo b{color:#b97a10}
  footer{margin-top:16px;font-size:13px;color:#8a6a35;font-style:italic}
</style></head><body>
<div class="quadro">
  <h1><span class="num">ARA 785</span> · Workers Studio</h1>
  <p class="slogan">A colmeia dos seus processos em segundo plano: cada favo é um worker, cada abelha bate heartbeat — quem silencia, o apiário detecta.</p>
  <div class="controles">
    <label>Workers (abelhas)<input id="workers" type="number" min="1" max="24" value="6"></label>
    <label>Tarefas na fila<input id="tarefas" type="number" min="1" max="60" value="14"></label>
    <label>Worker travado<select id="travado"><option value="">nenhum</option></select></label>
    <label>Alvo de utilização %<input id="alvo" type="number" min="10" max="95" value="70"></label>
    <button id="simular">Soltar as abelhas</button>
  </div>
  <div class="favos" id="favos"></div>
  <div class="rotulo" id="rotulo"></div>
  <footer>Simulação local e determinística em 127.0.0.1:7850 — nenhum processo real é criado e nada sai da máquina.</footer>
</div>
<script>
const NOMES=["enviar-e-mails","miniaturas","relatório","indexar-busca","backup","transcodificar","sincronizar","boletos","limpar-sessões","exportar","push","auditoria","banners","fechamento","webhooks","relatório-mensal","compactar-logs","migrar-dados","gerar-pdf","cache-aquecer"];
function montarTravados(){
  const n=+document.getElementById('workers').value, sel=document.getElementById('travado');
  const atual=sel.value; sel.innerHTML='<option value="">nenhum</option>';
  for(let i=1;i<=n;i++){const nome='abelha-'+String(i).padStart(2,'0');
    sel.innerHTML+='<option value="'+nome+'">'+nome+'</option>';}
  sel.value=[...sel.options].some(o=>o.value===atual)?atual:'abelha-04';
  if(!sel.value && n>=4) sel.value='abelha-04';
}
async function simular(){
  const workers=+document.getElementById('workers').value;
  const qtd=+document.getElementById('tarefas').value;
  const travado=document.getElementById('travado').value;
  const tarefas=Array.from({length:qtd},(_,i)=>({nome:NOMES[i%NOMES.length]+(i>=NOMES.length?'-'+(Math.floor(i/NOMES.length)+1):''),
    duracao_ms:1800+((i*2653)%13200),prioridade:i%4===0?2:(i%3===0?1:0)}));
  const cfg={trabalhadores:workers,tarefas,heartbeat_ms:1000,limiar_travado_ms:3000,
    alvo_utilizacao_pct:+document.getElementById('alvo').value,
    travados:travado?[travado]:[]};
  const rel=await (await fetch('/api/simular',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(cfg)})).json();
  if(rel.erro){document.getElementById('rotulo').innerHTML='<h2>Ops</h2><p>'+rel.erro+'</p>';return;}
  document.getElementById('favos').innerHTML=rel.abelhas.map(a=>
    '<div class="favo '+a.estado+'"><div class="abelha"></div><div class="nome">'+a.nome+'</div>'+
    '<div class="estado">'+a.estado+'</div><div class="dados">utilização '+a.utilizacao_pct+'%<br>'+
    a.tarefas.length+' tarefa(s) · '+a.ocupado_ms+' ms<br>heartbeat ×'+a.heartbeats+
    ' · lat '+a.latencia_media_ms+' ms</div></div>').join('');
  document.getElementById('rotulo').innerHTML=
    '<h2>Rótulo do pote de mel — escala: '+rel.escala.acao+' ('+rel.escala.trabalhadores_atuais+
    ' → '+rel.escala.trabalhadores_sugeridos+' workers)</h2>'+
    '<div class="resumo"><span>makespan <b>'+rel.makespan_ms+' ms</b></span>'+
    '<span>vazão <b>'+rel.vazao_tarefas_min+' tarefas/min</b></span>'+
    '<span>utilização média <b>'+rel.utilizacao_media_pct+'%</b></span>'+
    '<span>espera média <b>'+rel.espera_media_ms+' ms</b></span>'+
    '<span>espera p95 <b>'+rel.espera_p95_ms+' ms</b></span>'+
    (rel.travados_detectados.length?'<span>travada: <b>'+rel.travados_detectados.join(', ')+
      '</b> ('+rel.tarefas_redistribuidas+' redistribuída(s))</span>':'')+'</div>'+
    '<ul>'+rel.escala.motivos.map(m=>'<li>'+m+'</li>').join('')+'</ul>';
}
document.getElementById('workers').addEventListener('change',montarTravados);
document.getElementById('simular').addEventListener('click',simular);
montarTravados(); simular();
</script></body></html>
`;
}
