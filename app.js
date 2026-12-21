// Charles - Sistema da Corretora
// Tela inicial com os módulos. Gestão de Oportunidades é o primeiro módulo pronto.
{
const RES = {
  ok:   { t: 'Deu certo (Emitido)',  c: 'ok',   rgb: [31,122,69] },
  bad:  { t: 'Deu errado (Encerrar)', c: 'bad',  rgb: [200,55,30] },
  wait: { t: 'Não respondeu',        c: 'wait', rgb: [138,106,0] },
  back: { t: 'Retornar depois',      c: 'back', rgb: [37,87,167] },
};
// Mesmos motivos do "Encerrar" do GDO da Porto
const MOT = ['Cliente deixou de atender','Cliente deseja outro produto','Comprou em outro lugar','Interesse futuro','Insatisfação com o preço / produto','Outros motivos','Orçamento recusado'];
// Mesmos produtos do DataCrazy
const SEGS = ['AUTOMÓVEL','VIDA INDIVIDUAL','VIDA EM GRUPO','SEGURO VIAGEM','PATRIMONIAL - RESIDENCIAL','PATRIMONIAL - EMPRESARIAL','PATRIMONIAL - CONDOMÍNIO','CONSÓRCIO','DENTAL','SAÚDE','BIKE','CELULAR','ACIDENTES PESSOAIS','PREVIDÊNCIA E CAPITALIZAÇÃO','RESPONSABILIDADE CIVIL','EMPRÉSTIMO COM GARANTIA DE VEÍCULO','CONTA DIGITAL PORTO BANK','CARTÃO PORTO'];

const sb = supabase.createClient(CHARLES.url, CHARLES.key);
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = d => new Date(d).toLocaleString('pt-BR', {day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const dOnly = d => new Date(d).toLocaleDateString('pt-BR');
const toast = t => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3000); };
const S = { eu: null, perfis: [], cli: [], notas: [], sel: null, f: 'all', res: null, mot: null, canais: [] };
const gestor = () => S.eu?.papel === 'gestor' && S.eu?.ativo;
const nomeDe = id => S.perfis.find(p => p.id === id)?.nome || (id === S.eu?.id ? S.eu.nome : '');
const SUB = CHARLES.corretora || 'Sistema da Corretora';
$('hero').dataset.marca = SUB.split(' ')[0];
document.querySelectorAll('[data-sub]').forEach(el => el.textContent = SUB);
if (CHARLES.logo) { document.documentElement.style.setProperty('--logo', `url("${CHARLES.logo}")`); document.documentElement.classList.add('tem-logo'); }
$('segs').innerHTML = SEGS.map(s => `<option>${esc(s)}</option>`).join('');

/* ---------- LOGIN ---------- */
let modoCadastro = false;
$('bTroca').addEventListener('click', () => {
  modoCadastro = !modoCadastro;
  $('campoNome').hidden = !modoCadastro;
  $('lNome').required = modoCadastro;
  $('bEntrar').textContent = modoCadastro ? 'Criar meu login' : 'Entrar';
  $('bTroca').textContent = modoCadastro ? 'Já tenho login. Entrar' : 'Primeiro acesso? Criar meu login';
  $('lSenha').autocomplete = modoCadastro ? 'new-password' : 'current-password';
  $('lMsg').textContent = '';
});
$('fLogin').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('lEmail').value.trim(), password = $('lSenha').value;
  $('bEntrar').disabled = true; $('lMsg').textContent = '';
  try {
    if (modoCadastro) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { nome: $('lNome').value.trim() }, emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      if (!data.session) { $('lMsg').style.color = 'var(--ok)'; $('lMsg').textContent = 'Login criado. Confirme pelo link que chegou no seu e-mail e depois entre aqui.'; }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  } catch (err) {
    $('lMsg').style.color = ''; $('lMsg').textContent = traduz(err.message);
  } finally { $('bEntrar').disabled = false; }
});
$('bEsqueci').addEventListener('click', async () => {
  const email = $('lEmail').value.trim();
  if (!email) { $('lMsg').textContent = 'Digite seu e-mail acima primeiro.'; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  $('lMsg').style.color = error ? '' : 'var(--ok)';
  $('lMsg').textContent = error ? traduz(error.message) : 'Enviamos um link para criar uma nova senha.';
});
function traduz(m) {
  if (/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos.';
  if (/already registered/i.test(m)) return 'Esse e-mail já tem login. Use "Entrar".';
  if (/at least 6/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  return m;
}
const sair = () => sb.auth.signOut();
$('bSair').addEventListener('click', sair); $('bSair2').addEventListener('click', sair);

sb.auth.onAuthStateChange(async (ev, session) => {
  if (ev === 'PASSWORD_RECOVERY') {
    const nova = await pedirSenha(); if (nova) { const { error } = await sb.auth.updateUser({ password: nova }); toast(error ? traduz(error.message) : 'Senha alterada'); }
  }
  if (!session) return mostra('login');
  setTimeout(() => iniciar(session.user), 0);
});
function pedirSenha() {
  return new Promise(r => {
    const d = document.createElement('dialog');
    d.innerHTML = '<form><h3>Nova senha</h3><label for="ns">Digite a nova senha</label><input id="ns" type="password" minlength="6" required autocomplete="new-password"><div class="actions"><button class="pri">Salvar</button></div></form>';
    document.body.append(d); d.showModal();
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); r(d.querySelector('#ns').value); d.close(); d.remove(); });
  });
}
function mostra(t) {
  $('tela-login').hidden = t !== 'login'; $('tela-espera').hidden = t !== 'espera'; $('app').hidden = t !== 'app';
}

/* ---------- DADOS ---------- */
let iniciando = false;
async function iniciar(user) {
  if (iniciando) return; iniciando = true;
  try {
    const { data: eu } = await sb.from('perfis').select('*').eq('id', user.id).maybeSingle();
    S.eu = eu || { id: user.id, nome: user.email, papel: 'colaborador', ativo: false };
    if (!S.eu.ativo) { mostra('espera'); escutaPerfil(user.id); return; }
    mostra('app');
    $('quem').textContent = `${S.eu.nome} · ${gestor() ? 'Gestor master' : 'Colaborador'}`;
    document.querySelectorAll('[data-g]').forEach(el => el.hidden = !gestor());
    rota();
    await carregar();
    escutar();
  } finally { iniciando = false; }
}
function escutaPerfil(id) {
  const ch = sb.channel('meu-perfil').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'perfis', filter: `id=eq.${id}` }, async () => {
    sb.removeChannel(ch); const { data: { user } } = await sb.auth.getUser(); if (user) iniciar(user);
  }).subscribe();
}
async function carregar() {
  const [p, c, n] = await Promise.all([
    sb.from('perfis').select('*').order('nome'),
    sb.from('clientes').select('*').order('criado_em', { ascending: false }),
    sb.from('notas').select('*').order('criado_em', { ascending: false }),
  ]);
  if (c.error || n.error) toast('Não foi possível carregar os dados');
  S.perfis = p.data || []; S.cli = c.data || []; S.notas = n.data || [];
  preencheSelects(); render(); if (S.sel) card(); if (gestor()) equipe(); inicio();
}
function escutar() {
  S.canais.forEach(ch => sb.removeChannel(ch));
  const aplica = (lista, ev) => {
    const arr = S[lista], nova = ev.new, velha = ev.old;
    if (ev.eventType === 'DELETE') S[lista] = arr.filter(x => x.id !== velha.id);
    else { const i = arr.findIndex(x => x.id === nova.id); if (i >= 0) arr[i] = nova; else arr.unshift(nova); }
    // colaborador: cliente transferido para outro some da lista
    if (lista === 'cli' && !gestor()) S.cli = S.cli.filter(x => x.atendente_id === S.eu.id);
    render(); if (S.sel && !document.activeElement?.closest?.('#card')) card();
  };
  S.canais = [
    sb.channel('clientes').on('postgres_changes', { event: '*', schema: 'public', table: 'clientes' }, ev => aplica('cli', ev)).subscribe(),
    sb.channel('notas').on('postgres_changes', { event: '*', schema: 'public', table: 'notas' }, ev => aplica('notas', ev)).subscribe(),
    sb.channel('perfis').on('postgres_changes', { event: '*', schema: 'public', table: 'perfis' }, ev => { aplica('perfis', ev); preencheSelects(); if (gestor()) equipe(); }).subscribe(),
  ];
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.eu?.ativo) carregar(); });

/* ---------- TELA DE CLIENTES ---------- */
const notasDe = id => S.notas.filter(n => n.cliente_id === id).sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em));
const ultimo = id => notasDe(id)[0];
const estado = c => ultimo(c.id)?.resultado || 'none';
const pill = k => k === 'none' ? '<span class="pill p-none">Sem retorno</span>' : `<span class="pill p-${RES[k].c}">${RES[k].t}</span>`;
const ativos = () => S.perfis.filter(p => p.ativo);
function opts(sel, list, first) { sel.innerHTML = (first != null ? `<option value="">${esc(first)}</option>` : '') + list.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join(''); }
function preencheSelects() {
  for (const [id, first] of [['fAt', 'Todos os colaboradores'], ['nAt', 'Sem responsável'], ['rAt', 'Todos']]) { const v = $(id).value; opts($(id), ativos(), first); $(id).value = v; }
}
function stats() {
  const c = { all: S.cli.length, ok: 0, bad: 0, wait: 0, back: 0, none: 0 }; S.cli.forEach(x => c[estado(x)]++);
  const it = [['all', 'Clientes', 'var(--acc)'], ['none', 'Sem retorno', '#a59d93'], ['ok', 'Deu certo', '#5cc68a'], ['bad', 'Deu errado', '#ff7a62'], ['wait', 'Não respondeu', '#e0b84a']];
  $('stats').innerHTML = it.map(([k, t, col]) => `<button type="button" class="stat ${S.f === k ? 'on' : ''}" data-f="${k}"><b>${c[k]}</b><small><i style="background:${col}"></i>${t}${k === 'wait' && c.back ? ` · ${c.back} retornar` : ''}</small></button>`).join('');
}
function filtrados() {
  const q = $('q').value.trim().toLowerCase(), at = $('fAt').value;
  return S.cli.filter(c => {
    const e = estado(c);
    if (S.f !== 'all' && !(e === S.f || (S.f === 'wait' && e === 'back'))) return false;
    if (at && c.atendente_id !== at) return false;
    if (q) { const t = [c.nome, c.telefone, c.cpf, c.segmento, c.origem, c.obs, ...notasDe(c.id).map(n => n.texto + ' ' + n.motivo)].join(' ').toLowerCase(); if (!t.includes(q)) return false; }
    return true;
  }).sort((a, b) => new Date(ultimo(b.id)?.criado_em || b.criado_em) - new Date(ultimo(a.id)?.criado_em || a.criado_em));
}
function lista() {
  const r = filtrados();
  $('list').innerHTML = r.length ? r.map(c => {
    const u = ultimo(c.id);
    return `<button type="button" class="row ${S.sel === c.id ? 'sel' : ''}" data-id="${esc(c.id)}"><span class="n">${esc(c.nome)}</span>${pill(estado(c))}<span class="m">${esc([c.segmento || 'Sem segmento', gestor() ? (nomeDe(c.atendente_id) || 'Sem responsável') : '', c.origem].filter(Boolean).join(' · '))}${u ? ' · ' + esc(dOnly(u.criado_em)) : ''}</span></button>`;
  }).join('') : `<div class="empty">${S.cli.length ? 'Nenhum cliente com esse filtro.' : gestor() ? 'Nenhum cliente ainda. Use "+ Nova demanda".' : 'Nenhum cliente foi transferido para você ainda.'}</div>`;
}
const render = () => { stats(); lista(); if (!$('v-inicio').hidden) inicio(); };
function card() {
  const c = S.cli.find(x => x.id === S.sel);
  if (!c) { $('card').innerHTML = '<div class="empty">Escolha um cliente na lista.</div>'; return; }
  const ns = notasDe(c.id), tel = (c.telefone || '').replace(/\D/g, '');
  $('card').innerHTML = `<h2>${esc(c.nome)}</h2>
  <div class="meta"><span>${esc(c.segmento || 'Sem segmento')}</span>${c.origem ? `<span>${esc(c.origem)}</span>` : ''}${c.telefone ? `<span>Tel. ${esc(c.telefone)}${tel ? ` · <a href="https://wa.me/55${esc(tel.replace(/^55/, ''))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</span>` : ''}${c.cpf ? `<span>CPF ${esc(c.cpf)}</span>` : ''}</div>
  ${c.obs ? `<p style="margin:10px 0 0">${esc(c.obs)}</p>` : ''}
  ${gestor() ? '<label for="cAt">Transferir para</label><select id="cAt"></select>' : ''}
  <label>Como foi o contato?</label>
  <div class="res" id="res">${Object.entries(RES).map(([k, r]) => `<button type="button" class="r-${r.c} ${S.res === k ? 'on' : ''}" data-r="${k}">${r.t}</button>`).join('')}</div>
  <div id="motBox" ${S.res === 'bad' ? '' : 'hidden'}><label>Motivo de encerramento (igual ao GDO da Porto)</label><div class="chips" id="mot">${MOT.map(m => `<button type="button" class="${S.mot === m ? 'on' : ''}" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div></div>
  <label for="txt">Anotação</label><textarea id="txt" placeholder="O que o cliente disse, próximos passos…"></textarea>
  <div class="actions"><button class="pri" type="button" id="salvar">Salvar retorno</button></div>
  <h3 style="margin:24px 0 0;font-size:18px">Histórico (${ns.length})</h3>
  ${ns.length ? `<ul class="hist">${ns.map(n => `<li style="--c:var(--${RES[n.resultado]?.c || 'line'})"><div class="h">${esc(fmt(n.criado_em))} · ${esc(n.autor_nome || nomeDe(n.autor_id) || '—')}${n.sinc_porto ? ' · <span class="tag">lançado na Porto</span>' : ''}</div><div>${pill(n.resultado)}${n.motivo ? ` <span class="note">${esc(n.motivo)}</span>` : ''}</div>${n.texto ? `<p>${esc(n.texto)}</p>` : ''}</li>`).join('')}</ul>` : '<p class="note">Nenhum retorno registrado ainda.</p>'}
  ${gestor() ? '<div class="actions"><button type="button" id="apagar">Excluir cliente</button></div>' : ''}`;
  if (gestor()) { opts($('cAt'), ativos(), 'Sem responsável'); $('cAt').value = c.atendente_id || ''; }
  try { const d = localStorage.getItem('charles-rasc-' + c.id); if (d) $('txt').value = d; } catch (e) {}
}

$('stats').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { S.f = b.dataset.f; render(); } });
$('q').addEventListener('input', lista); $('fAt').addEventListener('change', lista);
$('list').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; S.sel = b.dataset.id; S.res = null; S.mot = null; lista(); card(); if (innerWidth < 861) $('card').scrollIntoView({ behavior: 'smooth' }); });
$('card').addEventListener('input', e => { if (e.target.id === 'txt') try { localStorage.setItem('charles-rasc-' + S.sel, e.target.value); } catch (x) {} });
$('card').addEventListener('change', async e => {
  if (e.target.id !== 'cAt') return;
  const { error } = await sb.from('clientes').update({ atendente_id: e.target.value || null }).eq('id', S.sel);
  toast(error ? 'Não foi possível transferir' : `Transferido para ${nomeDe(e.target.value) || 'ninguém'}`);
});
$('card').addEventListener('click', async e => {
  const r = e.target.closest('[data-r]'), m = e.target.closest('[data-m]');
  if (r) { S.res = r.dataset.r; if (S.res !== 'bad') S.mot = null; document.querySelectorAll('#res button').forEach(b => b.classList.toggle('on', b.dataset.r === S.res)); $('motBox').hidden = S.res !== 'bad'; return; }
  if (m) { S.mot = m.dataset.m; document.querySelectorAll('#mot button').forEach(b => b.classList.toggle('on', b.dataset.m === S.mot)); return; }
  if (e.target.id === 'salvar') {
    if (!S.res) return toast('Escolha como foi o contato');
    if (S.res === 'bad' && !S.mot) return toast('Escolha o motivo');
    const texto = $('txt').value.trim();
    if (S.mot === 'Outros motivos' && !texto) return toast('Explique o motivo na anotação');
    e.target.disabled = true;
    const { error } = await sb.from('notas').insert({ cliente_id: S.sel, autor_id: S.eu.id, autor_nome: S.eu.nome, resultado: S.res, motivo: S.res === 'bad' ? S.mot : '', texto });
    if (error) { e.target.disabled = false; return toast('Não foi possível salvar'); }
    try { localStorage.removeItem('charles-rasc-' + S.sel); } catch (x) {}
    S.res = null; S.mot = null; toast('Retorno salvo'); await carregar();
  }
  if (e.target.id === 'apagar') {
    const b = e.target; if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'Clique de novo para confirmar'; b.classList.add('acc'); return; }
    const { error } = await sb.from('clientes').delete().eq('id', S.sel);
    if (error) return toast('Não foi possível excluir');
    S.sel = null; card(); toast('Cliente excluído'); carregar();
  }
});

/* ---------- NOVA DEMANDA ---------- */
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$('bNovo').addEventListener('click', () => { $('fNovo').reset(); $('nOri').value = 'GDO Porto'; $('nAtBox').hidden = !gestor(); $('dNovo').showModal(); $('nNome').focus(); });
$('fNovo').addEventListener('submit', async e => {
  e.preventDefault();
  const d = { nome: $('nNome').value.trim(), telefone: $('nTel').value.trim(), cpf: $('nCpf').value.trim(), segmento: $('nSeg').value.trim(), origem: $('nOri').value.trim(), obs: $('nObs').value.trim(), criado_por: S.eu.id, atendente_id: gestor() ? ($('nAt').value || null) : S.eu.id };
  const { data, error } = await sb.from('clientes').insert(d).select().single();
  if (error) return toast('Não foi possível salvar');
  $('dNovo').close(); S.sel = data.id; toast('Demanda criada'); await carregar();
});

/* ---------- MÓDULOS E NAVEGAÇÃO ---------- */
// pronto: abre de verdade. Os outros mostram o que vai ter (protótipo).
const MODS = [
  { id: 'oportunidades', nome: 'Gestão de Oportunidades', ico: '◎', desc: 'Clientes do GDO da Porto, retornos e relatório em PDF.', pronto: true, view: 'clientes' },
  { id: 'treinamentos', nome: 'Treinamentos', ico: '▶', desc: 'Cursos, vídeos e trilhas por produto para a equipe.', itens: ['Vídeos e materiais por produto (Auto, Vida, Residencial…)', 'Trilha de integração para quem acabou de chegar', 'Progresso de cada colaborador e certificado ao concluir', 'Gestor publica um treinamento novo em poucos cliques'] },
  { id: 'rh', nome: 'RH', ico: '☺', desc: 'Pedidos, férias, documentos e dados de cada colaborador.', itens: ['Colaborador pede férias, folga ou abre uma solicitação', 'Gestor aprova ou recusa e o colaborador é avisado', 'Documentos do colaborador guardados na nuvem (contrato, holerite)', 'Aniversários e tempo de casa da equipe'] },
  { id: 'financeiro', nome: 'Financeiro', ico: '$', desc: 'Comissões, contas a pagar e a receber e fluxo de caixa.', g: true, itens: ['Comissões recebidas por seguradora e por produto', 'Contas a pagar e a receber com vencimentos', 'Fluxo de caixa do mês e comparação com meses anteriores', 'Comissão de cada colaborador sobre o que ele vendeu'] },
  { id: 'comunicados', nome: 'Comunicados', ico: '✉', desc: 'Avisos da gestão, metas e campanhas para todos.', itens: ['Gestor publica um aviso e todo mundo vê ao entrar no Charles', 'Metas do mês e campanhas das seguradoras', 'Marcar como lido, para saber quem já viu'] },
  { id: 'equipe', nome: 'Equipe e acessos', ico: '☷', desc: 'Liberar, bloquear e definir o papel de quem usa o Charles.', g: true, pronto: true, view: 'equipe' },
  { id: 'arquivos', nome: 'Arquivos', ico: '▤', desc: 'Arquivos dos gestores guardados na nuvem.', g: true, pronto: true, view: 'arquivos' },
];
const meus = () => MODS.filter(m => !m.g || gestor());
function inicio() {
  const agora = new Date(), h = agora.getHours();
  $('hoje').textContent = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('ola').textContent = `${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, ${(S.eu?.nome || '').split(' ')[0]}`;
  const c = { ok: 0, bad: 0, wait: 0, back: 0, none: 0 }; S.cli.forEach(x => c[estado(x)]++);
  const espera = S.perfis.filter(p => !p.ativo).length;
  const k = gestor()
    ? [['Clientes', S.cli.length, 'oportunidades'], ['Sem retorno', c.none, 'oportunidades'], ['Deu certo', c.ok, 'oportunidades'], ['Aguardando liberação', espera, 'equipe']]
    : [['Meus clientes', S.cli.length, 'oportunidades'], ['Sem retorno', c.none, 'oportunidades'], ['Retornar depois', c.back, 'oportunidades']];
  $('kpis').innerHTML = k.map(([t, v, l]) => `<a class="kpi" href="#${l}"><b>${v}</b><small>${esc(t)}</small></a>`).join('');
  const tot = S.cli.length || 1, seg = [['ok', 'Deu certo'], ['back', 'Retornar'], ['wait', 'Não respondeu'], ['bad', 'Deu errado'], ['none', 'Sem retorno']];
  $('destaque').innerHTML = `<span class="ico" aria-hidden="true">◎</span>
    <span class="dt"><b>Gestão de Oportunidades</b><span class="d">Clientes do GDO da Porto, retornos e relatório em PDF.</span></span>
    <span class="barra" aria-hidden="true">${seg.map(([s]) => c[s] ? `<i class="s-${s}" style="width:${c[s] / tot * 100}%"></i>` : '').join('')}</span>
    <span class="leg">${seg.map(([s, t]) => `<span><i class="s-${s}"></i>${c[s]} ${t}</span>`).join('')}</span>
    <span class="abrir">Abrir →</span>`;
  $('mods').innerHTML = meus().filter(m => m.id !== 'oportunidades').map(m => `<a class="mod ${m.pronto ? '' : 'off'}" href="#${m.id}">
    <span class="ico" aria-hidden="true">${m.ico}</span>
    <span class="t"><b>${esc(m.nome)}</b>${m.pronto ? '' : '<span class="tag">Em breve</span>'}</span>
    <span class="d">${esc(m.desc)}</span>${m.id === 'equipe' && espera ? `<span class="x">${espera} aguardando liberação</span>` : ''}</a>`).join('');
}
function rota() {
  if (!S.eu?.ativo) return;
  const m = meus().find(x => x.id === location.hash.slice(1));
  $('titMod').textContent = m ? m.nome : SUB;
  $('tabs').hidden = !m;
  $('statsBox').hidden = m?.id !== 'oportunidades';
  $('v-inicio').hidden = !!m;
  for (const v of ['clientes', 'equipe', 'arquivos']) $('v-' + v).hidden = m?.view !== v;
  $('v-modulo').hidden = !m || m.pronto;
  if (!m) inicio();
  else if (!m.pronto) $('breve').innerHTML = `<span class="ico" aria-hidden="true">${m.ico}</span><h2>${esc(m.nome)}</h2><p class="note">Este módulo ainda está sendo preparado. Quando ficar pronto, vai ter:</p><ul>${m.itens.map(i => `<li>${esc(i)}</li>`).join('')}</ul><a class="btn" href="#inicio">Voltar para o início</a>`;
  else if (m.view === 'equipe') equipe();
  else if (m.view === 'arquivos') arquivos();
  scrollTo(0, 0);
}
addEventListener('hashchange', rota);

/* ---------- EQUIPE (gestor) ---------- */
function equipe() {
  const conta = id => S.cli.filter(c => c.atendente_id === id).length;
  $('equipe').innerHTML = S.perfis.map(p => `<div class="erow" data-p="${esc(p.id)}">
    <div class="n"><b>${esc(p.nome)}</b><small>${esc(p.email || '')} · ${conta(p.id)} clientes</small></div>
    ${p.id === S.eu.id ? '<span class="tag">Você · Gestor master</span>' : `
    <select data-papel aria-label="Papel"><option value="colaborador" ${p.papel === 'colaborador' ? 'selected' : ''}>Colaborador</option><option value="gestor" ${p.papel === 'gestor' ? 'selected' : ''}>Gestor master</option></select>
    <button type="button" data-ativo class="${p.ativo ? '' : 'acc'}">${p.ativo ? 'Bloquear' : 'Liberar acesso'}</button>`}
  </div>`).join('') || '<div class="empty">Ninguém ainda.</div>';
}
$('equipe').addEventListener('click', async e => {
  const b = e.target.closest('[data-ativo]'); if (!b) return;
  const id = b.closest('[data-p]').dataset.p, p = S.perfis.find(x => x.id === id);
  const { error } = await sb.from('perfis').update({ ativo: !p.ativo }).eq('id', id);
  toast(error ? 'Não foi possível alterar' : p.ativo ? 'Acesso bloqueado' : 'Acesso liberado'); carregar();
});
$('equipe').addEventListener('change', async e => {
  if (!e.target.matches('[data-papel]')) return;
  const id = e.target.closest('[data-p]').dataset.p;
  const { error } = await sb.from('perfis').update({ papel: e.target.value }).eq('id', id);
  toast(error ? 'Não foi possível alterar' : 'Papel atualizado'); carregar();
});

/* ---------- ARQUIVOS (gestor, nuvem) ---------- */
async function arquivos() {
  const { data, error } = await sb.storage.from('arquivos').list('', { limit: 500, sortBy: { column: 'created_at', order: 'desc' } });
  const fs = (data || []).filter(f => f.id);
  $('arqs').innerHTML = error ? '<div class="empty">Não foi possível abrir os arquivos.</div>' : fs.length ? fs.map(f => `<div class="erow"><div class="n"><b>${esc(f.name.replace(/^\d+-/, ''))}</b><small>${esc(fmt(f.created_at))} · ${Math.ceil((f.metadata?.size || 0) / 1024)} KB</small></div><button type="button" data-baixar="${esc(f.name)}">Abrir</button><button type="button" data-del="${esc(f.name)}">Excluir</button></div>`).join('') : '<div class="empty">Nenhum arquivo ainda.</div>';
}
$('upl').addEventListener('change', async e => {
  for (const f of e.target.files) {
    const nome = Date.now() + '-' + f.name.normalize('NFD').replace(/[^\w.\- ]/g, '').replace(/\s+/g, '_');
    const { error } = await sb.storage.from('arquivos').upload(nome, f);
    toast(error ? `Falhou: ${f.name}` : `Enviado: ${f.name}`);
  }
  e.target.value = ''; arquivos();
});
$('arqs').addEventListener('click', async e => {
  const a = e.target.dataset.baixar, d = e.target.dataset.del;
  if (a) { const { data } = await sb.storage.from('arquivos').createSignedUrl(a, 300); if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener'); }
  if (d) { if (e.target.dataset.ok !== '1') { e.target.dataset.ok = '1'; e.target.textContent = 'Confirmar'; e.target.classList.add('acc'); return; } await sb.storage.from('arquivos').remove([d]); arquivos(); }
});

/* ---------- RELATÓRIO PDF (gestor) ---------- */
const iso = d => { const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
function preset(n) { $('rAte').value = iso(new Date()); if (n) { const d = new Date(); d.setDate(d.getDate() - n + 1); $('rDe').value = iso(d); } else $('rDe').value = ''; }
$('rPre').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) preset(+b.dataset.d); });
$('bPdf').addEventListener('click', () => { preset(7); $('rMsg').textContent = ''; $('dPdf').showModal(); });
$('fPdf').addEventListener('submit', e => {
  e.preventDefault();
  const de = $('rDe').value ? new Date($('rDe').value + 'T00:00:00') : new Date(0), ate = $('rAte').value ? new Date($('rAte').value + 'T23:59:59') : new Date(8.64e15), at = $('rAt').value;
  const cli = Object.fromEntries(S.cli.map(c => [c.id, c]));
  const ns = S.notas.filter(n => { const t = new Date(n.criado_em); return t >= de && t <= ate && (!at || n.autor_id === at); }).sort((a, b) => new Date(a.criado_em) - new Date(b.criado_em));
  if (!ns.length) { $('rMsg').textContent = 'Nenhuma anotação nesse período.'; return; }
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'pt', format: 'a4' }), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  doc.setFillColor(20, 18, 16); doc.rect(0, 0, W, 86, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
  doc.text('Charles - Gestão de Oportunidades · Relatório', 40, 42);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
  doc.text(`Período: ${$('rDe').value ? dOnly(de) : 'Início'} a ${$('rAte').value ? dOnly(ate) : 'hoje'}${at ? '  ·  ' + nomeDe(at) : ''}  ·  Gerado em ${fmt(new Date())}`, 40, 64);
  const cnt = k => ns.filter(n => n.resultado === k).length;
  doc.setTextColor(20); let x = 40;
  [['Anotações', ns.length], ['Deu certo', cnt('ok')], ['Deu errado', cnt('bad')], ['Não respondeu', cnt('wait')], ['Retornar depois', cnt('back')]].forEach(([t, v]) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text(String(v), x, 124); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(t, x, 138); x += (W - 80) / 5; });
  const byA = {}; ns.forEach(n => { const a = n.autor_nome || nomeDe(n.autor_id) || '—'; byA[a] = byA[a] || { t: 0, ok: 0, bad: 0, wait: 0, back: 0 }; byA[a].t++; byA[a][n.resultado]++; });
  doc.autoTable({ startY: 156, head: [['Colaborador', 'Anotações', 'Deu certo', 'Deu errado', 'Não respondeu', 'Retornar']], body: Object.entries(byA).map(([a, v]) => [a, v.t, v.ok, v.bad, v.wait, v.back]), theme: 'grid', headStyles: { fillColor: [200, 55, 30] }, styles: { fontSize: 9 } });
  const mot = {}; ns.filter(n => n.resultado === 'bad').forEach(n => mot[n.motivo || 'Sem motivo'] = (mot[n.motivo || 'Sem motivo'] || 0) + 1);
  if (Object.keys(mot).length) doc.autoTable({ startY: doc.lastAutoTable.finalY + 14, head: [['Motivo de encerramento', 'Quantidade']], body: Object.entries(mot).sort((a, b) => b[1] - a[1]), theme: 'grid', headStyles: { fillColor: [20, 18, 16] }, styles: { fontSize: 9 }, tableWidth: 320 });
  let y = doc.lastAutoTable.finalY + 28; const need = h => { if (y + h > H - 40) { doc.addPage(); y = 50; } };
  need(30); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(`Anotações dos colaboradores (${ns.length})`, 40, y); y += 16;
  ns.forEach(n => {
    const c = cli[n.cliente_id] || {}, rgb = RES[n.resultado]?.rgb || [120, 120, 120];
    doc.setFontSize(10); const lines = doc.splitTextToSize((n.texto || '').trim() || '(sem anotação escrita)', W - 100), h = 58 + lines.length * 13; need(h);
    doc.setFillColor(...rgb); doc.rect(40, y, 4, h - 10, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(20); doc.text(c.nome || '—', 52, y + 12);
    doc.setTextColor(...rgb); doc.text((RES[n.resultado]?.t || '') + (n.motivo ? ' · ' + n.motivo : ''), W - 40, y + 12, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(110);
    doc.text(`${fmt(n.criado_em)}  ·  ${n.autor_nome || nomeDe(n.autor_id) || '—'}${c.segmento ? '  ·  ' + c.segmento : ''}${c.telefone ? '  ·  Tel. ' + c.telefone : ''}`, 52, y + 26);
    doc.setFontSize(10); doc.setTextColor(30); doc.text(lines, 52, y + 42);
    y += h; doc.setDrawColor(214, 209, 201); doc.line(40, y - 5, W - 40, y - 5); y += 6;
  });
  const P = doc.getNumberOfPages(); for (let i = 1; i <= P; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text(`Página ${i} de ${P}`, W - 40, H - 20, { align: 'right' }); }
  doc.save(`charles-relatorio-${$('rDe').value || 'inicio'}-a-${$('rAte').value || iso(new Date())}.pdf`);
  $('rMsg').textContent = 'PDF gerado.';
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
