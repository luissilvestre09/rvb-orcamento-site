// =====================================================================
//  RVB Academy · tela (Luis, 09/12/2026). Carregada pelo painel só quando a aba "Academy" é aberta.
//  Fala apenas com a função "academy" (tabelas ac_*). Não lê nem grava conversas, leads ou Pipedrive reais.
//  O gabarito fica no servidor: a tela só recebe a correção depois que a pessoa responde.
//  Versão 3 (metodologia de 10/12/2026): dois modos.
//   · Aprender: explicação depois de cada resposta (o que a cliente demonstrou, oportunidade ou risco, técnica e por quê,
//     como aplicar, com "Para entender melhor") e "Praticar de novo" nos passos fracos. Dá conteúdo concluído, nunca aprovação.
//   · Simulação: os momentos de conversa viram mensagem escrita, em balões; nenhuma dica até o fim. Só ela dá aprovação prática.
// =====================================================================
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const br = (s) => esc(s).replace(/\n/g, '<br>');
const nota1 = (n) => (n == null ? '–' : String(Math.round(n * 10) / 10).replace('.', ','));
const dt = (s) => (s ? new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const ETAPAS = [['formulario', 'Formulário'], ['agente', 'Agente'], ['passagem', 'Passagem'], ['negociacao', 'WhatsApp'], ['pipedrive', 'Pipedrive'], ['avaliacao', 'Avaliação']];
const etapaDe = (e) => (e === 'entrada' ? 'negociacao' : e);
const QUEM = { c: 'Cliente', v: 'Consultora', a: 'Luis Felipe (agente)' };
const MIDIA = { audio: 'Áudio transcrito', foto: 'Imagem', doc: 'Documento', video: 'Vídeo' };
const MODO = { aprender: 'Aprender', simulacao: 'Simulação' };
const SITUACAO = { nao_iniciado: ['Não iniciado', 'cont'], andamento: ['Em andamento', 'parcial'], aprovado: ['Aprovado', 'ok'], erro_critico: ['Não aprovado: erro crítico', 'resg'],
  revisao: ['Aguardando revisão do gestor', 'parcial'], nao_aprovado: ['Não aprovado: critério abaixo do mínimo', 'resg'], anterior: ['Feito na versão anterior: refazer', 'cont'],
  conteudo_concluido: ['Conteúdo concluído', 'ok'], aprender_com_erro: ['Concluído com erro crítico: reveja', 'resg'] };
const tagSit = (s, nota) => { const x = SITUACAO[s] || [s, 'cont']; return `<span class="tag ${x[1]}">${x[0]}${nota != null && s === 'aprovado' ? ' · ' + nota1(nota) : ''}</span>`; };
const DIM = { sim: ['✓', 'ok'], parcial: ['½', 'meio'], nao: ['✗', 'no'], nao_se_aplica: ['–', 'na'] };
const MAX_BALOES = 6;

/* ---------------- dicas (Luis, 10/12/2026) ----------------
 * Técnica: ícone "i" ao lado do nome abre um balão com o que é, por que funciona e um exemplo de OUTRO caso.
 *   O servidor só manda os verbetes (EST.conceitos) no Aprender e na Simulação já concluída.
 * Navegação: na primeira vez, balões curtos apontam para os recursos da tela, um de cada vez.
 *   "Entendi" fecha um; "Não mostrar mais" fecha todos; "Dicas da tela" reabre. Nunca durante a Simulação. */
const conceito = (nome) => (EST && EST.conceitos ? EST.conceitos.find((c) => c.nome === nome) : null);
const iconeC = (nome) => (conceito(nome) ? `<button type="button" class="ac-i" data-ac="conceito" data-c="${esc(nome)}" aria-label="O que é ${esc(nome)}" aria-haspopup="dialog">i</button>` : '');
const comDicas = () => !!(EST && EST.conceitos);
const simEmCurso = () => EST && EST.modo === 'simulacao' && !EST.resultado;
function barraConceitos() {
  const l = (EST.caso.tecnicas || []).filter(conceito);
  if (!l.length || simEmCurso()) return '';
  return `<div class="ac-conc"><span class="ac-conc-t">Técnicas deste caso</span>${l.map((n) => `<button type="button" class="ac-conc-b" data-ac="conceito" data-c="${esc(n)}" aria-haspopup="dialog">${esc(n)}<i aria-hidden="true">i</i></button>`).join('')}
    <span class="ac-conc-n">Explicam a técnica, não a resposta deste passo.</span></div>`;
}
let POP = null;
function fecharPop() { if (POP) { POP.remove(); POP = null; } RAIZ && RAIZ.querySelectorAll('[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
function abrirPop(botao) {
  const ja = POP && POP.dataset.c === botao.dataset.c && botao.getAttribute('aria-expanded') === 'true';
  fecharPop(); if (ja) return;
  const c = conceito(botao.dataset.c); if (!c) return;
  POP = document.createElement('div');
  POP.className = 'ac-pop'; POP.dataset.c = c.nome; POP.setAttribute('role', 'dialog'); POP.setAttribute('aria-label', c.nome);
  POP.innerHTML = `<div class="ac-pop-t"><b>${esc(c.nome)}</b><button type="button" class="ac-pop-x" aria-label="Fechar">×</button></div>
    <div class="ac-pop-l"><span>O que é</span><div>${br(c.o_que)}</div></div>
    <div class="ac-pop-l"><span>Por que funciona</span><div>${br(c.por_que)}</div></div>
    ${c.exemplo ? `<div class="ac-pop-l"><span>Exemplo na RVB</span><div>${br(c.exemplo.texto)}${c.exemplo.caso ? `<div class="ac-pop-de">Do caso “${esc(c.exemplo.caso)}”</div>` : ''}</div></div>` : ''}`;
  document.body.appendChild(POP);
  botao.setAttribute('aria-expanded', 'true');
  POP.querySelector('.ac-pop-x').addEventListener('click', fecharPop);
  if (window.innerWidth < 640) { POP.classList.add('folha'); return; }
  const r = botao.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 32);
  POP.style.width = w + 'px';
  POP.style.left = Math.max(16, Math.min(r.left + window.scrollX - 12, window.scrollX + window.innerWidth - w - 16)) + 'px';
  POP.style.top = (r.bottom + window.scrollY + 8) + 'px';
}
document.addEventListener('click', (ev) => { if (POP && !POP.contains(ev.target) && !ev.target.closest('[data-ac=conceito]')) fecharPop(); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharPop(); });

const DICAS_NAV = [
  { id: 'tecnicas', alvo: '.ac-conc', texto: 'Toque em uma técnica para ver o que ela é, por que funciona e um exemplo de outro caso. A resposta deste passo não aparece.' },
  { id: 'baloes', alvo: '.ac-baloes-pe', texto: 'Cada balão é uma mensagem do WhatsApp. Em “+ Outro balão” você divide a resposta em mais mensagens, se a conversa pedir.' },
  { id: 'enviar', alvo: '.ac-pergunta .ac-acoes', texto: 'Quando terminar, envie. A correção e a explicação do passo aparecem em seguida.' },
  { id: 'explicacao', alvo: '.ac-did', antes: true, texto: 'Depois de cada resposta vem esta explicação: o que a cliente mostrou, a técnica e como aplicar. “Para entender melhor” abre o detalhe.' },
  { id: 'praticar', alvo: '.ac-praticar', antes: true, texto: 'Os passos que ficaram fracos podem ser refeitos aqui. Não muda a nota: é para treinar.' },
];
const CHAVE_DICAS = 'ac-dicas-nav-v1';
let DICAS_MEM = { vistos: [], off: false };
function lerDicas() { try { const v = JSON.parse(localStorage.getItem(CHAVE_DICAS) || 'null'); if (v && Array.isArray(v.vistos)) DICAS_MEM = v; } catch (e) { /* sem armazenamento: fica na memória */ } return DICAS_MEM; }
function gravarDicas(v) { DICAS_MEM = v; try { localStorage.setItem(CHAVE_DICAS, JSON.stringify(v)); } catch (e) { /* idem */ } }
/** Mostra a próxima dica de navegação ainda não vista cujo alvo está na tela. Uma por vez, sem cobrir nada. */
function dicasNav() {
  RAIZ.querySelectorAll('.ac-dica').forEach((x) => x.remove());
  if (!comDicas() || simEmCurso() || EST.pode_revisar) return;
  const v = lerDicas(); if (v.off) return;
  for (const d of DICAS_NAV) {
    if (v.vistos.includes(d.id)) continue;
    const alvo = RAIZ.querySelector(d.alvo);
    if (!alvo || !alvo.offsetParent) continue;
    alvo.insertAdjacentHTML(d.antes ? 'beforebegin' : 'afterend', `<div class="ac-dica ${d.antes ? 'baixo' : 'cima'}" role="note" data-dica="${d.id}">
      <div>${esc(d.texto)}</div><div class="ac-dica-b"><button type="button" class="btn" data-ac="dica-ok" data-id="${d.id}">Entendi</button><button type="button" class="ac-link" data-ac="dica-off">Não mostrar mais</button></div></div>`);
    return;
  }
}
function botaoDicas() { return comDicas() && !simEmCurso() ? '<button type="button" class="ac-dicas-b" data-ac="dicas" title="Mostrar de novo as dicas da tela">? Dicas da tela</button>' : ''; }

let RAIZ, API, HASH, INI = null, EST = null, DEV = null, PRAT = null, ENVIANDO = false, ONDE = '#academy', EU = null;
/** Endereço da tela aberta agora (o painel regrava ao voltar para a aba, para o recarregar cair no mesmo lugar). */
export const onde = () => ONDE;

export function iniciar({ raiz, api, hash }) {
  RAIZ = raiz; API = api; HASH = (h) => { ONDE = h; (hash || (() => {}))(h); };
  RAIZ.classList.add('ac');
  RAIZ.addEventListener('click', aoClicar);
  RAIZ.addEventListener('change', aoMudar);
  RAIZ.addEventListener('input', aoDigitar);
}
/** #academy, #academy/historico, #academy/equipe, #academy/caso/<id>/<modo>, #academy/tentativa/<id>. */
export async function abrir(h) {
  const p = String(h || '').replace(/^#/, '').split('/');
  try {
    if (p[1] === 'caso' && p[2]) return await abrirCaso(p[2], p[3] === 'simulacao' ? 'simulacao' : 'aprender');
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
function textoCriterios(c) {
  if (!c) return '';
  return `Aprovação prática (só na Simulação): nota geral a partir de ${c.nota}, comunicação a partir de ${c.comunicacao}%, condução do próximo passo a partir de ${c.conducao}%, Pipedrive a partir de ${c.pipedrive}%, nenhuma mensagem abaixo de ${c.piso_mensagem}%, nenhum erro crítico e nenhuma resposta em revisão. Critérios provisórios, em calibração.`;
}

/* ---------------- trilha ---------------- */
async function telaTrilha() {
  if (!INI) carregando();
  INI = await API({ acao: 'inicio' }); EU = INI.eu; EST = null; DEV = null; PRAT = null; HASH('#academy');
  const cs = INI.casos;
  const apr = cs.filter((c) => c.minha.simulacao.situacao === 'aprovado').length, cont = cs.filter((c) => c.minha.aprender.concluido).length;
  const crit = INI.pendencias.filter((p) => p.tipo === 'erro_critico'), rev = INI.pendencias.filter((p) => p.tipo === 'revisao');
  RAIZ.innerHTML = cabecalho('trilha') + `
    ${EU.gestor && !INI.aberto_equipe ? '<div class="ac-aviso">Em validação: só os gestores veem esta área. A liberação para a equipe fica na aba Equipe.</div>' : ''}
    <div class="card ac-modos">
      <div><b>1. Aprender</b><div class="muted small">Você escolhe e escreve; depois de cada passo vem a explicação: o que a cliente mostrou, a técnica que se aplica e como usar. Pode praticar de novo os passos fracos.</div></div>
      <div><b>2. Simulação</b><div class="muted small">Você conduz a conversa escrevendo as mensagens, sem dicas. A avaliação vem no fim. É a Simulação que aprova o caso.</div></div>
    </div>
    <div class="ac-kpis">
      <div class="card kpi"><div class="n">${apr}<span class="ac-de"> de ${cs.length}</span></div><div class="l">Casos aprovados na Simulação</div></div>
      <div class="card kpi"><div class="n">${cont}<span class="ac-de"> de ${cs.length}</span></div><div class="l">Conteúdos concluídos no Aprender</div></div>
      <div class="card kpi${crit.length ? ' ac-kpi-ruim' : ''}"><div class="n">${crit.length}</div><div class="l">Erros críticos pendentes</div></div>
      <div class="card kpi"><div class="n">${rev.length}</div><div class="l">Respostas em revisão do gestor</div></div>
    </div>
    ${blocoPendencias(INI.pendencias, false)}
    <div class="ac-grade">${cs.map(cartaoCaso).join('')}</div>
    ${INI.evolucao.length ? `<div class="card ac-bloco"><h3>Evolução por competência</h3><p class="muted small">Primeira Simulação de cada caso → última.</p>${evolucao(INI.evolucao)}</div>` : ''}
    <p class="muted small">${esc(textoCriterios(INI.criterios))} Erro crítico: promessa inviável, informação técnica não comprovada ou condição comercial não autorizada.</p>`;
}
function trilhaEtapas(etapas, atual, feitas) {
  return `<div class="ac-etapas">${ETAPAS.map(([k, n], i) => {
    const tem = etapas.includes(k);
    const cls = !tem ? 'na' : k === atual ? 'on' : feitas && feitas.has(k) ? 'ok' : '';
    return `<span class="ac-etapa ${cls}" title="${tem ? '' : 'Este atendimento não passou por esta etapa'}"><i>${i + 1}</i>${n}</span>`;
  }).join('')}</div>`;
}
function cartaoCaso(c) {
  const m = c.minha, a = m.aprender, s = m.simulacao;
  const linhaA = a.em_andamento ? '<span class="tag parcial">Em andamento</span>' : a.concluido ? tagSit(a.ultima.situacao) : '<span class="tag cont">Não iniciado</span>';
  const linhaS = s.em_andamento ? '<span class="tag parcial">Em andamento</span>' : s.ultima ? tagSit(s.situacao, s.ultima.nota) : '<span class="tag cont">Não iniciada</span>';
  const notas = s.tentativas > 1 ? `Primeira Simulação: <b>${nota1(s.primeira.nota)}</b> · última: <b>${nota1(s.ultima.nota)}</b> · ${s.tentativas} simulações` : s.tentativas === 1 ? `Nota da Simulação: <b>${nota1(s.ultima.nota)}</b>` : '';
  return `<div class="card ac-caso${s.situacao === 'erro_critico' ? ' ac-caso-ruim' : ''}">
    <div class="ac-caso-top"><span class="ac-num">${c.ordem}</span>${m.situacao === 'anterior' ? tagSit('anterior') : ''}</div>
    <h3>${esc(c.titulo)}</h3>
    <div class="ac-hab">${esc(c.habilidade)}</div>
    <div class="muted small">${esc(c.cliente.nome)} · ${esc(c.cliente.empresa)} · ${esc(c.cliente.cidade)} · ${esc(c.canal)}</div>
    ${trilhaEtapas(c.etapas)}
    ${c.tecnicas && c.tecnicas.length ? `<div class="ac-tecs">${c.tecnicas.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="ac-modo-l"><span>Aprender</span>${linhaA}<span class="muted small">${c.passos} passos</span></div>
    <div class="ac-modo-l"><span>Simulação</span>${linhaS}<span class="muted small">${c.escritas_simulacao} mensagens para escrever</span></div>
    ${notas ? `<div class="small">${notas}</div>` : ''}
    <div class="ac-caso-pe">
      <button class="btn ${a.concluido ? '' : 'primario'}" data-ac="caso" data-id="${esc(c.id)}" data-modo="aprender">${a.em_andamento ? 'Continuar o Aprender' : a.concluido ? 'Aprender de novo' : 'Aprender'}</button>
      <button class="btn ${a.concluido ? 'primario' : ''}" data-ac="caso" data-id="${esc(c.id)}" data-modo="simulacao">${s.em_andamento ? 'Continuar a Simulação' : s.ultima ? 'Nova Simulação' : 'Simular'}</button>
      ${a.ultima ? `<button class="btn" data-ac="revisao" data-id="${esc(a.ultima.id)}">Rever o Aprender</button>` : ''}
      ${s.ultima ? `<button class="btn" data-ac="revisao" data-id="${esc(s.ultima.id)}">Ver a avaliação</button>` : ''}</div>
  </div>`;
}
function barras(lista) {
  return `<div class="ac-barras">${(lista || []).map((x) => `<div class="ac-barra"><div class="ac-barra-n">${esc(x.nome)}</div>
    <div class="ac-barra-t"><div class="ac-barra-v ${x.nota >= 80 ? 'ok' : x.nota >= 50 ? 'meio' : 'baixo'}" style="width:${Math.max(2, x.nota)}%"></div></div><div class="ac-barra-p">${nota1(x.nota)}</div></div>`).join('')}</div>`;
}
function evolucao(lista) {
  const cor = (n) => (n >= 80 ? 'ok' : n >= 50 ? 'meio' : 'baixo');
  return `<div class="ac-barras">${lista.map((x) => { const d = x.primeira != null && x.ultima != null ? x.ultima - x.primeira : 0; return `<div class="ac-barra ac-evo"><div class="ac-barra-n">${esc(x.nome)}</div>
    <div class="ac-evo-t"><div class="ac-barra-t" title="Primeira Simulação"><div class="ac-barra-v antes" style="width:${Math.max(2, x.primeira || 0)}%"></div></div>
      <div class="ac-barra-t" title="Última Simulação"><div class="ac-barra-v ${cor(x.ultima || 0)}" style="width:${Math.max(2, x.ultima || 0)}%"></div></div></div>
    <div class="ac-barra-p">${nota1(x.primeira)} → ${nota1(x.ultima)}${d ? `<span class="ac-delta ${d > 0 ? 'ok' : 'baixo'}">${d > 0 ? '+' : ''}${nota1(d)}</span>` : ''}</div></div>`; }).join('')}</div>`;
}
function blocoPendencias(l, comPessoa) {
  if (!l.length) return '';
  return `<div class="card ac-bloco ac-pend"><h3>${comPessoa ? 'Erros críticos e revisões pendentes' : 'Pendente: reveja antes de seguir'}</h3>
    ${l.map((p) => `<div class="ac-pend-i ${p.tipo}"><div class="ac-pend-c"><b>${p.tipo === 'erro_critico' ? 'Erro crítico' : 'Em revisão do gestor'}</b>${comPessoa ? ' · ' + esc(p.nome || p.email.split('@')[0]) : ''} · ${esc(p.caso)} · ${esc(MODO[p.modo] || '')} · ${esc(p.passo)}
        ${p.criticos.map((k) => `<div class="small"><span class="tag resg">${esc(k.nome)}</span> “${esc(k.trecho)}”<div class="muted">${esc(k.justificativa)}</div></div>`).join('')}
        ${p.tipo === 'revisao' ? `<div class="small muted">${esc(p.motivo_revisao || '')}</div>` : ''}</div>
      <div class="ac-pend-b">${comPessoa ? `<button class="btn" data-ac="revisao" data-id="${esc(p.tentativa_id)}">${p.tipo === 'revisao' ? 'Revisar' : 'Abrir'}</button>` : `<button class="btn" data-ac="revisao" data-id="${esc(p.tentativa_id)}">Ver</button>${p.tipo === 'erro_critico' ? `<button class="btn primario" data-ac="caso" data-id="${esc(p.caso_id)}" data-modo="${esc(p.modo)}">Refazer</button>` : ''}`}</div></div>`).join('')}</div>`;
}

/* ---------------- caso ---------------- */
async function abrirCaso(id, modo) {
  carregando();
  await eu();
  EST = await API({ acao: 'abrir', caso_id: id, modo }); DEV = null; PRAT = null; INI = null;
  HASH('#academy/caso/' + id + '/' + EST.modo);
  desenharCaso();
}
function topoCaso() {
  const c = EST.caso, t = EST.tentativa, sim = EST.modo === 'simulacao';
  const feitas = new Set(EST.feitos.map((f) => etapaDe(f.etapa)));
  const atual = EST.atual ? etapaDe(EST.atual.etapa) : 'avaliacao';
  if (EST.atual) feitas.delete(atual);
  const outro = EST.revisao && EU && EU.gestor && t.email !== EU.email;
  return `<div class="ac-caso-cab">
    <button class="btn" data-ac="${outro ? 'equipe' : 'trilha'}">← ${outro ? 'Equipe' : 'Trilha'}</button>
    <div class="ac-caso-tit"><b>${esc(c.titulo)}</b><div class="muted small">${esc(c.cliente.nome)} · ${esc(c.cliente.empresa)} · ${esc(c.cliente.cidade)} · ${esc(c.canal)}${EST.revisao && t.nome ? ' · feito por ' + esc(t.nome) : EST.revisao ? ' · ' + esc(t.email) : ''}</div></div>
    ${botaoDicas()}<span class="ac-modo ${sim ? 'sim' : 'apr'}">${sim ? 'Modo Simulação' : 'Modo Aprender'}</span>
  </div>${trilhaEtapas(c.etapas, atual, feitas)}`;
}
function desenharCaso() {
  if (PRAT) return desenharPratica();
  if (!EST.atual && !DEV) return desenharResultado();
  const p = DEV ? DEV.passo : EST.atual, sim = EST.modo === 'simulacao';
  RAIZ.innerHTML = cabecalho('trilha') + topoCaso() + `
    <div class="ac-passo-cab"><span class="ac-passo-n">Passo ${p.idx + 1} de ${p.total}</span><b>${esc(p.titulo)}</b>${p.sim ? '<span class="tag ac-sim">Trecho criado para o treino</span>' : ''}</div>
    ${sim && !DEV && p.idx === 0 ? '<div class="ac-aviso ac-aviso-sim">Simulação: você conduz a conversa. Não aparece nota nem dica até o fim; a avaliação completa vem no último passo.</div>' : ''}
    <div class="ac-duas">
      <div class="ac-material">${p.material.map(material).join('')}<p class="muted small ac-rodape">Falas reais, com nomes de pessoas, empresas e cidades trocados. O que foi criado para o treino aparece marcado.</p></div>
      <div class="ac-exerc">${DEV ? devolutiva(DEV.dev, 'seguir') : barraConceitos() + exercicio(p, sim)}</div>
    </div>`;
  window.scrollTo({ top: 0 });
  dicasNav();
}
function material(m) {
  if (m.t === 'contexto') return `<div class="ac-contexto">${br(m.texto)}</div>`;
  if (m.t === 'nota') return `<div class="ac-nota"><div class="ac-nota-t">${esc(m.titulo)}</div>${m.linhas.map(([r, v]) => `<div class="ac-nota-l"><span>${esc(r)}</span><div>${br(v)}</div></div>`).join('')}</div>`;
  if (m.t === 'conversa') return `<div class="ac-zap"><div class="ac-zap-t">${esc(m.titulo)}</div>${m.msgs.map((f) => `<div class="ac-msg ${f.de}${f.sim ? ' sim' : ''}">
      <div class="ac-msg-q">${QUEM[f.de]}${f.tipo ? ' · ' + MIDIA[f.tipo] : ''}${f.sim ? ' · <b>Simulação</b>' : ''}</div><div>${br(f.x)}</div><div class="ac-msg-h">${esc(f.h)}</div></div>`).join('')}</div>`;
  return '';
}
function editorBaloes() {
  return `<div class="ac-baloes" id="acBaloes">${balaoCampo(0)}</div>
    <div class="ac-baloes-pe"><button type="button" class="btn" data-ac="mais-balao">+ Outro balão</button><span class="muted small">Escreva como no WhatsApp. Um balão ou vários, o que a conversa pedir.</span></div>`;
}
function balaoCampo(i) {
  return `<div class="ac-balao-l"><textarea class="ac-texto ac-balao" rows="3" maxlength="1200" placeholder="${i ? 'Próximo balão' : 'Sua mensagem'}" aria-label="Balão ${i + 1}"></textarea>${i ? '<button type="button" class="ac-balao-x" data-ac="tirar-balao" aria-label="Tirar este balão">×</button>' : ''}</div>`;
}
function exercicio(p, sim) {
  const e = p.exercicio;
  let corpo = '';
  if (e.tipo === 'escolha') corpo = e.opcoes.map((o, i) => `<label class="ac-op"><input type="radio" name="acop" value="${i}"><span>${br(o.t)}</span></label>`).join('');
  if (e.tipo === 'multipla') corpo = e.opcoes.map((o, i) => `<label class="ac-op"><input type="checkbox" name="acop" value="${i}"><span>${br(o.t)}</span></label>`).join('');
  if (e.tipo === 'guiada') corpo = editorBaloes() + `<p class="muted small">A mensagem é lida por IA, pelo sentido: decisão comercial, precisão, condução do próximo passo (quando há uma decisão pendente) e tamanho e tom. Não precisa perguntar em toda mensagem nem usar nome de técnica. Promessa que não dá para cumprir, informação técnica sem confirmação e condição não autorizada impedem a aprovação.</p>`;
  if (e.tipo === 'pipedrive') {
    const ag = e.agora ? `${e.agora.slice(11, 16)} de ${e.agora.slice(8, 10)}/${e.agora.slice(5, 7)}/${e.agora.slice(0, 4)}` : '';
    const opc = (l, sel) => l.map((x) => `<option${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('');
    corpo = `<div class="ac-pd">
    <div class="ac-pd-t">Pipedrive de treino <span>mesmos motivos, etapas e tipos do Pipedrive da RVB · nada aqui vai para o Pipedrive real</span></div>
    ${e.negocio ? `<div class="ac-pd-neg"><b>${esc(e.negocio)}</b>${e.etapa_atual ? ` · funil Vendas · etapa atual: ${esc(e.etapa_atual)}` : ''}</div>` : ''}
    <div class="ac-pd-l"><span>1. Situação do negócio</span><div class="ac-seg">
      <label><input type="radio" name="acst" value="aberto"><span>Aberto</span></label>
      <label><input type="radio" name="acst" value="ganho"><span>Ganho</span></label>
      <label><input type="radio" name="acst" value="perdido"><span>Perdido</span></label></div></div>
    <div class="ac-pd-l" id="acEtapaL" hidden><span>Etapa</span><select id="acEtapa" aria-label="Etapa do funil">${opc(e.etapas || [], e.etapa_atual)}</select></div>
    <div class="ac-pd-l" id="acMotivoL" hidden><span>2. Motivo da perda</span><div><select id="acMotivo" aria-label="Motivo da perda"><option value="">Escolha</option>${(e.motivos || []).map((m) => `<option value="${esc(m.codigo)}">${esc(m.rotulo)}</option>`).join('')}</select>
      ${EST.modo === 'simulacao' ? '' : '<div class="ac-pd-dica" id="acMotivoDica" hidden></div>'}</div></div>
    <div class="ac-pd-l" id="acConcL" hidden><span>Concorrente</span><select id="acConc" aria-label="Concorrente"><option value="">Escolha</option>${opc(e.concorrentes || [])}</select></div>
    <div class="ac-pd-l"><span>Nota do negócio</span><textarea id="acNota" rows="3" maxlength="1500" placeholder="O que aconteceu e o que foi combinado"></textarea></div>
    <div class="ac-pd-l"><span>Próxima atividade</span><label class="ac-chk"><input type="checkbox" id="acTem" checked> Criar atividade</label>
      <div class="ac-pd-ativ" id="acAtiv">
        <select id="acTipo" aria-label="Tipo da atividade">${opc(e.tipos || ['Follow-up'])}</select>
        <label class="ac-campo">Data<input type="text" id="acData" inputmode="numeric" maxlength="10" placeholder="dd/mm/aaaa" autocomplete="off"></label>
        <label class="ac-campo">Hora (se combinada)<input type="text" id="acHora" inputmode="numeric" maxlength="5" placeholder="hh:mm" autocomplete="off"></label>
        <input type="text" id="acAssunto" maxlength="120" placeholder="Assunto da atividade">
        ${ag ? `<div class="muted small ac-agora">Neste caso, agora são ${ag}. A atividade precisa ficar depois disso.</div>` : ''}</div></div>
    <p class="muted small ac-pd-dica-g">Primeiro decida: ainda existe oportunidade? Se sim, o negócio fica aberto, na etapa certa, com a próxima atividade. Se não, ele é perdido com o código do motivo verdadeiro e a nota que esse código pede.</p>
  </div>`;
  }
  const rot = e.tipo === 'pipedrive' ? 'Salvar no Pipedrive de treino' : sim ? 'Enviar e seguir' : e.tipo === 'guiada' ? 'Enviar para correção' : 'Responder';
  return `<div class="card ac-pergunta"><div class="ac-perg-t">${br(e.pergunta)}</div>${corpo}
    <div class="ac-acoes"><button class="btn primario" data-ac="${PRAT ? 'praticar-enviar' : 'responder'}">${PRAT ? 'Enviar para correção' : rot}</button>${PRAT ? '<button class="btn" data-ac="voltar-res">Cancelar</button>' : ''}<span class="ac-msg-erro" id="acErro" role="alert"></span></div></div>`;
}
/** dd/mm/aaaa → aaaa-mm-dd. Devolve '' se o texto não estiver completo. */
function dataIso(s) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s).trim()); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; }
function lerResposta(p) {
  const e = p.exercicio, q = (s) => RAIZ.querySelector(s);
  if (e.tipo === 'escolha') { const m = q('input[name=acop]:checked'); if (!m) throw new Error('Escolha uma opção.'); return { indice: Number(m.value) }; }
  if (e.tipo === 'multipla') return { indices: [...RAIZ.querySelectorAll('input[name=acop]:checked')].map((x) => Number(x.value)) };
  if (e.tipo === 'guiada') {
    const baloes = [...RAIZ.querySelectorAll('.ac-balao')].map((x) => x.value.trim()).filter(Boolean);
    if (baloes.join(' ').length < 15) throw new Error('Escreva a mensagem antes de enviar.');
    return { baloes };
  }
  const st = q('input[name=acst]:checked'); if (!st) throw new Error('Marque a situação do negócio.');
  if (st.value === 'perdido' && !q('#acMotivo').value) throw new Error('Escolha o motivo da perda.');
  if (st.value === 'perdido' && q('#acMotivo').value === '21' && !q('#acConc').value) throw new Error('Preencha o campo Concorrente (use "Não foi informado" se o cliente não disse).');
  const tem = q('#acTem').checked, dataTxt = q('#acData').value.trim(), hora = q('#acHora').value.trim();
  if (tem && !dataIso(dataTxt)) throw new Error('Informe a data da atividade completa, no formato dia/mês/ano. Exemplo: 09/12/2026.');
  if (tem && hora && !/^\d{2}:\d{2}$/.test(hora)) throw new Error('Informe a hora com quatro números, no formato 24 horas. Exemplo: 09:30 ou 14:00.');
  return { status: st.value, etapa: st.value === 'aberto' ? q('#acEtapa').value : null, motivo: st.value === 'perdido' ? q('#acMotivo').value || null : null,
    concorrente: st.value === 'perdido' && q('#acMotivo').value === '21' ? q('#acConc').value || null : null, nota: q('#acNota').value.trim(),
    atividade: { tem, tipo: q('#acTipo').value, data: dataIso(dataTxt), hora, assunto: q('#acAssunto').value.trim() } };
}
async function enviar(acao) {
  if (ENVIANDO || !EST) return;
  const p = acao === 'praticar' ? PRAT.passo : EST.atual; if (!p) return;
  const msg = RAIZ.querySelector('#acErro'), botao = RAIZ.querySelector('[data-ac=responder], [data-ac=praticar-enviar]');
  let r; try { r = lerResposta(p); } catch (e) { msg.textContent = e.message; return; }
  ENVIANDO = true; msg.textContent = ''; botao.disabled = true; const rotulo = botao.textContent;
  if (p.exercicio.tipo === 'guiada') botao.textContent = EST.modo === 'simulacao' && acao !== 'praticar' ? 'Registrando…' : 'Corrigindo…';
  try {
    const d = await API({ acao, tentativa_id: EST.tentativa.id, passo_id: p.id, resposta: r });
    INI = null;
    if (acao === 'praticar') { PRAT.dev = d.devolutiva; return desenharPratica(); }
    if (EST.modo === 'simulacao') {
      EST.feitos.push({ ...p, respondido: true });
      EST.atual = d.proximo;
      if (d.resultado) return await abrirRevisao(EST.tentativa.id, true);
      DEV = null; desenharCaso();
      const ok = RAIZ.querySelector('.ac-passo-cab'); if (ok) ok.insertAdjacentHTML('afterend', '<div class="ac-registrada" role="status">Resposta registrada. A avaliação vem no fim.</div>');
    } else {
      EST.feitos.push({ ...p, pontos_obtidos: d.devolutiva.pontos, detalhe: d.devolutiva.detalhe, didatica: d.devolutiva.didatica, referencia: d.devolutiva.referencia, acertou: d.devolutiva.acertou });
      EST.atual = d.proximo; if (d.resultado) { EST.resultado = d.resultado; EST.tentativa.status = 'concluida'; EST.tentativa.nota = d.resultado.nota; EST.pode_praticar = true; }
      DEV = { passo: p, dev: d.devolutiva };
      desenharCaso();
    }
  } catch (e) { msg.textContent = e.message || 'Não foi possível salvar. Tente de novo.'; const b = RAIZ.querySelector('[data-ac=responder], [data-ac=praticar-enviar]'); if (b) { b.disabled = false; b.textContent = rotulo; } }
  finally { ENVIANDO = false; }
}

/* ---------------- devolutiva (Aprender, Praticar e revisão) ---------------- */
function selo(pts, max, critico) { const c = critico ? 'baixo' : pts >= max ? 'ok' : pts >= max * 0.5 ? 'meio' : 'baixo'; return `<span class="ac-pts ${c}">${pts} de ${max}</span>`; }
function avisosCorrecao(x) {
  const crit = (x.criticos || []).map((k) => `<div class="ac-critico"><b>Erro crítico: ${esc(k.nome)}</b><div>Trecho: “${br(k.trecho)}”</div><div class="ac-dev-w">${br(k.justificativa)}</div>
      <div class="small">Este passo vale zero e a tentativa não pode ser aprovada, seja qual for a nota.</div></div>`).join('');
  const rev = x.revisao ? `<div class="ac-emrev"><b>Em revisão do gestor</b><div>${br(x.revisao)}</div><div class="small">A tentativa só é aprovada depois que o gestor revisar esta resposta.</div></div>` : '';
  const ges = x.revisao_gestor ? `<div class="ac-dev-real"><b>Revisão do gestor:</b> ${x.revisao_gestor.decisao === 'erro_critico' ? 'erro crítico confirmado' : 'sem erro crítico'}${x.revisao_gestor.comentario ? '. ' + br(x.revisao_gestor.comentario) : ''}</div>` : '';
  return crit + rev + ges;
}
const bolhas = (l, cls = '') => `<div class="ac-bolhas ${cls}">${(l || []).map((b) => `<div class="ac-bolha">${br(b)}</div>`).join('')}</div>`;
const paraBaloes = (t) => String(t || '').split(/\n\n+/).filter(Boolean);
/** "Onde melhorar": o que deixou de perceber, por que prejudicaria, como agir melhor. */
function ondeMelhorar(x, did, acertou) {
  if (acertou || !x) return '';
  let percebeu = '', prejudica = '', como = '';
  if (x.tipo === 'guiada') { percebeu = x.percebeu; prejudica = x.prejudica; como = x.como_melhorar; }
  if (x.tipo === 'escolha') { const s = (x.opcoes || []).find((o) => o.escolhida); percebeu = did && did.sinal; prejudica = s && s.why; como = did && (did.aplicar || did.licao); }
  if (x.tipo === 'multipla') { const er = (x.opcoes || []).filter((o) => o.certo !== o.marcada); percebeu = er.map((o) => o.t).join(' · '); prejudica = er.map((o) => o.why).join(' '); como = did && did.licao; }
  if (x.tipo === 'pipedrive') { const er = (x.criterios || []).filter((k) => !k.ok); percebeu = er.map((k) => k.texto).join(' · '); prejudica = 'Registro incompleto ou errado faz a próxima pessoa (ou você, daqui a um mês) perder o contexto, e o negócio esfria ou fica parado no funil.'; como = did && did.aplicar; }
  if (!percebeu && !prejudica && !como) return '';
  return `<div class="ac-melhorar"><div class="ac-melhorar-t">Onde melhorar</div>
    ${percebeu ? `<div><b>O que deixou de perceber</b><div>${br(percebeu)}</div></div>` : ''}
    ${prejudica ? `<div><b>Por que prejudicaria a venda</b><div>${br(prejudica)}</div></div>` : ''}
    ${como ? `<div><b>Como agir melhor</b><div>${br(como)}</div></div>` : ''}</div>`;
}
/** Conversa real, texto exato: uma bolha por mensagem enviada (bloco com parágrafos continua uma bolha só). */
const TIPO_MSG = { audio: 'Áudio, transcrição', foto: 'Imagem', doc: 'Documento', video: 'Vídeo' };
function blocoHistorico(h) {
  if (!h) return '';
  const msgs = (h.msgs || []).map((m) => `<div class="ac-bolha ac-hist-b">${m.tipo ? `<div class="ac-hist-tipo">${esc(TIPO_MSG[m.tipo] || m.tipo)}</div>` : ''}${br(m.x)}${m.h ? `<div class="ac-msg-h">${esc(m.h)}</div>` : ''}</div>`).join('');
  return `<div class="ac-hist"><div class="ac-ref-t"><span class="tag ac-real">Histórico</span> Na conversa real · texto exato${(h.msgs || []).length > 1 ? `, ${h.msgs.length} mensagens` : (h.msgs || []).length ? ', 1 mensagem' : ''}</div>
    ${msgs ? `<div class="ac-bolhas ac-hist-bolhas">${msgs}</div>` : ''}${h.nota ? `<div class="ac-ref-l"><span>Observação</span><div>${br(h.nota)}</div></div>` : ''}
    ${h.observado ? `<div class="ac-ref-l"><span>Resultado observado</span><div>${br(h.observado)}</div></div>` : ''}
    ${h.hipotese ? `<div class="ac-ref-l"><span>Hipótese comercial</span><div>${br(h.hipotese)}</div></div>` : ''}</div>`;
}
/** Resposta pela metodologia atual: um jeito de escrever, não a reprodução literal exigida. */
function blocoRecomendada(l) {
  if (!l || !l.length) return '';
  return `<div class="ac-rec"><div class="ac-ref-t"><span class="tag ok">Resposta recomendada</span> Metodologia atual · um jeito de escrever, não o único</div>${bolhas(l, 'mini')}</div>`;
}
/** Explicação do passo: curta, com "Para entender melhor" para quem quiser aprofundar. */
function cartaoDidatico(d, semBaloes) {
  if (!d) return '';
  const aplicar = d.baloes && !semBaloes ? bolhas(d.baloes, 'mini') : d.aplicar ? br(d.aplicar) : '';
  return `<div class="ac-did"><div class="ac-did-t">Entenda este momento</div>
    <div class="ac-did-l"><span>O que a cliente demonstrou</span><div>${br(d.sinal)}</div></div>
    <div class="ac-did-l"><span>Oportunidade ou risco</span><div>${br(d.risco)}</div></div>
    ${(d.tecnicas || []).length ? `<div class="ac-did-l"><span>Técnica que se aplica</span><div>${d.tecnicas.map((t) => `<div class="ac-tec"><b>${esc(t.nome)}</b>${iconeC(t.nome)}: ${br(t.porque)}</div>`).join('')}</div></div>` : ''}
    ${aplicar ? `<div class="ac-did-l"><span>${d.baloes && !semBaloes ? 'Resposta recomendada (metodologia atual)' : 'Como aplicar'}</span><div>${aplicar}</div></div>` : ''}
    ${d.evitar ? `<div class="ac-did-l evitar"><span>Evite</span><div>${br(d.evitar)}</div></div>` : ''}
    ${d.aprofundar ? `<details class="ac-aprof"><summary>Para entender melhor</summary><div>${br(d.aprofundar)}</div></details>` : ''}
    <div class="ac-licao"><b>Lição prática:</b> ${br(d.licao)}</div></div>`;
}
function dimensoes(l) {
  if (!l || !l.length) return '';
  return `<ul class="ac-crit ac-dims">${l.map((k) => { const [s, c] = DIM[k.nota] || ['?', 'no']; return `<li class="${c}"><b>${s}</b> ${esc(k.nome)}${k.nota === 'nao_se_aplica' ? ' <span class="muted small">(não se aplica aqui)</span>' : ''}${k.justificativa ? `<div class="ac-crit-j">${esc(k.justificativa)}</div>` : ''}</li>`; }).join('')}</ul>`;
}
function devolutiva(d, botao) {
  const x = d.detalhe || {}, ref = d.referencia || null; let corpo = '';
  if (x.tipo === 'escolha') corpo = x.opcoes.map((o) => `<div class="ac-dev-op${o.melhor ? ' melhor' : ''}${o.escolhida ? ' sua' : ''}">
      <div class="ac-dev-tags">${o.escolhida ? '<span class="tag">Sua resposta</span>' : ''}${o.melhor ? '<span class="tag ok">Resposta recomendada</span>' : ''}${o.critico ? `<span class="tag resg">Erro crítico: ${esc(o.critico)}</span>` : ''}${o.real ? '<span class="tag ac-real">Baseada na conversa real</span>' : ''}</div>
      <div class="ac-dev-t">${br(o.t)}</div><div class="ac-dev-w">${br(o.why)}</div></div>`).join('') + (ref ? blocoHistorico(ref.historico) : '');
  if (x.tipo === 'multipla') corpo = x.opcoes.map((o) => { const ok = o.certo === o.marcada; return `<div class="ac-dev-op ${ok ? 'certo' : 'errado'}">
      <div class="ac-dev-t"><b>${ok ? '✓' : '✗'}</b> ${br(o.t)} <span class="muted small">${o.certo ? '· devia marcar' : '· não devia marcar'}${o.marcada ? ' · você marcou' : ''}</span></div><div class="ac-dev-w">${br(o.why)}</div></div>`; }).join('');
  if (x.tipo === 'guiada') corpo = `<div class="ac-dev-sua"><span class="tag">Sua mensagem</span>${bolhas(x.baloes && x.baloes.length ? x.baloes : paraBaloes(x.texto))}</div>
      ${x.acerto ? `<div class="ac-acerto"><b>Acerto:</b> ${br(x.acerto)}</div>` : ''}
      ${dimensoes(x.dimensoes)}${x.dimensoes && x.dimensoes.length ? '' : criterios(x.criterios)}
      ${x.comentario ? `<div class="ac-dev-real">${br(x.comentario)}</div>` : ''}
      ${ref ? blocoHistorico(ref.historico) + blocoRecomendada(ref.recomendada) + (!ref.historico && x.real ? `<div class="ac-dev-real">${br(x.real)}</div>` : '')
        : `<div class="ac-dev-op melhor"><div class="ac-dev-tags"><span class="tag ok">Um jeito de escrever</span></div>${bolhas(paraBaloes(x.modelo), 'mini')}</div>${x.real ? `<div class="ac-dev-real">${br(x.real)}</div>` : ''}`}<p class="muted small">${x.avaliador === 'ia' ? 'Correção feita por IA, pelo sentido, e conferida pelas regras do caso.' : 'A IA não respondeu: correção só pelos critérios automáticos, com revisão do gestor.'}</p>`;
  if (x.tipo === 'pipedrive') { const g = x.registro; corpo = `<div class="ac-dev-sua"><span class="tag">Seu registro</span><div>Situação: <b>${esc(g.status || '–')}</b>${g.motivo ? ' · motivo: ' + esc(g.motivo) : ''}<br>
      ${g.etapa ? 'Etapa: ' + esc(g.etapa) + '<br>' : ''}${g.concorrente ? 'Concorrente: ' + esc(g.concorrente) + '<br>' : ''}Atividade: ${g.atividade ? esc(g.atividade.tipo) + ' em ' + esc(g.atividade.data.split('-').reverse().join('/')) + (g.atividade.hora ? ' às ' + esc(g.atividade.hora) : ', sem hora') : 'nenhuma'}<br>Nota: ${g.nota ? br(g.nota) : '<i>vazia</i>'}</div></div>
      ${criterios(x.criterios)}${x.explicacao ? `<div class="ac-dev-real">${br(x.explicacao)}</div>` : ''}${x.nota_exemplo ? `<div class="ac-rec"><div class="ac-ref-t"><span class="tag ok">Exemplo de nota</span> um jeito de registrar, não o único</div><div class="ac-pd-nota-ex">${br(x.nota_exemplo)}</div></div>` : ''}`; }
  const crit = (x.criticos || []).length, acertou = d.acertou != null ? d.acertou : !crit && d.max > 0 && d.pontos / d.max >= 0.8;
  const pe = botao === 'seguir' ? `<div class="ac-acoes"><button class="btn primario" data-ac="seguir">${EST.atual ? 'Continuar' : 'Ver o resumo do caso'}</button></div>`
    : botao === 'pratica' ? `<div class="ac-acoes"><button class="btn primario" data-ac="praticar" data-passo="${esc(d.passo_id)}">Praticar de novo</button><button class="btn" data-ac="voltar-res">Voltar ao resumo</button></div>` : '';
  return `<div class="card ac-dev"><div class="ac-dev-cab">${selo(d.pontos, d.max, crit)}<span class="ac-dev-res ${acertou ? 'ok' : 'no'}">${acertou ? 'Boa decisão' : crit ? 'Erro crítico' : 'Dá para melhorar'}</span></div>
    ${avisosCorrecao(x)}${ondeMelhorar(x, d.didatica, acertou)}${corpo}${cartaoDidatico(d.didatica, x.tipo === 'guiada' && ref && (ref.recomendada || []).length)}${pe}</div>`;
}
function criterios(l) { if (!l || !l.length) return ''; return `<ul class="ac-crit">${l.map((k) => `<li class="${k.ok ? 'ok' : k.parcial ? 'meio' : 'no'}"><b>${k.ok ? '✓' : k.parcial ? '½' : '✗'}</b> ${esc(k.texto)}${k.justificativa ? `<div class="ac-crit-j">${esc(k.justificativa)}</div>` : ''}</li>`).join('')}</ul>`; }

/* ---------------- praticar de novo (Aprender) ---------------- */
async function iniciarPratica(passoId) {
  const r = await API({ acao: 'passo', tentativa_id: EST.tentativa.id, passo_id: passoId });
  PRAT = { passo: r.passo, dev: null };
  desenharPratica();
}
function desenharPratica() {
  const p = PRAT.passo;
  RAIZ.innerHTML = cabecalho('trilha') + topoCaso() + `
    <div class="ac-passo-cab"><span class="ac-passo-n">Praticar de novo</span><b>${esc(p.titulo)}</b><span class="muted small">Não muda a nota do caso; todas as tentativas ficam guardadas.</span></div>
    <div class="ac-duas">
      <div class="ac-material">${p.material.map(material).join('')}</div>
      <div class="ac-exerc">${PRAT.dev ? devolutiva({ ...PRAT.dev, passo_id: p.id }, 'pratica') : barraConceitos() + exercicio(p, false)}</div>
    </div>`;
  window.scrollTo({ top: 0 });
  dicasNav();
}

/* ---------------- resultado e revisão ---------------- */
function formRevisao(f) {
  const x = f.detalhe, k = (x.criticos || [])[0];
  return `<div class="ac-revform" data-passo="${esc(f.id)}"><b>Decisão do gestor</b>
    <div class="ac-revform-l"><select class="acRevCat" aria-label="Tipo do erro crítico"><option value="">Tipo do erro crítico</option>${Object.entries(INI.categorias).map(([c, n]) => `<option value="${c}"${k && k.categoria === c ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <input type="text" class="acRevTrecho" maxlength="400" placeholder="Trecho da mensagem" value="${esc(k ? k.trecho : '')}"></div>
    <textarea class="acRevCom" rows="2" maxlength="600" placeholder="Comentário para a consultora"></textarea>
    <div class="ac-acoes"><button class="btn" data-ac="rev-ok">Sem erro crítico</button><button class="btn ac-btn-ruim" data-ac="rev-critico">Confirmar erro crítico</button><span class="ac-msg-erro"></span></div></div>`;
}
function painelCriterios(r) {
  if (!r.criterios) return '';
  const val = (k) => (k.nao_se_aplica ? 'não se aplica' : k.id === 'critico' ? (k.valor ? k.valor + ' encontrado' + (k.valor > 1 ? 's' : '') : 'nenhum') : k.id === 'revisao' ? (k.valor ? 'há resposta em revisão' : 'nenhuma') : nota1(k.valor) + (k.id === 'nota' ? '' : '%'));
  const min = (k) => (k.id === 'critico' || k.id === 'revisao' ? 'nenhum' : 'mínimo ' + k.minimo + (k.id === 'nota' ? '' : '%'));
  return `<div class="card ac-bloco"><h3>Critérios de aprovação prática</h3>
    <div class="ac-criterios">${r.criterios.map((k) => `<div class="ac-cr ${k.nao_se_aplica ? 'na' : k.ok ? 'ok' : 'no'}"><b>${k.nao_se_aplica ? '–' : k.ok ? '✓' : '✗'}</b><span>${esc(k.texto)}</span><span class="ac-cr-v">${esc(val(k))}</span><span class="muted small">${esc(min(k))}</span></div>`).join('')}</div>
    <p class="muted small">Pesos: mensagens escritas ${r.pesos.escrita}%, Pipedrive ${r.pesos.pipedrive}%, leitura do formulário e da passagem ${r.pesos.leitura}%. Critérios provisórios, em calibração.</p></div>`;
}
function painelSintese(s) {
  if (!s) return '';
  return `<div class="card ac-bloco ac-sint"><h3>Síntese do caso</h3>
    ${s.acerto ? `<div class="ac-sint-l ok"><span>Principal acerto</span><div>${br(s.acerto)}</div></div>` : ''}
    ${s.oportunidade ? `<div class="ac-sint-l no"><span>Principal oportunidade de melhoria</span><div>${br(s.oportunidade)}</div></div>` : ''}
    ${s.tecnicas && s.tecnicas.length ? `<div class="ac-sint-l"><span>Técnicas deste caso</span><div class="ac-tecs">${s.tecnicas.map((t) => `<span>${esc(t)}${iconeC(t)}</span>`).join('')}</div></div>` : ''}
    ${s.licao ? `<div class="ac-sint-l"><span>Lição prática</span><div>${br(s.licao)}</div></div>` : ''}
    ${s.demonstradas && s.demonstradas.length ? `<div class="ac-sint-l"><span>Competências demonstradas</span><div>${s.demonstradas.map(esc).join(' · ')}</div></div>` : ''}
    ${s.desenvolver && s.desenvolver.length ? `<div class="ac-sint-l"><span>Competências a desenvolver</span><div>${s.desenvolver.map(esc).join(' · ')}</div></div>` : ''}</div>`;
}
function desenharResultado() {
  const r = EST.resultado, t = EST.tentativa, sit = r ? r.situacao : null, sim = EST.modo === 'simulacao';
  const minha = !EST.revisao || t.email === (EU && EU.email);
  const frase = { aprovado: 'Caso aprovado na Simulação.', erro_critico: `Não aprovado: ${r && r.erros_criticos} erro${r && r.erros_criticos > 1 ? 's' : ''} crítico${r && r.erros_criticos > 1 ? 's' : ''}. A nota não vale como aprovação.`,
    revisao: 'Aguardando a revisão do gestor em uma resposta. Até lá, o caso não está aprovado.', nao_aprovado: 'Não aprovado: um ou mais critérios ficaram abaixo do mínimo (veja ao lado).',
    anterior: 'Tentativa feita numa versão anterior do caso. Refaça na versão atual.', conteudo_concluido: 'Conteúdo concluído. Para a aprovação prática, faça a Simulação.',
    aprender_com_erro: 'Conteúdo concluído, com erro crítico em um passo. Reveja a explicação e pratique esse passo antes da Simulação.' }[sit] || '';
  const fracos = EST.feitos.filter((f) => f.acertou === false);
  const botoes = !minha ? '' : sim
    ? `<button class="btn primario" data-ac="caso" data-id="${esc(EST.caso.id)}" data-modo="simulacao">${sit === 'aprovado' ? 'Simular de novo' : 'Nova Simulação completa'}</button>${sit !== 'aprovado' ? `<button class="btn" data-ac="caso" data-id="${esc(EST.caso.id)}" data-modo="aprender">Voltar ao Aprender</button>` : ''}<button class="btn" data-ac="trilha">Trilha</button>`
    : `<button class="btn primario" data-ac="caso" data-id="${esc(EST.caso.id)}" data-modo="simulacao">Fazer a Simulação</button><button class="btn" data-ac="trilha">Trilha</button>`;
  RAIZ.innerHTML = cabecalho(EST.revisao ? '' : 'trilha') + topoCaso() + (r ? `
    <div class="ac-res">
      <div class="card ac-res-nota ${sit === 'aprovado' || sit === 'conteudo_concluido' ? 'ok' : sit === 'erro_critico' || sit === 'nao_aprovado' || sit === 'aprender_com_erro' ? 'ruim' : 'meio'}">${tagSit(sit)}
        <div class="ac-res-n">${nota1(r.nota)}</div><div class="muted">${sim ? 'nota da Simulação, de 100' : 'nota do Aprender, de 100 (não aprova)'}</div>
        <div class="ac-res-f">${esc(frase)}</div>
        <div class="muted small">${t.concluida_em ? 'Concluído em ' + dt(t.concluida_em) : ''}</div>
        <div class="ac-acoes">${botoes}</div></div>
      <div>${sim ? painelCriterios(r) : ''}${painelSintese(r.sintese)}</div>
    </div>
    ${!sim && minha && EST.pode_praticar && fracos.length ? `<div class="card ac-bloco ac-praticar"><h3>Praticar de novo</h3><p class="muted small">Refaça só os passos que ficaram fracos. Não muda a nota deste Aprender; cada tentativa fica guardada.</p>
      <div class="ac-acoes">${fracos.map((f) => `<button class="btn" data-ac="praticar" data-passo="${esc(f.id)}">${f.idx + 1}. ${esc(f.titulo)}</button>`).join('')}</div></div>` : ''}
    <div class="card ac-bloco"><h3>Por comportamento</h3>${barras(r.comportamentos)}</div>` : `<div class="ac-aviso">Tentativa em andamento: ${EST.feitos.length} de ${EST.caso[sim ? 'passos_simulacao' : 'passos']} passos respondidos.${sim ? ' A correção aparece no fim.' : ''}</div>`) + `
    ${EST.feitos.length && EST.feitos[0].detalhe ? `<h3 class="ac-rev-t">Passo a passo</h3>
    ${EST.feitos.map((f) => { const x = f.detalhe || {}, pend = (x.criticos || []).length || x.revisao; const podeRev = EST.pode_revisar && x.tipo === 'guiada' && pend;
      const prat = (f.praticas || []).length ? `<div class="ac-prat-h"><b>Praticou de novo:</b> ${f.praticas.map((q) => `<span class="ac-pts ${q.pontos >= q.max * 0.8 ? 'ok' : q.pontos >= q.max * 0.5 ? 'meio' : 'baixo'}">${q.pontos} de ${q.max} · ${dt(q.em)}</span>`).join(' ')}</div>` : '';
      return `<details class="card ac-rev"${pend ? ' open' : ''}><summary><span class="ac-passo-n">${f.idx + 1}</span><b>${esc(f.titulo)}</b><span class="tag cont">${f.grupo === 'escrita' ? 'Mensagem escrita' : f.grupo === 'pipedrive' ? 'Pipedrive' : 'Leitura'}</span>${(x.criticos || []).length ? '<span class="tag resg">Erro crítico</span>' : ''}${x.revisao ? '<span class="tag parcial">Em revisão</span>' : ''}<span class="sp"></span>${selo(f.pontos_obtidos, f.pontos, (x.criticos || []).length)}</summary>
      <div class="ac-duas"><div class="ac-material">${f.material.map(material).join('')}</div><div class="ac-exerc"><div class="ac-perg-t">${br(f.exercicio.pergunta)}</div>${prat}${devolutiva({ pontos: f.pontos_obtidos, max: f.pontos, detalhe: x, didatica: f.didatica, referencia: f.referencia, acertou: f.acertou, passo_id: f.id }, '')}${podeRev ? formRevisao(f) : ''}</div></div></details>`; }).join('')}` : ''}`;
  window.scrollTo({ top: 0 });
  dicasNav();
}
async function abrirRevisao(id, semCarregar) {
  if (!semCarregar) carregando();
  await eu();
  EST = await API({ acao: 'tentativa', id }); DEV = null; PRAT = null; HASH('#academy/tentativa/' + id);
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
  return `<div class="ac-tab-wrap"><table class="ac-tab"><thead><tr>${comPessoa ? '<th>Pessoa</th>' : ''}<th>Caso</th><th>Modo</th><th>Situação</th><th>Nota</th><th>Início</th><th>Fim</th><th></th></tr></thead><tbody>
    ${l.map((t) => `<tr>${comPessoa ? `<td>${esc(t.nome || t.email.split('@')[0])}</td>` : ''}<td>${esc(t.caso)}</td><td>${esc(MODO[t.modo] || t.modo)}</td>
      <td>${t.status === 'concluida' ? tagSit(t.situacao) : `<span class="tag parcial">Passo ${t.passo + 1}${t.passos ? ' de ' + t.passos : ''}</span>`}</td>
      <td><b>${nota1(t.nota)}</b></td><td>${dt(t.iniciada_em)}</td><td>${dt(t.concluida_em)}</td><td><button class="btn" data-ac="revisao" data-id="${esc(t.id)}">Abrir</button></td></tr>`).join('')}</tbody></table></div>`;
}
async function telaHistorico() {
  carregando();
  await eu();
  const h = await API({ acao: 'historico' }); HASH('#academy/historico');
  RAIZ.innerHTML = cabecalho('historico') + `<div class="card ac-bloco"><h3>Minhas tentativas</h3><p class="muted small">Da mais recente para a mais antiga. Para a aprovação vale a última Simulação de cada caso; todas ficam guardadas.</p>${tabelaTentativas(h.tentativas, false)}</div>`;
}

/* ---------------- equipe (gestor) ---------------- */
function celulaCaso(x) {
  const s = x.simulacao, a = x.aprender;
  const ap = a.concluido ? '<span class="ac-mini ok" title="Aprender concluído">A</span>' : a.em_andamento ? '<span class="ac-mini" title="Aprender em andamento">a</span>' : '';
  if (!s.ultima) return `${ap}${s.em_andamento ? '<span class="tag parcial">simulando</span>' : ap ? '' : '<span class="muted">–</span>'}`;
  const cor = { aprovado: 'ok', erro_critico: 'resg', revisao: 'parcial', nao_aprovado: 'resg', anterior: 'cont' }[s.situacao] || 'cont';
  const marca = { erro_critico: ' ⚠', revisao: ' ?', nao_aprovado: ' ✗', anterior: ' (v.ant.)' }[s.situacao] || '';
  return `${ap}<span class="tag ${cor}" title="${esc((SITUACAO[s.situacao] || [''])[0])}">${s.tentativas > 1 ? nota1(s.primeira.nota) + ' → ' : ''}${nota1(s.ultima.nota)}${marca}</span>`;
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
      <div class="card kpi"><div class="n">${e.pessoas.reduce((a, p) => a + p.aprovados, 0)}</div><div class="l">Casos aprovados na Simulação (somando a equipe)</div></div>
      <div class="card kpi${crit ? ' ac-kpi-ruim' : ''}"><div class="n">${crit}</div><div class="l">Erros críticos pendentes</div></div>
      <div class="card kpi"><div class="n">${rev}</div><div class="l">Respostas esperando revisão</div></div>
    </div>
    ${blocoPendencias(e.pendencias, true)}
    <div class="card ac-bloco"><h3>Por pessoa</h3><p class="muted small">Em cada caso: A = Aprender concluído; nota da primeira Simulação → última. ⚠ erro crítico · ? em revisão · ✗ critério abaixo do mínimo · (v.ant.) versão anterior do caso. Ninguém revisa a própria resposta.</p>${e.pessoas.length ? `<div class="ac-tab-wrap"><table class="ac-tab"><thead><tr><th>Pessoa</th><th>Aprovados</th><th>Aprender</th><th>Média 1ª → última</th>${e.casos.map((c) => `<th title="${esc(c.titulo)}">Caso ${c.ordem}</th>`).join('')}<th>Competência mais fraca hoje</th><th>Última atividade</th></tr></thead><tbody>
      ${e.pessoas.map((p) => { const fr = p.evolucao.filter((x) => x.ultima != null).sort((a, b) => a.ultima - b.ultima)[0]; return `<tr><td><b>${esc(p.nome)}</b><div class="muted small">${esc(p.email)}</div></td>
        <td>${p.aprovados} de ${e.casos.length}${p.erros_criticos ? ` <span class="tag resg">${p.erros_criticos} com erro crítico</span>` : ''}${p.revisoes ? ` <span class="tag parcial">${p.revisoes} em revisão</span>` : ''}</td>
        <td>${p.aprender_concluidos} de ${e.casos.length}</td>
        <td><b>${nota1(p.media_primeira)} → ${nota1(p.media_ultima)}</b></td>
        ${p.por_caso.map((x) => `<td class="ac-cel">${celulaCaso(x)}</td>`).join('')}<td class="small">${fr ? esc(fr.nome) + ' (' + nota1(fr.ultima) + ')' : '–'}</td><td>${dt(p.ultima)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Ninguém fez um caso ainda.</p>'}</div>
    ${e.evolucao.length ? `<div class="card ac-bloco"><h3>Evolução da equipe por competência</h3><p class="muted small">Primeira Simulação de cada pessoa em cada caso → última.</p>${evolucao(e.evolucao)}</div>` : ''}
    <p class="muted small">${esc(textoCriterios(e.criterios))}</p>
    <div class="card ac-bloco"><h3>Tentativas</h3>${tabelaTentativas(e.tentativas, true)}</div>`;
}

/* ---------------- eventos ---------------- */
async function aoClicar(ev) {
  const b = ev.target.closest('[data-ac]'); if (!b) return;
  const a = b.dataset.ac;
  if (a === 'conceito') return abrirPop(b);
  fecharPop();
  if (a === 'dica-ok') { const v = lerDicas(); gravarDicas({ ...v, vistos: [...new Set([...v.vistos, b.dataset.id])] }); return dicasNav(); }
  if (a === 'dica-off') { gravarDicas({ ...lerDicas(), off: true }); return dicasNav(); }
  if (a === 'dicas') { gravarDicas({ vistos: [], off: false }); return dicasNav(); }
  try {
    if (a === 'trilha') return await telaTrilha();
    if (a === 'historico') return await telaHistorico();
    if (a === 'equipe') return await telaEquipe();
    if (a === 'caso') return await abrirCaso(b.dataset.id, b.dataset.modo || 'aprender');
    if (a === 'revisao') return await abrirRevisao(b.dataset.id);
    if (a === 'responder') return await enviar('responder');
    if (a === 'praticar') return await iniciarPratica(b.dataset.passo);
    if (a === 'praticar-enviar') return await enviar('praticar');
    if (a === 'voltar-res') return await abrirRevisao(EST.tentativa.id);
    if (a === 'seguir') { DEV = null; if (!EST.atual) return await abrirRevisao(EST.tentativa.id); return desenharCaso(); }
    if (a === 'mais-balao') { const l = RAIZ.querySelector('#acBaloes'); const n = l.querySelectorAll('.ac-balao').length; if (n < MAX_BALOES) { l.insertAdjacentHTML('beforeend', balaoCampo(n)); l.lastElementChild.querySelector('textarea').focus(); } if (n + 1 >= MAX_BALOES) b.disabled = true; return; }
    if (a === 'tirar-balao') { b.closest('.ac-balao-l').remove(); const m = RAIZ.querySelector('[data-ac=mais-balao]'); if (m) m.disabled = false; return; }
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
  if (t.name === 'acst') {
    const l = RAIZ.querySelector('#acMotivoL'); if (l) l.hidden = t.value !== 'perdido';
    const et = RAIZ.querySelector('#acEtapaL'); if (et) et.hidden = t.value !== 'aberto';
    const c = RAIZ.querySelector('#acConcL'), mv = RAIZ.querySelector('#acMotivo'); if (c) c.hidden = !(t.value === 'perdido' && mv && mv.value === '21');
  }
  if (t.id === 'acMotivo') {
    const c = RAIZ.querySelector('#acConcL'); if (c) c.hidden = t.value !== '21';
    // dica do motivo escolhido (só no Aprender; a Simulação não tem dicas): a regra do código, nunca qual é o certo
    const d = RAIZ.querySelector('#acMotivoDica'), p = PRAT ? PRAT.passo : EST && EST.atual;
    const m = p && (p.exercicio.motivos || []).find((x) => x.codigo === t.value);
    if (d) { d.hidden = !m; d.innerHTML = m ? `<b>Quando usar o ${esc(m.codigo)}:</b> ${esc(m.dica)}` : ''; }
  }
  if (t.id === 'acTem') { const d = RAIZ.querySelector('#acAtiv'); if (d) d.hidden = !t.checked; }
}
/** Máscara de data (dd/mm/aaaa) e de hora (hh:mm) enquanto a pessoa digita. */
function aoDigitar(ev) {
  const t = ev.target;
  if (t.id === 'acData') { const n = t.value.replace(/\D/g, '').slice(0, 8); t.value = n.length > 4 ? `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}` : n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n; }
  if (t.id === 'acHora') { const n = t.value.replace(/\D/g, '').slice(0, 4); t.value = n.length > 2 ? `${n.slice(0, 2)}:${n.slice(2)}` : n; }
}
