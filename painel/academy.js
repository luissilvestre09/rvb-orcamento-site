// =====================================================================
//  RVB Academy · tela (Luis, 09/12/2026). Carregada pelo painel só quando a aba "Academy" é aberta.
//  Fala apenas com a função "academy" (tabelas ac_*). Não lê nem grava conversas, leads ou Pipedrive reais.
//  O gabarito fica no servidor: a tela só recebe a correção depois que a pessoa responde.
// =====================================================================
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const br = (s) => esc(s).replace(/\n/g, '<br>');
const nota1 = (n) => (n == null ? '–' : String(Math.round(n * 10) / 10).replace('.', ','));
const dt = (s) => (s ? new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const ETAPAS = [['formulario', 'Formulário'], ['agente', 'Agente'], ['passagem', 'Passagem'], ['negociacao', 'WhatsApp'], ['pipedrive', 'Pipedrive'], ['avaliacao', 'Avaliação']];
const etapaDe = (e) => (e === 'entrada' ? 'negociacao' : e);
const QUEM = { c: 'Cliente', v: 'Consultora', a: 'Luis Felipe (agente)' };
const MIDIA = { audio: 'Áudio transcrito', foto: 'Imagem', doc: 'Documento', video: 'Vídeo' };

let RAIZ, API, HASH, INI = null, EST = null, DEV = null, ENVIANDO = false, ONDE = '#academy', EU = null;
/** Endereço da tela aberta agora (o painel regrava ao voltar para a aba, para o recarregar cair no mesmo lugar). */
export const onde = () => ONDE;

export function iniciar({ raiz, api, hash }) {
  RAIZ = raiz; API = api; HASH = (h) => { ONDE = h; (hash || (() => {}))(h); };
  RAIZ.classList.add('ac');
  RAIZ.addEventListener('click', aoClicar);
  RAIZ.addEventListener('change', aoMudar);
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

function erro(e) { RAIZ.innerHTML = cabecalho('') + `<div class="card ac-erro"><b>Não foi possível carregar.</b> ${esc(e.message || e)} <button class="btn" data-ac="trilha">Tentar de novo</button></div>`; }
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
  const cs = INI.casos, feitos = cs.filter((c) => c.minha.tentativas > 0);
  const media = feitos.length ? feitos.reduce((a, c) => a + c.minha.melhor_nota, 0) / feitos.length : null;
  const comp = (INI.meus_comportamentos || []).slice().sort((a, b) => b.nota - a.nota);
  RAIZ.innerHTML = cabecalho('trilha') + `
    ${INI.eu.gestor && !INI.aberto_equipe ? '<div class="ac-aviso">Em validação: só os gestores veem esta área. A liberação para a equipe fica na aba Equipe.</div>' : ''}
    <div class="ac-kpis">
      <div class="card kpi"><div class="n">${feitos.length}<span class="ac-de"> de ${cs.length}</span></div><div class="l">Casos concluídos</div></div>
      <div class="card kpi"><div class="n">${nota1(media)}</div><div class="l">Nota média (melhor tentativa de cada caso)</div></div>
      <div class="card kpi"><div class="ac-kt">${comp.length ? esc(comp[0].nome) : '–'}</div><div class="l">Ponto mais forte</div></div>
      <div class="card kpi"><div class="ac-kt">${comp.length > 1 ? esc(comp[comp.length - 1].nome) : '–'}</div><div class="l">Ponto para treinar</div></div>
    </div>
    <div class="ac-grade">${cs.map(cartaoCaso).join('')}</div>
    ${comp.length ? `<div class="card ac-bloco"><h3>Meus comportamentos</h3>${barras(INI.meus_comportamentos)}</div>` : ''}`;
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
  const tag = m.em_andamento ? '<span class="tag parcial">Em andamento</span>' : m.tentativas ? `<span class="tag ok">Concluído · ${nota1(m.melhor_nota)}</span>` : '<span class="tag cont">Não iniciado</span>';
  const botao = m.em_andamento ? 'Continuar' : m.tentativas ? 'Refazer' : 'Começar';
  return `<div class="card ac-caso">
    <div class="ac-caso-top"><span class="ac-num">${c.ordem}</span>${tag}${c.tem_simulacao ? '<span class="tag ac-sim">Tem trecho de simulação</span>' : ''}</div>
    <h3>${esc(c.titulo)}</h3>
    <div class="ac-hab">${esc(c.habilidade)}</div>
    <div class="muted small">${esc(c.cliente.nome)} · ${esc(c.cliente.empresa)} · ${esc(c.cliente.cidade)}</div>
    <div class="muted small">${esc(c.canal)}</div>
    ${trilhaEtapas(c.etapas)}
    <div class="ac-caso-pe"><button class="btn primario" data-ac="caso" data-id="${esc(c.id)}">${botao}</button>
      ${m.ultima_id ? `<button class="btn" data-ac="revisao" data-id="${esc(m.ultima_id)}">Ver última avaliação</button>` : ''}
      <span class="muted small">${c.passos} passos</span></div>
  </div>`;
}
function barras(lista) {
  return `<div class="ac-barras">${(lista || []).map((x) => `<div class="ac-barra"><div class="ac-barra-n">${esc(x.nome)}</div>
    <div class="ac-barra-t"><div class="ac-barra-v ${x.nota >= 80 ? 'ok' : x.nota >= 50 ? 'meio' : 'baixo'}" style="width:${Math.max(2, x.nota)}%"></div></div><div class="ac-barra-p">${nota1(x.nota)}</div></div>`).join('')}</div>`;
}

/* ---------------- caso ---------------- */
async function abrirCaso(id) {
  carregando();
  if (!EU) { INI = await API({ acao: 'inicio' }); EU = INI.eu; }
  EST = await API({ acao: 'abrir', caso_id: id }); DEV = null;
  HASH('#academy/caso/' + id);
  desenharCaso();
}
function topoCaso() {
  const c = EST.caso, t = EST.tentativa;
  const feitas = new Set(EST.feitos.map((f) => etapaDe(f.etapa)));
  const atual = EST.atual ? etapaDe(EST.atual.etapa) : 'avaliacao';
  if (EST.atual) feitas.delete(atual);
  return `<div class="ac-caso-cab">
    <button class="btn" data-ac="trilha">← Trilha</button>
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
    <p class="muted small">A correção desta resposta é automática, por critérios. A avaliação por IA entra na próxima fase.</p>`;
  if (e.tipo === 'pipedrive') corpo = `<div class="ac-pd">
    <div class="ac-pd-t">Pipedrive de treino <span>nada aqui vai para o Pipedrive real</span></div>
    <div class="ac-pd-l"><span>Situação do negócio</span><div class="ac-seg">
      <label><input type="radio" name="acst" value="aberto"><span>Aberto</span></label>
      <label><input type="radio" name="acst" value="ganho"><span>Ganho</span></label>
      <label><input type="radio" name="acst" value="perdido"><span>Perdido</span></label></div></div>
    <div class="ac-pd-l" id="acMotivoL" hidden><span>Motivo da perda</span><select id="acMotivo"><option value="">Escolha</option>${e.motivos.map((m) => `<option>${esc(m)}</option>`).join('')}</select></div>
    <div class="ac-pd-l"><span>Nota do negócio</span><textarea id="acNota" rows="3" maxlength="1500" placeholder="O que aconteceu e o que foi combinado"></textarea></div>
    <div class="ac-pd-l"><span>Próxima atividade</span><label class="ac-chk"><input type="checkbox" id="acTem" checked> Criar atividade</label>
      <div class="ac-pd-ativ" id="acAtiv">
        <select id="acTipo"><option>WhatsApp</option><option>Ligação</option><option>E-mail</option><option>Tarefa</option></select>
        <input type="date" id="acData"><input type="time" id="acHora">
        <input type="text" id="acAssunto" maxlength="120" placeholder="Assunto da atividade"></div></div>
  </div>`;
  return `<div class="card ac-pergunta"><div class="ac-perg-t">${br(e.pergunta)}</div>${corpo}
    <div class="ac-acoes"><button class="btn primario" data-ac="responder">${e.tipo === 'pipedrive' ? 'Salvar no Pipedrive de treino' : 'Responder'}</button><span class="ac-msg-erro" id="acErro"></span></div></div>`;
}
function lerResposta(p) {
  const e = p.exercicio, q = (s) => RAIZ.querySelector(s);
  if (e.tipo === 'escolha') { const m = q('input[name=acop]:checked'); if (!m) throw new Error('Escolha uma opção.'); return { indice: Number(m.value) }; }
  if (e.tipo === 'multipla') return { indices: [...RAIZ.querySelectorAll('input[name=acop]:checked')].map((x) => Number(x.value)) };
  if (e.tipo === 'guiada') { const t = q('#acTexto').value.trim(); if (t.length < 15) throw new Error('Escreva a mensagem antes de enviar.'); return { texto: t }; }
  const st = q('input[name=acst]:checked'); if (!st) throw new Error('Marque a situação do negócio.');
  if (st.value === 'perdido' && !q('#acMotivo').value) throw new Error('Escolha o motivo da perda.');
  return { status: st.value, motivo: q('#acMotivo').value || null, nota: q('#acNota').value.trim(),
    atividade: { tem: q('#acTem').checked, tipo: q('#acTipo').value, data: q('#acData').value, hora: q('#acHora').value, assunto: q('#acAssunto').value.trim() } };
}
async function responder() {
  if (ENVIANDO || !EST || !EST.atual) return;
  const p = EST.atual, msg = RAIZ.querySelector('#acErro');
  let r; try { r = lerResposta(p); } catch (e) { msg.textContent = e.message; return; }
  ENVIANDO = true; msg.textContent = ''; RAIZ.querySelector('[data-ac=responder]').disabled = true;
  try {
    const d = await API({ acao: 'responder', tentativa_id: EST.tentativa.id, passo_id: p.id, resposta: r });
    EST.feitos.push({ ...p, pontos_obtidos: d.devolutiva.pontos, comportamento: d.devolutiva.comportamento, comportamento_nome: d.devolutiva.comportamento_nome, detalhe: d.devolutiva.detalhe });
    EST.atual = d.proximo; if (d.resultado) { EST.resultado = d.resultado; EST.tentativa.status = 'concluida'; EST.tentativa.nota = d.resultado.nota; }
    DEV = { passo: p, dev: d.devolutiva }; INI = null;
    desenharCaso();
  } catch (e) { msg.textContent = e.message || 'Não foi possível salvar. Tente de novo.'; const b = RAIZ.querySelector('[data-ac=responder]'); if (b) b.disabled = false; }
  ENVIANDO = false;
}
function selo(pts, max) { const c = pts >= max ? 'ok' : pts > 0 ? 'meio' : 'baixo'; return `<span class="ac-pts ${c}">${pts} de ${max}</span>`; }
function devolutiva(d, comBotao) {
  const x = d.detalhe; let corpo = '';
  if (x.tipo === 'escolha') corpo = x.opcoes.map((o) => `<div class="ac-dev-op${o.melhor ? ' melhor' : ''}${o.escolhida ? ' sua' : ''}">
      <div class="ac-dev-tags">${o.escolhida ? '<span class="tag">Sua resposta</span>' : ''}${o.melhor ? '<span class="tag ok">Resposta recomendada</span>' : ''}${o.real ? '<span class="tag ac-real">Foi o que aconteceu na conversa real</span>' : ''}</div>
      <div class="ac-dev-t">${br(o.t)}</div><div class="ac-dev-w">${br(o.why)}</div></div>`).join('');
  if (x.tipo === 'multipla') corpo = x.opcoes.map((o) => { const ok = o.certo === o.marcada; return `<div class="ac-dev-op ${ok ? 'certo' : 'errado'}">
      <div class="ac-dev-t"><b>${ok ? '✓' : '✗'}</b> ${br(o.t)} <span class="muted small">${o.certo ? '· devia marcar' : '· não devia marcar'}${o.marcada ? ' · você marcou' : ''}</span></div><div class="ac-dev-w">${br(o.why)}</div></div>`; }).join('');
  if (x.tipo === 'guiada') corpo = `<div class="ac-dev-sua"><span class="tag">Sua mensagem</span><div>${br(x.texto)}</div></div>${criterios(x.criterios)}
      <div class="ac-dev-op melhor"><div class="ac-dev-tags"><span class="tag ok">Mensagem modelo</span>${x.modelo_real ? '<span class="tag ac-real">É a mensagem enviada na conversa real</span>' : ''}</div><div class="ac-dev-t">${br(x.modelo)}</div></div>
      ${x.real ? `<div class="ac-dev-real">${br(x.real)}</div>` : ''}<p class="muted small">${esc(x.aviso || '')}</p>`;
  if (x.tipo === 'pipedrive') { const g = x.registro; corpo = `<div class="ac-dev-sua"><span class="tag">Seu registro</span><div>Situação: <b>${esc(g.status || '–')}</b>${g.motivo ? ' · motivo: ' + esc(g.motivo) : ''}<br>
      Atividade: ${g.atividade ? esc(g.atividade.tipo) + ' em ' + esc(g.atividade.data ? g.atividade.data.split('-').reverse().join('/') : 'sem data') + (g.atividade.hora ? ' às ' + esc(g.atividade.hora) : ', sem hora') : 'nenhuma'}<br>Nota: ${g.nota ? br(g.nota) : '<i>vazia</i>'}</div></div>
      ${criterios(x.criterios)}${x.explicacao ? `<div class="ac-dev-real">${br(x.explicacao)}</div>` : ''}`; }
  return `<div class="card ac-dev"><div class="ac-dev-cab">${selo(d.pontos, d.max)}<span class="muted small">${esc(d.comportamento_nome || '')}</span></div>${corpo}
    ${comBotao ? `<div class="ac-acoes"><button class="btn primario" data-ac="seguir">${EST.atual ? 'Continuar' : 'Ver avaliação'}</button></div>` : ''}</div>`;
}
function criterios(l) { return `<ul class="ac-crit">${(l || []).map((k) => `<li class="${k.ok ? 'ok' : 'no'}"><b>${k.ok ? '✓' : '✗'}</b> ${esc(k.texto)}</li>`).join('')}</ul>`; }

/* ---------------- resultado e revisão ---------------- */
function desenharResultado() {
  const r = EST.resultado, t = EST.tentativa;
  RAIZ.innerHTML = cabecalho(EST.revisao ? '' : 'trilha') + topoCaso() + (r ? `
    <div class="ac-res">
      <div class="card ac-res-nota"><div class="ac-res-n">${nota1(r.nota)}</div><div class="muted">de 100 · ${r.pontos} de ${r.max} pontos</div>
        <div class="muted small">${t.concluida_em ? 'Concluído em ' + dt(t.concluida_em) : ''}</div>
        ${EST.revisao ? '' : `<div class="ac-acoes"><button class="btn primario" data-ac="trilha">Voltar à trilha</button><button class="btn" data-ac="caso" data-id="${esc(EST.caso.id)}">Refazer</button></div>`}</div>
      <div class="card ac-bloco"><h3>Avaliação comercial por comportamento</h3>${barras(r.comportamentos)}</div>
    </div>` : `<div class="ac-aviso">Tentativa em andamento: ${EST.feitos.length} de ${EST.caso.passos} passos respondidos.</div>`) + `
    <h3 class="ac-rev-t">Passo a passo</h3>
    ${EST.feitos.map((f) => `<details class="card ac-rev"><summary><span class="ac-passo-n">${f.idx + 1}</span><b>${esc(f.titulo)}</b>${f.sim ? '<span class="tag ac-sim">Simulação</span>' : ''}<span class="sp"></span>${selo(f.pontos_obtidos, f.pontos)}</summary>
      <div class="ac-duas"><div class="ac-material">${f.material.map(material).join('')}</div><div class="ac-exerc"><div class="ac-perg-t">${br(f.exercicio.pergunta)}</div>${devolutiva({ pontos: f.pontos_obtidos, max: f.pontos, comportamento_nome: f.comportamento_nome, detalhe: f.detalhe }, false)}</div></div></details>`).join('')}`;
  window.scrollTo({ top: 0 });
}
async function abrirRevisao(id) {
  carregando();
  if (!INI) INI = await API({ acao: 'inicio' }); EU = INI.eu;
  EST = await API({ acao: 'tentativa', id }); DEV = null; HASH('#academy/tentativa/' + id);
  desenharResultado();
}

/* ---------------- histórico ---------------- */
function tabelaTentativas(l, comPessoa) {
  if (!l.length) return '<p class="muted">Nenhuma tentativa ainda.</p>';
  return `<div class="ac-tab-wrap"><table class="ac-tab"><thead><tr>${comPessoa ? '<th>Pessoa</th>' : ''}<th>Caso</th><th>Situação</th><th>Nota</th><th>Início</th><th>Fim</th><th></th></tr></thead><tbody>
    ${l.map((t) => `<tr>${comPessoa ? `<td>${esc(t.nome || t.email.split('@')[0])}</td>` : ''}<td>${esc(t.caso)}</td>
      <td>${t.status === 'concluida' ? '<span class="tag ok">Concluída</span>' : `<span class="tag parcial">Passo ${t.passo + 1}${t.passos ? ' de ' + t.passos : ''}</span>`}</td>
      <td><b>${nota1(t.nota)}</b></td><td>${dt(t.iniciada_em)}</td><td>${dt(t.concluida_em)}</td><td><button class="btn" data-ac="revisao" data-id="${esc(t.id)}">Abrir</button></td></tr>`).join('')}</tbody></table></div>`;
}
async function telaHistorico() {
  carregando();
  if (!INI) INI = await API({ acao: 'inicio' }); EU = INI.eu;
  const h = await API({ acao: 'historico' }); HASH('#academy/historico');
  RAIZ.innerHTML = cabecalho('historico') + `<div class="card ac-bloco"><h3>Minhas tentativas</h3>${tabelaTentativas(h.tentativas, false)}</div>`;
}

/* ---------------- equipe (gestor) ---------------- */
async function telaEquipe() {
  carregando();
  if (!INI) INI = await API({ acao: 'inicio' }); EU = INI.eu;
  const e = await API({ acao: 'equipe' }); HASH('#academy/equipe');
  const concl = e.pessoas.reduce((a, p) => a + p.casos_concluidos, 0);
  const comMedia = e.pessoas.filter((p) => p.media != null);
  RAIZ.innerHTML = cabecalho('equipe') + `
    <div class="card ac-libera"><div><b>${e.aberto_equipe ? 'Liberado para a equipe' : 'Fechado: só gestores'}</b>
      <div class="muted small">${e.aberto_equipe ? 'Todos os logins @rvb.com.br veem a aba Academy.' : 'A aba Academy só aparece para: ' + esc(e.gestores.join(', ')) + '.'}</div></div>
      <button class="btn ${e.aberto_equipe ? '' : 'primario'}" data-ac="liberar" data-v="${e.aberto_equipe ? '0' : '1'}">${e.aberto_equipe ? 'Fechar para a equipe' : 'Liberar para a equipe'}</button></div>
    <div class="ac-kpis">
      <div class="card kpi"><div class="n">${e.pessoas.length}</div><div class="l">Pessoas que já entraram</div></div>
      <div class="card kpi"><div class="n">${concl}</div><div class="l">Casos concluídos (somando a equipe)</div></div>
      <div class="card kpi"><div class="n">${nota1(comMedia.length ? comMedia.reduce((a, p) => a + p.media, 0) / comMedia.length : null)}</div><div class="l">Nota média da equipe</div></div>
    </div>
    <div class="card ac-bloco"><h3>Por pessoa</h3>${e.pessoas.length ? `<div class="ac-tab-wrap"><table class="ac-tab"><thead><tr><th>Pessoa</th><th>Concluídos</th><th>Média</th>${e.casos.map((c) => `<th title="${esc(c.titulo)}">Caso ${c.ordem}</th>`).join('')}<th>Ponto para treinar</th><th>Última atividade</th></tr></thead><tbody>
      ${e.pessoas.map((p) => { const fr = p.comportamentos.slice().sort((a, b) => a.nota - b.nota)[0]; return `<tr><td><b>${esc(p.nome)}</b><div class="muted small">${esc(p.email)}</div></td><td>${p.casos_concluidos} de ${e.casos.length}${p.em_andamento ? ` <span class="tag parcial">${p.em_andamento} em andamento</span>` : ''}</td><td><b>${nota1(p.media)}</b></td>
        ${e.casos.map((c) => `<td>${p.por_caso[c.id] == null ? '<span class="muted">–</span>' : nota1(p.por_caso[c.id])}</td>`).join('')}<td class="small">${fr ? esc(fr.nome) + ' (' + nota1(fr.nota) + ')' : '–'}</td><td>${dt(p.ultima)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Ninguém fez um caso ainda.</p>'}</div>
    ${e.comportamentos.length ? `<div class="card ac-bloco"><h3>Comportamentos da equipe</h3>${barras(e.comportamentos)}</div>` : ''}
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
