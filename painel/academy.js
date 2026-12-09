// =====================================================================
//  RVB Academy · tela (Luis, 09/12/2026). Carregada pelo painel só quando a aba "Academy" é aberta.
//  Fala apenas com a função "academy" (tabelas ac_*). Não lê nem grava conversas, leads ou Pipedrive reais.
//  O gabarito fica no servidor: a tela só recebe a correção depois que a pessoa responde.
//  Versão 2 (revisão depois do primeiro teste): erro crítico impede a aprovação, resposta duvidosa vai para o gestor,
//  primeira e última tentativa lado a lado, e data e hora da atividade digitadas no formato brasileiro.
// =====================================================================
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const br = (s) => esc(s).replace(/\n/g, '<br>');
const nota1 = (n) => (n == null ? '–' : String(Math.round(n * 10) / 10).replace('.', ','));
const dt = (s) => (s ? new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const ETAPAS = [['formulario', 'Formulário'], ['agente', 'Agente'], ['passagem', 'Passagem'], ['negociacao', 'WhatsApp'], ['pipedrive', 'Pipedrive'], ['avaliacao', 'Avaliação']];
const etapaDe = (e) => (e === 'entrada' ? 'negociacao' : e);
const QUEM = { c: 'Cliente', v: 'Consultora', a: 'Luis Felipe (agente)' };
const MIDIA = { audio: 'Áudio transcrito', foto: 'Imagem', doc: 'Documento', video: 'Vídeo' };
const SITUACAO = { nao_iniciado: ['Não iniciado', 'cont'], andamento: ['Em andamento', 'parcial'], aprovado: ['Aprovado', 'ok'], erro_critico: ['Não aprovado: erro crítico', 'resg'],
  revisao: ['Aguardando revisão do gestor', 'parcial'], nao_aprovado: ['Não aprovado: nota abaixo do mínimo', 'resg'], anterior: ['Feito na versão anterior: refazer', 'cont'] };
const tagSit = (s, nota) => { const x = SITUACAO[s] || [s, 'cont']; return `<span class="tag ${x[1]}">${x[0]}${nota != null && s === 'aprovado' ? ' · ' + nota1(nota) : ''}</span>`; };

let RAIZ, API, HASH, INI = null, EST = null, DEV = null, ENVIANDO = false, ONDE = '#academy', EU = null;
/** Endereço da tela aberta agora (o painel regrava ao voltar para a aba, para o recarregar cair no mesmo lugar). */
export const onde = () => ONDE;

export function iniciar({ raiz, api, hash }) {
  RAIZ = raiz; API = api; HASH = (h) => { ONDE = h; (hash || (() => {}))(h); };
  RAIZ.classList.add('ac');
  RAIZ.addEventListener('click', aoClicar);
  RAIZ.addEventListener('change', aoMudar);
  RAIZ.addEventListener('input', aoDigitar);
}
/** Abre a tela conforme o endereço: #academy, #academy/historico, #academy/equipe, #academy/caso/<id>, #academy/tentativa/<id>. */
export async function abrir(h) {
  const p = String(h || '').replace(/^#/, '').split('/');
  try {
    if (p[1] === 'caso' && p[2]) return await abrirCaso(p[2]);
    if (p[1] === 'tentativa' && p[2]) return await abrirRevisao(p[2]);
    if (p[1] === 'historico') return await telaHistorico();
    if (p[1] === 'equipe') return await telaEquipe();
    return await telaTrilha();
  } catch (e) { erro(e); }
}
async function eu() { if (!INI) { INI = await API({ acao: 'inicio' }); EU = INI.eu; } return INI; }

function erro(e) { RAIZ.innerHTML = cabecalho('') + `<div class="card ac-erro"><b>Não foi possível carregar.</b> ${esc(e.message || e)} <button class="btn" data-ac="trilha">Voltar à trilha</button></div>`; }
function carregando() { RAIZ.innerHTML = cabecalho('') + '<p class="muted">Carregando…</p>'; }

function cabecalho(aba) {
  const g = EU && EU.gestor;
  return `<div class="ac-top">
    <div><div class="ac-h1">RVB Academy</div><div class="muted small">Treino com atendimentos reais. Nada aqui chega a cliente nem ao Pipedrive.</div></div>
    <div class="ac-sub">
      <button data-ac="trilha" class="${aba === 'trilha' ? 'on' : ''}">Minha trilha</button>
      <button data-ac="historico" class="${aba === 'historico' ? 'on' : ''}">Meu histórico</button>
      ${g ? `<button data-ac="equipe" class="${aba === 'equipe' ? 'on' : ''}">Equipe</button>` : ''}
    </div></div>`;
}

/* ---------------- trilha ---------------- */
async function telaTrilha() {
  if (!INI) carregando();
  INI = await API({ acao: 'inicio' }); EU = INI.eu; EST = null; DEV = null; HASH('#academy');
  const cs = INI.casos, com = cs.filter((c) => c.minha.ultima && c.minha.situacao !== 'anterior');
  const apr = cs.filter((c) => c.minha.situacao === 'aprovado').length;
  const med = (k) => (com.length ? com.reduce((a, c) => a + (c.minha[k].nota || 0), 0) / com.length : null);
  const crit = INI.pendencias.filter((p) => p.tipo === 'erro_critico'), rev = INI.pendencias.filter((p) => p.tipo === 'revisao');
  RAIZ.innerHTML = cabecalho('trilha') + `
    ${EU.gestor && !INI.aberto_equipe ? '<div class="ac-aviso">Em validação: só os gestores veem esta área. A liberação para a equipe fica na aba Equipe.</div>' : ''}
    <div class="ac-kpis">
      <div class="card kpi"><div class="n">${apr}<span class="ac-de"> de ${cs.length}</span></div><div class="l">Casos aprovados</div></div>
      <div class="card kpi${crit.length ? ' ac-kpi-ruim' : ''}"><div class="n">${crit.length}</div><div class="l">Erros críticos pendentes</div></div>
      <div class="card kpi"><div class="n">${nota1(med('primeira'))} <span class="ac-de">→</span> ${nota1(med('ultima'))}</div><div class="l">Nota média: primeira tentativa → última</div></div>
      <div class="card kpi"><div class="n">${rev.length}</div><div class="l">Respostas em revisão do gestor</div></div>
    </div>
    ${blocoPendencias(INI.pendencias, false)}
    <div class="ac-grade">${cs.map(cartaoCaso).join('')}</div>
    ${INI.evolucao.length ? `<div class="card ac-bloco"><h3>Evolução por competência</h3><p class="muted small">Primeira tentativa de cada caso → última tentativa.</p>${evolucao(INI.evolucao)}</div>` : ''}
    <p class="muted small">Um caso é aprovado com nota a partir de ${INI.nota_minima}, sem erro crítico e sem resposta em revisão. Erro crítico: promessa inviável, informação técnica não comprovada ou condição comercial não autorizada.</p>`;
}
function trilhaEtapas(etapas, atual, feitas) {
  return `<div class="ac-etapas">${ETAPAS.map(([k, n], i) => {
    const tem = etapas.includes(k);
    const cls = !tem ? 'na' : k === atual ? 'on' : feitas && feitas.has(k) ? 'ok' : '';
    return `<span class="ac-etapa ${cls}" title="${tem ? '' : 'Este atendimento não passou por esta etapa'}"><i>${i + 1}</i>${n}</span>`;
  }).join('')}</div>`;
}
function cartaoCaso(c) {
  const m = c.minha;
  const botao = m.em_andamento ? 'Continuar' : m.tentativas ? 'Refazer' : 'Começar';
  const notas = m.tentativas > 1 ? `Primeira tentativa: <b>${nota1(m.primeira.nota)}</b> · última: <b>${nota1(m.ultima.nota)}</b> · ${m.tentativas} tentativas` : m.tentativas === 1 ? `Uma tentativa: <b>${nota1(m.ultima.nota)}</b>` : '';
  return `<div class="card ac-caso${m.situacao === 'erro_critico' ? ' ac-caso-ruim' : ''}">
    <div class="ac-caso-top"><span class="ac-num">${c.ordem}</span>${tagSit(m.situacao, m.ultima && m.ultima.nota)}${m.em_andamento && m.ultima ? '<span class="tag parcial">Nova tentativa em andamento</span>' : ''}${c.tem_simulacao ? '<span class="tag ac-sim">Tem trecho de simulação</span>' : ''}</div>
    <h3>${esc(c.titulo)}</h3>
    <div class="ac-hab">${esc(c.habilidade)}</div>
    <div class="muted small">${esc(c.cliente.nome)} · ${esc(c.cliente.empresa)} · ${esc(c.cliente.cidade)}</div>
    <div class="muted small">${esc(c.canal)}</div>
    ${trilhaEtapas(c.etapas)}
    ${notas ? `<div class="small">${notas}</div>` : ''}
    <div class="ac-caso-pe"><button class="btn primario" data-ac="caso" data-id="${esc(c.id)}">${botao}</button>
      ${m.ultima ? `<button class="btn" data-ac="revisao" data-id="${esc(m.ultima.id)}">Ver última avaliação</button>` : ''}
      <span class="muted small">${c.passos} passos</span></div>
  </div>`;
}
function barras(lista) {
  return `<div class="ac-barras">${(lista || []).map((x) => `<div class="ac-barra"><div class="ac-barra-n">${esc(x.nome)}</div>
    <div class="ac-barra-t"><div class="ac-barra-v ${x.nota >= 80 ? 'ok' : x.nota >= 50 ? 'meio' : 'baixo'}" style="width:${Math.max(2, x.nota)}%"></div></div><div class="ac-barra-p">${nota1(x.nota)}</div></div>`).join('')}</div>`;
}
function evolucao(lista) {
  const cor = (n) => (n >= 80 ? 'ok' : n >= 50 ? 'meio' : 'baixo');
  return `<div class="ac-barras">${lista.map((x) => { const d = x.primeira != null && x.ultima != null ? x.ultima - x.primeira : 0; return `<div class="ac-barra ac-evo"><div class="ac-barra-n">${esc(x.nome)}</div>
    <div class="ac-evo-t"><div class="ac-barra-t" title="Primeira tentativa"><div class="ac-barra-v antes" style="width:${Math.max(2, x.primeira || 0)}%"></div></div>
      <div class="ac-barra-t" title="Última tentativa"><div class="ac-barra-v ${cor(x.ultima || 0)}" style="width:${Math.max(2, x.ultima || 0)}%"></div></div></div>
    <div class="ac-barra-p">${nota1(x.primeira)} → ${nota1(x.ultima)}${d ? `<span class="ac-delta ${d > 0 ? 'ok' : 'baixo'}">${d > 0 ? '+' : ''}${nota1(d)}</span>` : ''}</div></div>`; }).join('')}</div>`;
}
function blocoPendencias(l, comPessoa) {
  if (!l.length) return '';
  return `<div class="card ac-bloco ac-pend"><h3>${comPessoa ? 'Erros críticos e revisões pendentes' : 'Pendente: resolva antes de seguir'}</h3>
    ${l.map((p) => `<div class="ac-pend-i ${p.tipo}"><div class="ac-pend-c"><b>${p.tipo === 'erro_critico' ? 'Erro crítico' : 'Em revisão do gestor'}</b>${comPessoa ? ' · ' + esc(p.nome || p.email.split('@')[0]) : ''} · ${esc(p.caso)} · ${esc(p.passo)}
        ${p.criticos.map((k) => `<div class="small"><span class="tag resg">${esc(k.nome)}</span> “${esc(k.trecho)}”<div class="muted">${esc(k.justificativa)}</div></div>`).join('')}
        ${p.tipo === 'revisao' ? `<div class="small muted">${esc(p.motivo_revisao || '')}</div>` : ''}</div>
      <div class="ac-pend-b">${comPessoa ? `<button class="btn" data-ac="revisao" data-id="${esc(p.tentativa_id)}">${p.tipo === 'revisao' ? 'Revisar' : 'Abrir'}</button>` : p.tipo === 'erro_critico' ? `<button class="btn primario" data-ac="caso" data-id="${esc(p.caso_id)}">Refazer o caso</button>` : `<button class="btn" data-ac="revisao" data-id="${esc(p.tentativa_id)}">Ver</button>`}</div></div>`).join('')}</div>`;
}

/* ---------------- caso ---------------- */
async function abrirCaso(id) {
  carregando();
  await eu();
  EST = await API({ acao: 'abrir', caso_id: id }); DEV = null; INI = null;
  HASH('#academy/caso/' + id);
  desenharCaso();
}
function topoCaso() {
  const c = EST.caso, t = EST.tentativa;
  const feitas = new Set(EST.feitos.map((f) => etapaDe(f.etapa)));
  const atual = EST.atual ? etapaDe(EST.atual.etapa) : 'avaliacao';
  if (EST.atual) feitas.delete(atual);
  return `<div class="ac-caso-cab">
    <button class="btn" data-ac="${EST.revisao && EU && EU.gestor && t.email !== EU.email ? 'equipe' : 'trilha'}">← ${EST.revisao && EU && EU.gestor && t.email !== EU.email ? 'Equipe' : 'Trilha'}</button>
    <div class="ac-caso-tit"><b>${esc(c.titulo)}</b><div class="muted small">${esc(c.cliente.nome)} · ${esc(c.cliente.empresa)} · ${esc(c.cliente.cidade)} · ${esc(c.canal)}${EST.revisao && t.nome ? ' · feito por ' + esc(t.nome) : EST.revisao ? ' · ' + esc(t.email) : ''}</div></div>
  </div>${trilhaEtapas(c.etapas, atual, feitas)}`;
}
function desenharCaso() {
  if (!EST.atual && !DEV) return desenharResultado();
  const p = DEV ? DEV.passo : EST.atual;
  RAIZ.innerHTML = cabecalho('trilha') + topoCaso() + `
    <div class="ac-passo-cab"><span class="ac-passo-n">Passo ${p.idx + 1} de ${p.total}</span><b>${esc(p.titulo)}</b>${p.sim ? '<span class="tag ac-sim">Simulação</span>' : ''}</div>
    <div class="ac-duas">
      <div class="ac-material">${p.material.map(material).join('')}<p class="muted small ac-rodape">Falas reais, com nomes de pessoas, empresas e cidades trocados. O que foi criado para o treino aparece marcado como Simulação.</p></div>
      <div class="ac-exerc">${DEV ? devolutiva(DEV.dev, true) : exercicio(p)}</div>
    </div>`;
  window.scrollTo({ top: 0 });
}
function material(m) {
  if (m.t === 'contexto') return `<div class="ac-contexto">${br(m.texto)}</div>`;
  if (m.t === 'nota') return `<div class="ac-nota"><div class="ac-nota-t">${esc(m.titulo)}</div>${m.linhas.map(([r, v]) => `<div class="ac-nota-l"><span>${esc(r)}</span><div>${br(v)}</div></div>`).join('')}</div>`;
  if (m.t === 'conversa') return `<div class="ac-zap"><div class="ac-zap-t">${esc(m.titulo)}</div>${m.msgs.map((f) => `<div class="ac-msg ${f.de}${f.sim ? ' sim' : ''}">
      <div class="ac-msg-q">${QUEM[f.de]}${f.tipo ? ' · ' + MIDIA[f.tipo] : ''}${f.sim ? ' · <b>Simulação</b>' : ''}</div><div>${br(f.x)}</div><div class="ac-msg-h">${esc(f.h)}</div></div>`).join('')}</div>`;
  return '';
}
function exercicio(p) {
  const e = p.exercicio;
  let corpo = '';
  if (e.tipo === 'escolha') corpo = e.opcoes.map((o, i) => `<label class="ac-op"><input type="radio" name="acop" value="${i}"><span>${br(o.t)}</span></label>`).join('');
  if (e.tipo === 'multipla') corpo = e.opcoes.map((o, i) => `<label class="ac-op"><input type="checkbox" name="acop" value="${i}"><span>${br(o.t)}</span></label>`).join('');
  if (e.tipo === 'guiada') corpo = `<textarea id="acTexto" class="ac-texto" rows="7" maxlength="2000" placeholder="Escreva como você escreveria no WhatsApp"></textarea>
    <p class="muted small">A sua mensagem é lida por IA, pelo sentido, não por frase decorada. Promessa que não dá para cumprir, informação técnica sem confirmação e condição não autorizada impedem a aprovação. Se a IA ficar em dúvida, o gestor revisa.</p>`;
  if (e.tipo === 'pipedrive') {
    const ag = e.agora ? `${e.agora.slice(11, 16)} de ${e.agora.slice(8, 10)}/${e.agora.slice(5, 7)}/${e.agora.slice(0, 4)}` : '';
    corpo = `<div class="ac-pd">
    <div class="ac-pd-t">Pipedrive de treino <span>nada aqui vai para o Pipedrive real</span></div>
    <div class="ac-pd-l"><span>Situação do negócio</span><div class="ac-seg">
      <label><input type="radio" name="acst" value="aberto"><span>Aberto</span></label>
      <label><input type="radio" name="acst" value="ganho"><span>Ganho</span></label>
      <label><input type="radio" name="acst" value="perdido"><span>Perdido</span></label></div></div>
    <div class="ac-pd-l" id="acMotivoL" hidden><span>Motivo da perda</span><select id="acMotivo"><option value="">Escolha</option>${e.motivos.map((m) => `<option>${esc(m)}</option>`).join('')}</select></div>
    <div class="ac-pd-l"><span>Nota do negócio</span><textarea id="acNota" rows="3" maxlength="1500" placeholder="O que aconteceu e o que foi combinado"></textarea></div>
    <div class="ac-pd-l"><span>Próxima atividade</span><label class="ac-chk"><input type="checkbox" id="acTem" checked> Criar atividade</label>
      <div class="ac-pd-ativ" id="acAtiv">
        <select id="acTipo" aria-label="Tipo da atividade"><option>WhatsApp</option><option>Ligação</option><option>E-mail</option><option>Tarefa</option></select>
        <label class="ac-campo">Data<input type="text" id="acData" inputmode="numeric" maxlength="10" placeholder="dd/mm/aaaa" autocomplete="off"></label>
        <label class="ac-campo">Hora (24 h)<input type="text" id="acHora" inputmode="numeric" maxlength="5" placeholder="hh:mm" autocomplete="off"></label>
        <input type="text" id="acAssunto" maxlength="120" placeholder="Assunto da atividade">
        ${ag ? `<div class="muted small ac-agora">Neste caso, agora são ${ag}. A atividade precisa ficar depois disso.</div>` : ''}</div></div>
  </div>`;
  }
  return `<div class="card ac-pergunta"><div class="ac-perg-t">${br(e.pergunta)}</div>${corpo}
    <div class="ac-acoes"><button class="btn primario" data-ac="responder">${e.tipo === 'pipedrive' ? 'Salvar no Pipedrive de treino' : e.tipo === 'guiada' ? 'Enviar para correção' : 'Responder'}</button><span class="ac-msg-erro" id="acErro" role="alert"></span></div></div>`;
}
/** dd/mm/aaaa → aaaa-mm-dd. Devolve '' se o texto não estiver completo. */
function dataIso(s) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s).trim()); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; }
function lerResposta(p) {
  const e = p.exercicio, q = (s) => RAIZ.querySelector(s);
  if (e.tipo === 'escolha') { const m = q('input[name=acop]:checked'); if (!m) throw new Error('Escolha uma opção.'); return { indice: Number(m.value) }; }
  if (e.tipo === 'multipla') return { indices: [...RAIZ.querySelectorAll('input[name=acop]:checked')].map((x) => Number(x.value)) };
  if (e.tipo === 'guiada') { const t = q('#acTexto').value.trim(); if (t.length < 15) throw new Error('Escreva a mensagem antes de enviar.'); return { texto: t }; }
  const st = q('input[name=acst]:checked'); if (!st) throw new Error('Marque a situação do negócio.');
  if (st.value === 'perdido' && !q('#acMotivo').value) throw new Error('Escolha o motivo da perda.');
  const tem = q('#acTem').checked, dataTxt = q('#acData').value.trim(), hora = q('#acHora').value.trim();
  if (tem && !dataIso(dataTxt)) throw new Error('Informe a data da atividade completa, no formato dia/mês/ano. Exemplo: 09/12/2026.');
  if (tem && hora && !/^\d{2}:\d{2}$/.test(hora)) throw new Error('Informe a hora com quatro números, no formato 24 horas. Exemplo: 09:30 ou 14:00.');
  return { status: st.value, motivo: q('#acMotivo').value || null, nota: q('#acNota').value.trim(),
    atividade: { tem, tipo: q('#acTipo').value, data: dataIso(dataTxt), hora, assunto: q('#acAssunto').value.trim() } };
}
async function responder() {
  if (ENVIANDO || !EST || !EST.atual) return;
  const p = EST.atual, msg = RAIZ.querySelector('#acErro'), botao = RAIZ.querySelector('[data-ac=responder]');
  let r; try { r = lerResposta(p); } catch (e) { msg.textContent = e.message; return; }
  ENVIANDO = true; msg.textContent = ''; botao.disabled = true; const rotulo = botao.textContent; if (p.exercicio.tipo === 'guiada') botao.textContent = 'Corrigindo…';
  try {
    const d = await API({ acao: 'responder', tentativa_id: EST.tentativa.id, passo_id: p.id, resposta: r });
    EST.feitos.push({ ...p, pontos_obtidos: d.devolutiva.pontos, comportamento: d.devolutiva.comportamento, comportamento_nome: d.devolutiva.comportamento_nome, detalhe: d.devolutiva.detalhe });
    EST.atual = d.proximo; if (d.resultado) { EST.resultado = d.resultado; EST.tentativa.status = 'concluida'; EST.tentativa.nota = d.resultado.nota; }
    DEV = { passo: p, dev: d.devolutiva }; INI = null;
    desenharCaso();
  } catch (e) { msg.textContent = e.message || 'Não foi possível salvar. Tente de novo.'; const b = RAIZ.querySelector('[data-ac=responder]'); if (b) { b.disabled = false; b.textContent = rotulo; } }
  ENVIANDO = false;
}
function selo(pts, max, critico) { const c = critico ? 'baixo' : pts >= max ? 'ok' : pts > 0 ? 'meio' : 'baixo'; return `<span class="ac-pts ${c}">${pts} de ${max}</span>`; }
function avisosCorrecao(x) {
  const crit = (x.criticos || []).map((k) => `<div class="ac-critico"><b>Erro crítico: ${esc(k.nome)}</b><div>Trecho: “${br(k.trecho)}”</div><div class="ac-dev-w">${br(k.justificativa)}</div>
      <div class="small">Este passo vale zero e a tentativa não pode ser aprovada, seja qual for a nota.</div></div>`).join('');
  const rev = x.revisao ? `<div class="ac-emrev"><b>Em revisão do gestor</b><div>${br(x.revisao)}</div><div class="small">A tentativa só é aprovada depois que o gestor revisar esta resposta.</div></div>` : '';
  const ges = x.revisao_gestor ? `<div class="ac-dev-real"><b>Revisão do gestor:</b> ${x.revisao_gestor.decisao === 'erro_critico' ? 'erro crítico confirmado' : 'sem erro crítico'}${x.revisao_gestor.comentario ? '. ' + br(x.revisao_gestor.comentario) : ''}</div>` : '';
  return crit + rev + ges;
}
function devolutiva(d, comBotao) {
  const x = d.detalhe; let corpo = '';
  if (x.tipo === 'escolha') corpo = x.opcoes.map((o) => `<div class="ac-dev-op${o.melhor ? ' melhor' : ''}${o.escolhida ? ' sua' : ''}">
      <div class="ac-dev-tags">${o.escolhida ? '<span class="tag">Sua resposta</span>' : ''}${o.melhor ? '<span class="tag ok">Resposta recomendada</span>' : ''}${o.critico ? `<span class="tag resg">Erro crítico: ${esc(o.critico)}</span>` : ''}${o.real ? '<span class="tag ac-real">Foi o que aconteceu na conversa real</span>' : ''}</div>
      <div class="ac-dev-t">${br(o.t)}</div><div class="ac-dev-w">${br(o.why)}</div></div>`).join('');
  if (x.tipo === 'multipla') corpo = x.opcoes.map((o) => { const ok = o.certo === o.marcada; return `<div class="ac-dev-op ${ok ? 'certo' : 'errado'}">
      <div class="ac-dev-t"><b>${ok ? '✓' : '✗'}</b> ${br(o.t)} <span class="muted small">${o.certo ? '· devia marcar' : '· não devia marcar'}${o.marcada ? ' · você marcou' : ''}</span></div><div class="ac-dev-w">${br(o.why)}</div></div>`; }).join('');
  if (x.tipo === 'guiada') corpo = `<div class="ac-dev-sua"><span class="tag">Sua mensagem</span><div>${br(x.texto)}</div></div>${criterios(x.criterios)}
      ${x.comentario ? `<div class="ac-dev-real">${br(x.comentario)}</div>` : ''}
      <div class="ac-dev-op melhor"><div class="ac-dev-tags"><span class="tag ok">Um jeito de escrever</span>${x.modelo_real ? '<span class="tag ac-real">É a mensagem enviada na conversa real</span>' : ''}</div><div class="ac-dev-t">${br(x.modelo)}</div></div>
      ${x.real ? `<div class="ac-dev-real">${br(x.real)}</div>` : ''}<p class="muted small">${x.avaliador === 'ia' ? 'Correção feita por IA e conferida pelas regras do caso.' : 'A IA não respondeu: correção só pelos critérios automáticos, com revisão do gestor.'}</p>`;
  if (x.tipo === 'pipedrive') { const g = x.registro; corpo = `<div class="ac-dev-sua"><span class="tag">Seu registro</span><div>Situação: <b>${esc(g.status || '–')}</b>${g.motivo ? ' · motivo: ' + esc(g.motivo) : ''}<br>
      Atividade: ${g.atividade ? esc(g.atividade.tipo) + ' em ' + esc(g.atividade.data.split('-').reverse().join('/')) + (g.atividade.hora ? ' às ' + esc(g.atividade.hora) : ', sem hora') : 'nenhuma'}<br>Nota: ${g.nota ? br(g.nota) : '<i>vazia</i>'}</div></div>
      ${criterios(x.criterios)}${x.explicacao ? `<div class="ac-dev-real">${br(x.explicacao)}</div>` : ''}`; }
  return `<div class="card ac-dev"><div class="ac-dev-cab">${selo(d.pontos, d.max, (x.criticos || []).length)}<span class="muted small">${esc(d.comportamento_nome || '')}</span></div>${avisosCorrecao(x)}${corpo}
    ${comBotao ? `<div class="ac-acoes"><button class="btn primario" data-ac="seguir">${EST.atual ? 'Continuar' : 'Ver avaliação'}</button></div>` : ''}</div>`;
}
function criterios(l) { return `<ul class="ac-crit">${(l || []).map((k) => `<li class="${k.ok ? 'ok' : k.parcial ? 'meio' : 'no'}"><b>${k.ok ? '✓' : k.parcial ? '½' : '✗'}</b> ${esc(k.texto)}${k.justificativa ? `<div class="ac-crit-j">${esc(k.justificativa)}</div>` : ''}</li>`).join('')}</ul>`; }

/* ---------------- resultado e revisão ---------------- */
function formRevisao(f) {
  const x = f.detalhe, k = (x.criticos || [])[0];
  return `<div class="ac-revform" data-passo="${esc(f.id)}"><b>Decisão do gestor</b>
    <div class="ac-revform-l"><select class="acRevCat" aria-label="Tipo do erro crítico"><option value="">Tipo do erro crítico</option>${Object.entries(INI.categorias).map(([c, n]) => `<option value="${c}"${k && k.categoria === c ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <input type="text" class="acRevTrecho" maxlength="400" placeholder="Trecho da mensagem" value="${esc(k ? k.trecho : '')}"></div>
    <textarea class="acRevCom" rows="2" maxlength="600" placeholder="Comentário para a consultora"></textarea>
    <div class="ac-acoes"><button class="btn" data-ac="rev-ok">Sem erro crítico</button><button class="btn ac-btn-ruim" data-ac="rev-critico">Confirmar erro crítico</button><span class="ac-msg-erro"></span></div></div>`;
}
function desenharResultado() {
  const r = EST.resultado, t = EST.tentativa, sit = r ? r.situacao : null;
  const frase = { aprovado: 'Caso aprovado.', erro_critico: `Não aprovado: ${r && r.erros_criticos} erro${r && r.erros_criticos > 1 ? 's' : ''} crítico${r && r.erros_criticos > 1 ? 's' : ''}. A nota não vale como aprovação. Refaça o caso.`,
    revisao: 'Aguardando a revisão do gestor em uma resposta. Até lá, o caso não está aprovado.', nao_aprovado: `Não aprovado: a nota mínima é ${r && r.nota_minima}.`, anterior: 'Tentativa feita antes da revisão da avaliação. Refaça o caso na versão atual.' }[sit] || '';
  RAIZ.innerHTML = cabecalho(EST.revisao ? '' : 'trilha') + topoCaso() + (r ? `
    <div class="ac-res">
      <div class="card ac-res-nota ${sit === 'aprovado' ? 'ok' : sit === 'erro_critico' || sit === 'nao_aprovado' ? 'ruim' : 'meio'}">${tagSit(sit)}<div class="ac-res-n">${nota1(r.nota)}</div><div class="muted">de 100 · ${r.pontos} de ${r.max} pontos</div>
        <div class="ac-res-f">${esc(frase)}</div>
        <div class="muted small">${t.concluida_em ? 'Concluído em ' + dt(t.concluida_em) : ''}</div>
        ${EST.revisao && t.email !== (EU && EU.email) ? '' : `<div class="ac-acoes"><button class="btn primario" data-ac="${sit === 'aprovado' ? 'trilha' : 'caso'}" data-id="${esc(EST.caso.id)}">${sit === 'aprovado' ? 'Voltar à trilha' : 'Refazer o caso'}</button>${sit === 'aprovado' ? `<button class="btn" data-ac="caso" data-id="${esc(EST.caso.id)}">Refazer</button>` : '<button class="btn" data-ac="trilha">Voltar à trilha</button>'}</div>`}</div>
      <div class="card ac-bloco"><h3>Avaliação comercial por comportamento</h3>${barras(r.comportamentos)}</div>
    </div>` : `<div class="ac-aviso">Tentativa em andamento: ${EST.feitos.length} de ${EST.caso.passos} passos respondidos.</div>`) + `
    <h3 class="ac-rev-t">Passo a passo</h3>
    ${EST.feitos.map((f) => { const x = f.detalhe || {}, pend = (x.criticos || []).length || x.revisao; const podeRev = EST.pode_revisar && x.tipo === 'guiada' && pend;
      return `<details class="card ac-rev"${pend ? ' open' : ''}><summary><span class="ac-passo-n">${f.idx + 1}</span><b>${esc(f.titulo)}</b>${f.sim ? '<span class="tag ac-sim">Simulação</span>' : ''}${(x.criticos || []).length ? '<span class="tag resg">Erro crítico</span>' : ''}${x.revisao ? '<span class="tag parcial">Em revisão</span>' : ''}<span class="sp"></span>${selo(f.pontos_obtidos, f.pontos, (x.criticos || []).length)}</summary>
      <div class="ac-duas"><div class="ac-material">${f.material.map(material).join('')}</div><div class="ac-exerc"><div class="ac-perg-t">${br(f.exercicio.pergunta)}</div>${devolutiva({ pontos: f.pontos_obtidos, max: f.pontos, comportamento_nome: f.comportamento_nome, detalhe: x }, false)}${podeRev ? formRevisao(f) : ''}</div></div></details>`; }).join('')}`;
  window.scrollTo({ top: 0 });
}
async function abrirRevisao(id) {
  carregando();
  await eu();
  EST = await API({ acao: 'tentativa', id }); DEV = null; HASH('#academy/tentativa/' + id);
  desenharResultado();
}
async function revisar(botao, decisao) {
  const f = botao.closest('.ac-revform'), msg = f.querySelector('.ac-msg-erro');
  const corpo = { acao: 'revisar', tentativa_id: EST.tentativa.id, passo_id: f.dataset.passo, decisao, categoria: f.querySelector('.acRevCat').value, trecho: f.querySelector('.acRevTrecho').value.trim(), comentario: f.querySelector('.acRevCom').value.trim() };
  if (decisao === 'erro_critico' && !corpo.categoria) { msg.textContent = 'Escolha o tipo do erro crítico.'; return; }
  try { await API(corpo); INI = null; await abrirRevisao(EST.tentativa.id); } catch (e) { msg.textContent = e.message || 'Não foi possível salvar.'; }
}

/* ---------------- histórico ---------------- */
function tabelaTentativas(l, comPessoa) {
  if (!l.length) return '<p class="muted">Nenhuma tentativa ainda.</p>';
  return `<div class="ac-tab-wrap"><table class="ac-tab"><thead><tr>${comPessoa ? '<th>Pessoa</th>' : ''}<th>Caso</th><th>Situação</th><th>Nota</th><th>Início</th><th>Fim</th><th></th></tr></thead><tbody>
    ${l.map((t) => `<tr>${comPessoa ? `<td>${esc(t.nome || t.email.split('@')[0])}</td>` : ''}<td>${esc(t.caso)}</td>
      <td>${t.status === 'concluida' ? tagSit(t.situacao) : `<span class="tag parcial">Passo ${t.passo + 1}${t.passos ? ' de ' + t.passos : ''}</span>`}</td>
      <td><b>${nota1(t.nota)}</b></td><td>${dt(t.iniciada_em)}</td><td>${dt(t.concluida_em)}</td><td><button class="btn" data-ac="revisao" data-id="${esc(t.id)}">Abrir</button></td></tr>`).join('')}</tbody></table></div>`;
}
async function telaHistorico() {
  carregando();
  await eu();
  const h = await API({ acao: 'historico' }); HASH('#academy/historico');
  RAIZ.innerHTML = cabecalho('historico') + `<div class="card ac-bloco"><h3>Minhas tentativas</h3><p class="muted small">Da mais recente para a mais antiga. Vale para a aprovação a última tentativa de cada caso.</p>${tabelaTentativas(h.tentativas, false)}</div>`;
}

/* ---------------- equipe (gestor) ---------------- */
function celulaCaso(x) {
  if (!x.ultima) return x.em_andamento ? '<span class="tag parcial">andando</span>' : '<span class="muted">–</span>';
  const cor = { aprovado: 'ok', erro_critico: 'resg', revisao: 'parcial', nao_aprovado: 'resg', anterior: 'cont' }[x.situacao] || 'cont';
  const marca = { erro_critico: ' ⚠', revisao: ' ?', anterior: ' (v1)' }[x.situacao] || '';
  return `<span class="tag ${cor}" title="${esc((SITUACAO[x.situacao] || [''])[0])}">${x.tentativas > 1 ? nota1(x.primeira.nota) + ' → ' : ''}${nota1(x.ultima.nota)}${marca}</span>`;
}
async function telaEquipe() {
  carregando();
  await eu();
  const e = await API({ acao: 'equipe' }); HASH('#academy/equipe');
  const crit = e.pendencias.filter((p) => p.tipo === 'erro_critico').length, rev = e.pendencias.filter((p) => p.tipo === 'revisao').length;
  RAIZ.innerHTML = cabecalho('equipe') + `
    <div class="card ac-libera"><div><b>${e.aberto_equipe ? 'Liberado para a equipe' : 'Fechado: só gestores'}</b>
      <div class="muted small">${e.aberto_equipe ? 'Todos os logins @rvb.com.br veem a aba Academy.' : 'A aba Academy só aparece para: ' + esc(e.gestores.join(', ')) + '.'}</div></div>
      <button class="btn ${e.aberto_equipe ? '' : 'primario'}" data-ac="liberar" data-v="${e.aberto_equipe ? '0' : '1'}">${e.aberto_equipe ? 'Fechar para a equipe' : 'Liberar para a equipe'}</button></div>
    <div class="ac-kpis">
      <div class="card kpi"><div class="n">${e.pessoas.length}</div><div class="l">Pessoas que já entraram</div></div>
      <div class="card kpi"><div class="n">${e.pessoas.reduce((a, p) => a + p.aprovados, 0)}</div><div class="l">Casos aprovados (somando a equipe)</div></div>
      <div class="card kpi${crit ? ' ac-kpi-ruim' : ''}"><div class="n">${crit}</div><div class="l">Erros críticos pendentes</div></div>
      <div class="card kpi"><div class="n">${rev}</div><div class="l">Respostas esperando a sua revisão</div></div>
    </div>
    ${blocoPendencias(e.pendencias, true)}
    <div class="card ac-bloco"><h3>Por pessoa</h3><p class="muted small">Em cada caso: nota da primeira tentativa → nota da última. ⚠ erro crítico pendente · ? em revisão · (v1) feito antes da revisão da avaliação.</p>${e.pessoas.length ? `<div class="ac-tab-wrap"><table class="ac-tab"><thead><tr><th>Pessoa</th><th>Aprovados</th><th>Média 1ª → última</th>${e.casos.map((c) => `<th title="${esc(c.titulo)}">Caso ${c.ordem}</th>`).join('')}<th>Competência mais fraca hoje</th><th>Última atividade</th></tr></thead><tbody>
      ${e.pessoas.map((p) => { const fr = p.evolucao.filter((x) => x.ultima != null).sort((a, b) => a.ultima - b.ultima)[0]; return `<tr><td><b>${esc(p.nome)}</b><div class="muted small">${esc(p.email)}</div></td>
        <td>${p.aprovados} de ${e.casos.length}${p.erros_criticos ? ` <span class="tag resg">${p.erros_criticos} com erro crítico</span>` : ''}${p.revisoes ? ` <span class="tag parcial">${p.revisoes} em revisão</span>` : ''}</td>
        <td><b>${nota1(p.media_primeira)} → ${nota1(p.media_ultima)}</b></td>
        ${p.por_caso.map((x) => `<td>${celulaCaso(x)}</td>`).join('')}<td class="small">${fr ? esc(fr.nome) + ' (' + nota1(fr.ultima) + ')' : '–'}</td><td>${dt(p.ultima)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Ninguém fez um caso ainda.</p>'}</div>
    ${e.evolucao.length ? `<div class="card ac-bloco"><h3>Evolução da equipe por competência</h3><p class="muted small">Primeira tentativa de cada pessoa em cada caso → última tentativa.</p>${evolucao(e.evolucao)}</div>` : ''}
    <div class="card ac-bloco"><h3>Tentativas</h3>${tabelaTentativas(e.tentativas, true)}</div>`;
}

/* ---------------- eventos ---------------- */
async function aoClicar(ev) {
  const b = ev.target.closest('[data-ac]'); if (!b) return;
  const a = b.dataset.ac;
  try {
    if (a === 'trilha') return await telaTrilha();
    if (a === 'historico') return await telaHistorico();
    if (a === 'equipe') return await telaEquipe();
    if (a === 'caso') return await abrirCaso(b.dataset.id);
    if (a === 'revisao') return await abrirRevisao(b.dataset.id);
    if (a === 'responder') return await responder();
    if (a === 'seguir') { DEV = null; return desenharCaso(); }
    if (a === 'rev-ok') return await revisar(b, 'sem_erro');
    if (a === 'rev-critico') return await revisar(b, 'erro_critico');
    if (a === 'liberar') {
      const abrirEq = b.dataset.v === '1';
      if (!confirm(abrirEq ? 'Liberar o RVB Academy para toda a equipe?' : 'Fechar o RVB Academy para a equipe? Só os gestores continuam vendo.')) return;
      await API({ acao: 'config', aberto_equipe: abrirEq }); INI = null; return await telaEquipe();
    }
  } catch (e) { erro(e); }
}
function aoMudar(ev) {
  const t = ev.target;
  if (t.name === 'acst') { const l = RAIZ.querySelector('#acMotivoL'); if (l) l.hidden = t.value !== 'perdido'; }
  if (t.id === 'acTem') { const d = RAIZ.querySelector('#acAtiv'); if (d) d.hidden = !t.checked; }
}
/** Máscara de data (dd/mm/aaaa) e de hora (hh:mm) enquanto a pessoa digita. */
function aoDigitar(ev) {
  const t = ev.target;
  if (t.id === 'acData') { const n = t.value.replace(/\D/g, '').slice(0, 8); t.value = n.length > 4 ? `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}` : n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n; }
  if (t.id === 'acHora') { const n = t.value.replace(/\D/g, '').slice(0, 4); t.value = n.length > 2 ? `${n.slice(0, 2)}:${n.slice(2)}` : n; }
}
