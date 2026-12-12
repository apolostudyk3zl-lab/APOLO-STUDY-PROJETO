/* Apolo Study - painel (area logada de demonstracao)
   Nada daqui e enviado para um servidor: tudo fica salvo no navegador. */

try { sessao = JSON.parse(localStorage.getItem('apolo-sessao')); } catch (e) {}

var CIRC = 2 * Math.PI * 54;
var frases = [
  'Pequenos passos todos os dias levam longe.',
  'Foco agora, descanso depois: você consegue.',
  'Cada sessão de estudo é um passo a mais rumo à sua meta.',
  'Comece pequeno, mas comece hoje.'
];

/* ---------- Conta de teste ---------- */
function atualizarMenu() {
  document.getElementById('menu-entrar').textContent = sessao ? 'Meu painel' : 'Entrar';
}

function entrarNoPainel(nome, email) {
  var apelido = nome || email.split('@')[0];
  sessao = { nome: apelido, email: email };
  try { localStorage.setItem('apolo-sessao', JSON.stringify(sessao)); } catch (e) {}
  inputSenha.value = '';
  atualizarMenu();
  irPara('painel');
}

function sair() {
  fecharMiniJanela();
  if (pipJanela) { pipJanela.close(); }
  pararPomodoro();
  pararCron();
  sessao = null;
  try { localStorage.removeItem('apolo-sessao'); } catch (e) {}
  atualizarMenu();
  mostrarAviso('Você saiu da conta');
  sairDoPainel();
}

/* ---------- Dados guardados no navegador ---------- */
function chaveDe(d) {
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function hojeChave() { return chaveDe(new Date()); }

var dados = {
  dias: {},
  materias: ['Matemática', 'Português', 'História', 'Biologia'],
  materiaAtual: 'Matemática',
  sessoes: 0,
  metasFeitas: 0,
  metaDia: 120,
  conquistas: []
};
try {
  var salvo = JSON.parse(localStorage.getItem('apolo-dados'));
  if (salvo && salvo.dias) { dados = salvo; }
} catch (e) {}
if (!dados.materias || !dados.materias.length) { dados.materias = ['Matemática', 'Português', 'História', 'Biologia']; }
if (!dados.materiaAtual) { dados.materiaAtual = dados.materias[0]; }
if (!dados.conquistas) { dados.conquistas = []; }

function salvarDados() {
  try { localStorage.setItem('apolo-dados', JSON.stringify(dados)); } catch (e) {}
}

function segundosDoDia(chave) {
  return (dados.dias[chave] && dados.dias[chave].seg) || 0;
}
function minutosHoje() {
  return Math.round(segundosDoDia(hojeChave()) / 60);
}
function totalSegundos() {
  var soma = 0;
  for (var chave in dados.dias) { soma += dados.dias[chave].seg || 0; }
  return soma;
}

/* Soma o tempo estudado no dia de hoje, na materia escolhida */
function registrarFoco(segundos) {
  var chave = hojeChave();
  var dia = dados.dias[chave] || { seg: 0, mats: {} };
  dia.seg += segundos;
  dia.mats[dados.materiaAtual] = (dia.mats[dados.materiaAtual] || 0) + segundos;
  dados.dias[chave] = dia;
  salvarDados();
  atualizarStats();
}

/* Dias seguidos estudando (nao zera enquanto o dia de hoje nao acabar) */
function sequencia() {
  var n = 0;
  var d = new Date();
  if (segundosDoDia(chaveDe(d)) === 0) { d.setDate(d.getDate() - 1); }
  while (n < 3650 && segundosDoDia(chaveDe(d)) > 0) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

var NIVEIS = ['Aprendiz', 'Estudante', 'Focado', 'Determinado', 'Mestre', 'Lenda'];
function calcularNivel() {
  var xp = calcularXP().total;
  var nivel = Math.floor(xp / 120);
  return { numero: nivel + 1, nome: NIVEIS[Math.min(nivel, NIVEIS.length - 1)], xp: xp % 120 };
}

var CONQUISTAS = [
  { id: 'primeiro', nome: 'Primeiro foco', desc: 'Registre seu primeiro tempo de estudo.', ok: function () { return totalSegundos() > 0; } },
  { id: 'hora', nome: 'Uma hora de foco', desc: 'Some 60 minutos de estudo.', ok: function () { return totalSegundos() >= 3600; } },
  { id: 'pomodoros', nome: 'Pomodoro em dobro', desc: 'Complete 2 ciclos de Pomodoro.', ok: function () { return (dados.sessoes || 0) >= 2; } },
  { id: 'metas', nome: 'Metas na mão', desc: 'Conclua 5 metas.', ok: function () { return (dados.metasFeitas || 0) >= 5; } },
  { id: 'sequencia', nome: 'Três dias seguidos', desc: 'Estude 3 dias em sequência.', ok: function () { return sequencia() >= 3; } },
  { id: 'dia', nome: 'Meta do dia', desc: 'Bata a meta diária de foco.', ok: function () { return minutosHoje() >= (dados.metaDia || 120); } }
];

function conferirConquistas(avisar) {
  var novas = [];
  for (var c = 0; c < CONQUISTAS.length; c++) {
    if (dados.conquistas.indexOf(CONQUISTAS[c].id) < 0 && CONQUISTAS[c].ok()) {
      dados.conquistas.push(CONQUISTAS[c].id);
      novas.push(CONQUISTAS[c].nome);
    }
  }
  if (novas.length) {
    salvarDados();
    if (avisar) {
      setTimeout(function () { mostrarAviso('Conquista desbloqueada: ' + novas[0]); }, 2400);
    }
  }
}

function desenharConquistas() {
  var lista = document.getElementById('conquistas-lista');
  lista.innerHTML = '';
  var ativas = 0;
  for (var c = 0; c < CONQUISTAS.length; c++) {
    var ligada = dados.conquistas.indexOf(CONQUISTAS[c].id) >= 0;
    if (ligada) { ativas++; }
    var li = document.createElement('li');
    li.className = 'conquista' + (ligada ? ' on' : '');
    var selo = document.createElement('div');
    selo.className = 'selo';
    selo.textContent = ligada ? '✓' : '•';
    var info = document.createElement('div');
    var nome = document.createElement('strong');
    nome.textContent = CONQUISTAS[c].nome;
    var desc = document.createElement('span');
    desc.className = 'desc';
    desc.textContent = CONQUISTAS[c].desc;
    info.appendChild(nome);
    info.appendChild(desc);
    li.appendChild(selo);
    li.appendChild(info);
    lista.appendChild(li);
  }
  document.getElementById('conq-texto').textContent = ativas + ' de ' + CONQUISTAS.length + ' desbloqueadas';
}

/* ---------- Metas de hoje ---------- */
var metas = null;
try { metas = JSON.parse(localStorage.getItem('apolo-metas')); } catch (e) {}
if (!metas) {
  metas = [
    { t: 'Fazer 1 ciclo de Pomodoro', f: false },
    { t: 'Revisar uma matéria por 30 minutos', f: false },
    { t: 'Ler 10 páginas', f: false }
  ];
}
function salvarMetas() {
  try { localStorage.setItem('apolo-metas', JSON.stringify(metas)); } catch (e) {}
}

function desenharMetas() {
  var lista = document.getElementById('metas-lista');
  lista.innerHTML = '';
  for (var k = 0; k < metas.length; k++) {
    (function (idx) {
      var li = document.createElement('li');
      if (metas[idx].f) { li.className = 'feita'; }
      var caixa = document.createElement('button');
      caixa.type = 'button';
      caixa.className = 'caixa';
      caixa.setAttribute('aria-label', 'Marcar meta como feita');
      caixa.addEventListener('click', function () {
        metas[idx].f = !metas[idx].f;
        dados.metasFeitas = Math.max(0, (dados.metasFeitas || 0) + (metas[idx].f ? 1 : -1));
        salvarDados();
        salvarMetas();
        desenharMetas();
      });
      var texto = document.createElement('span');
      texto.textContent = metas[idx].t;
      var remover = document.createElement('button');
      remover.type = 'button';
      remover.className = 'remover';
      remover.textContent = '×';
      remover.setAttribute('aria-label', 'Remover meta');
      remover.addEventListener('click', function () {
        metas.splice(idx, 1);
        salvarMetas();
        desenharMetas();
      });
      li.appendChild(caixa);
      li.appendChild(texto);
      li.appendChild(remover);
      lista.appendChild(li);
    })(k);
  }
  var feitas = metas.filter(function (m) { return m.f; }).length;
  var total = metas.length;
  document.getElementById('metas-texto').textContent = feitas + ' de ' + total + ' concluídas';
  document.getElementById('metas-barra').style.width = (total ? Math.round(feitas / total * 100) : 0) + '%';
  atualizarStats();
}

document.getElementById('form-meta').addEventListener('submit', function (e) {
  e.preventDefault();
  var campo = document.getElementById('nova-meta');
  var texto = campo.value.trim();
  if (texto === '') { return; }
  metas.push({ t: texto, f: false });
  campo.value = '';
  salvarMetas();
  desenharMetas();
});

/* ---------- Materias ---------- */
function desenharSelectMateria() {
  var sel = document.getElementById('materia-select');
  sel.innerHTML = '';
  for (var m = 0; m < dados.materias.length; m++) {
    var op = document.createElement('option');
    op.value = dados.materias[m];
    op.textContent = dados.materias[m];
    if (dados.materias[m] === dados.materiaAtual) { op.selected = true; }
    sel.appendChild(op);
  }
  document.getElementById('cron-materia').textContent = 'Matéria: ' + dados.materiaAtual;
  document.getElementById('meta-dia-select').value = String(dados.metaDia || 120);
}

document.getElementById('materia-select').addEventListener('change', function () {
  dados.materiaAtual = this.value;
  salvarDados();
  desenharSelectMateria();
});

document.getElementById('form-materia').addEventListener('submit', function (e) {
  e.preventDefault();
  var campo = document.getElementById('nova-materia');
  var texto = campo.value.trim();
  if (texto === '') { return; }
  var existente = null;
  for (var m = 0; m < dados.materias.length; m++) {
    if (dados.materias[m].toLowerCase() === texto.toLowerCase()) { existente = dados.materias[m]; }
  }
  if (!existente) { dados.materias.push(texto); existente = texto; }
  dados.materiaAtual = existente;
  campo.value = '';
  salvarDados();
  desenharSelectMateria();
});

document.getElementById('meta-dia-select').addEventListener('change', function () {
  dados.metaDia = parseInt(this.value, 10) || 120;
  salvarDados();
  atualizarStats();
});

/* Tempo por materia nos ultimos 7 dias */
function desenharMaterias() {
  var lista = document.getElementById('materias-lista');
  lista.innerHTML = '';
  var totais = {};
  var hoje = new Date();
  for (var q = 0; q < 7; q++) {
    var dia = new Date(hoje.getTime());
    dia.setDate(hoje.getDate() - q);
    var reg = dados.dias[chaveDe(dia)];
    if (reg && reg.mats) {
      for (var nome in reg.mats) { totais[nome] = (totais[nome] || 0) + reg.mats[nome]; }
    }
  }
  var nomes = Object.keys(totais).sort(function (a, b) { return totais[b] - totais[a]; });
  if (!nomes.length) {
    var vazio = document.createElement('li');
    vazio.className = 'vazio';
    vazio.textContent = 'Estude com o Pomodoro ou o cronômetro e suas matérias aparecem aqui.';
    lista.appendChild(vazio);
    return;
  }
  var maior = totais[nomes[0]];
  for (var n = 0; n < nomes.length; n++) {
    var li = document.createElement('li');
    var topo = document.createElement('div');
    topo.className = 'mat-topo';
    var rotulo = document.createElement('span');
    rotulo.textContent = nomes[n];
    var minutos = document.createElement('strong');
    minutos.textContent = Math.round(totais[nomes[n]] / 60) + ' min';
    topo.appendChild(rotulo);
    topo.appendChild(minutos);
    var fundo = document.createElement('div');
    fundo.className = 'mat-barra';
    var cheio = document.createElement('div');
    cheio.style.width = Math.round(totais[nomes[n]] / maior * 100) + '%';
    fundo.appendChild(cheio);
    li.appendChild(topo);
    li.appendChild(fundo);
    lista.appendChild(li);
  }
}

/* ---------- Pomodoro ---------- */
var POMO = { foco: 25 * 60, pausa: 5 * 60, longa: 15 * 60, teste: 10 };
var pomoModo = 'foco';
var pomoRestante = POMO.foco;
var pomoRelogio = null;
var pomoFim = 0;
var pomoCiclos = 0;

function formatar(s) {
  var m = Math.floor(s / 60);
  var r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function desenharPomodoro() {
  document.getElementById('pomo-tempo').textContent = formatar(pomoRestante);
  var anel = document.getElementById('pomo-anel');
  anel.style.strokeDasharray = CIRC;
  anel.style.strokeDashoffset = CIRC * (1 - pomoRestante / POMO[pomoModo]);
  document.getElementById('pomo-ciclos').textContent = pomoCiclos;
  document.getElementById('pomo-iniciar').textContent = pomoRelogio ? 'Pausar' : 'Iniciar';
  var abas = document.querySelectorAll('.pomo-aba');
  for (var a = 0; a < abas.length; a++) {
    abas[a].classList.toggle('ativa', abas[a].getAttribute('data-modo') === pomoModo);
  }
  document.title = pomoRelogio ? formatar(pomoRestante) + ' - Apolo Study' : 'Apolo Study';
}

function pararPomodoro() {
  if (pomoRelogio) { clearInterval(pomoRelogio); pomoRelogio = null; }
  document.title = 'Apolo Study';
}

function escolherModo(modo) {
  pararPomodoro();
  pomoModo = modo;
  pomoRestante = POMO[modo];
  desenharPomodoro();
}

function apitar() {
  try {
    var Audio2 = window.AudioContext || window.webkitAudioContext;
    var ctx = new Audio2();
    var osc = ctx.createOscillator();
    var ganho = ctx.createGain();
    osc.connect(ganho);
    ganho.connect(ctx.destination);
    osc.frequency.value = 880;
    ganho.gain.value = 0.15;
    osc.start();
    setTimeout(function () { osc.stop(); ctx.close(); }, 450);
  } catch (e) {}
}

function terminarPomodoro() {
  pararPomodoro();
  apitar();
  var proximo = 'foco';
  if (pomoModo === 'foco') {
    pomoCiclos++;
    dados.sessoes = (dados.sessoes || 0) + 1;
    registrarFoco(25 * 60);
    proximo = (pomoCiclos % 4 === 0) ? 'longa' : 'pausa';
    mostrarAviso('Foco concluído! Hora da pausa.');
  } else if (pomoModo === 'teste') {
    mostrarAviso('Teste concluído! O alarme está funcionando.');
  } else {
    mostrarAviso('Pausa concluída! Bora voltar ao foco.');
  }
  escolherModo(proximo);
}

function alternarPomodoro() {
  if (pomoRelogio) {
    pararPomodoro();
    desenharPomodoro();
    return;
  }
  pomoFim = Date.now() + pomoRestante * 1000;
  pomoRelogio = setInterval(function () {
    pomoRestante = Math.max(0, Math.round((pomoFim - Date.now()) / 1000));
    if (pomoRestante <= 0) { terminarPomodoro(); } else { desenharPomodoro(); }
  }, 500);
  desenharPomodoro();
}

var abasPomo = document.querySelectorAll('.pomo-aba');
for (var p = 0; p < abasPomo.length; p++) {
  abasPomo[p].addEventListener('click', function () {
    escolherModo(this.getAttribute('data-modo'));
  });
}
document.getElementById('pomo-iniciar').addEventListener('click', alternarPomodoro);
document.getElementById('pomo-zerar').addEventListener('click', function () { escolherModo(pomoModo); });

/* ---------- Cronometro de estudo ---------- */
var cronMs = 0;
var cronInicio = 0;
var cronRelogio = null;
var cronVoltas = [];

function cronAgora() {
  return cronMs + (cronRelogio ? Date.now() - cronInicio : 0);
}

function formatarLongo(ms) {
  var s = Math.floor(ms / 1000);
  var h = Math.floor(s / 3600);
  var m = Math.floor((s % 3600) / 60);
  var r = s % 60;
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function desenharCron() {
  document.getElementById('cron-tempo').textContent = formatarLongo(cronAgora());
  document.getElementById('cron-iniciar').textContent = cronRelogio ? 'Pausar' : (cronAgora() > 0 ? 'Continuar' : 'Iniciar');
  var lista = document.getElementById('cron-voltas');
  lista.innerHTML = '';
  for (var v = Math.max(0, cronVoltas.length - 4); v < cronVoltas.length; v++) {
    var li = document.createElement('li');
    li.textContent = 'Volta ' + (v + 1) + ': ' + formatarLongo(cronVoltas[v]);
    lista.appendChild(li);
  }
}

function pararCron() {
  if (cronRelogio) {
    cronMs += Date.now() - cronInicio;
    clearInterval(cronRelogio);
    cronRelogio = null;
  }
}

function alternarCron() {
  if (cronRelogio) {
    pararCron();
  } else {
    cronInicio = Date.now();
    cronRelogio = setInterval(desenharCron, 250);
  }
  desenharCron();
}

function voltaCron() {
  if (cronAgora() < 1000) { return; }
  cronVoltas.push(cronAgora());
  desenharCron();
}

function zerarCron() {
  pararCron();
  cronMs = 0;
  cronVoltas = [];
  desenharCron();
}

function salvarCron() {
  pararCron();
  var seg = Math.floor(cronMs / 1000);
  if (seg < 1) {
    mostrarAviso('O cronômetro está zerado.');
    desenharCron();
    return;
  }
  var materia = dados.materiaAtual;
  registrarFoco(seg);
  mostrarAviso('Salvo: ' + (seg < 60 ? seg + ' s' : Math.round(seg / 60) + ' min') + ' de ' + materia);
  zerarCron();
}

document.getElementById('cron-iniciar').addEventListener('click', alternarCron);
document.getElementById('cron-volta').addEventListener('click', voltaCron);
document.getElementById('cron-salvar').addEventListener('click', salvarCron);
document.getElementById('cron-zerar').addEventListener('click', zerarCron);

/* ---------- Estatisticas e grafico da semana ---------- */
function atualizarStats() {
  var feitas = metas.filter(function (m) { return m.f; }).length;
  var nv = calcularNivel();
  var meta = dados.metaDia || 120;
  var min = minutosHoje();
  document.getElementById('stat-foco').textContent = min + ' min';
  document.getElementById('stat-streak').textContent = sequencia();
  document.getElementById('stat-nivel').textContent = 'Nível ' + nv.numero;
  document.getElementById('stat-nivel-nome').textContent = nv.nome + ' · ' + nv.xp + '/120 XP';
  document.getElementById('stat-metas').textContent = feitas + '/' + metas.length;
  var anel = document.getElementById('meta-anel');
  anel.style.strokeDasharray = CIRC;
  anel.style.strokeDashoffset = CIRC * (1 - Math.min(1, min / meta));
  document.getElementById('meta-dia-min').textContent = min;
  document.getElementById('meta-dia-sub').textContent = 'de ' + meta + ' min hoje';
  conferirConquistas(true);
  desenharConquistas();
  desenharSemana();
  desenharMaterias();
  atualizarModos();
}

function desenharSemana() {
  var nomes = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  var hoje = (new Date().getDay() + 6) % 7;
  var segunda = new Date();
  segunda.setDate(segunda.getDate() - hoje);
  var mins = [];
  var maior = Math.max(dados.metaDia || 120, 30);
  for (var q = 0; q < 7; q++) {
    var dia = new Date(segunda.getTime());
    dia.setDate(segunda.getDate() + q);
    var m = Math.round(segundosDoDia(chaveDe(dia)) / 60);
    mins.push(m);
    if (m > maior) { maior = m; }
  }
  var caixa = document.getElementById('semana-barras');
  caixa.innerHTML = '';
  for (var d = 0; d < 7; d++) {
    var col = document.createElement('div');
    col.className = 'coluna' + (d === hoje ? ' hoje' : '');
    col.title = mins[d] + ' min';
    var barra = document.createElement('div');
    barra.className = 'barra';
    barra.style.height = 'calc((100% - 24px) * ' + (mins[d] / maior) + ')';
    var rotulo = document.createElement('span');
    rotulo.textContent = nomes[d];
    col.appendChild(barra);
    col.appendChild(rotulo);
    caixa.appendChild(col);
  }
}

/* ---------- Telas do painel (uma de cada vez) ---------- */
var VIEWS = ['inicio', 'estudar', 'metas', 'progresso', 'comunidade', 'notas'];
var NOMES_VIEWS = { inicio: 'Início', estudar: 'Estudar', metas: 'Metas', progresso: 'Progresso', comunidade: 'Comunidade', notas: 'Notas' };
var SELETORES_VIEW = {
  inicio: ['.modo-faixa', '#sec-inicio', '.stats', '#card-modos', '#card-xp'],
  estudar: ['#sec-estudar', '.materia-barra', '#card-pomodoro', '#card-cronometro', '#card-desafio', '#card-sala', '#card-dicas'],
  metas: ['#sec-metas', '#card-metas', '#card-cronograma'],
  progresso: ['#sec-progresso', '#card-semana', '#card-materias', '#card-conquistas'],
  comunidade: ['#sec-comunidade', '#card-match', '#card-ranking', '#card-comunidade', '#card-ideias'],
  notas: ['#view-notas']
};
var viewAtual = 'inicio';

/* Marca cada pedaco do painel com a tela a que ele pertence */
function marcarViews() {
  for (var nome in SELETORES_VIEW) {
    var lista = SELETORES_VIEW[nome];
    for (var s = 0; s < lista.length; s++) {
      var el = document.querySelector(lista[s]);
      if (el) { el.setAttribute('data-view', nome); }
    }
  }
}

/* Mostra so a tela escolhida */
function mostrarView(nome) {
  if (!NOMES_VIEWS[nome]) { nome = 'inicio'; }
  viewAtual = nome;
  var todos = document.querySelectorAll('#painel [data-view]');
  for (var k = 0; k < todos.length; k++) {
    todos[k].classList.toggle('oculto', todos[k].getAttribute('data-view') !== nome);
  }
  var botoesJanela = document.querySelectorAll('.mj-nav');
  for (var b = 0; b < botoesJanela.length; b++) {
    botoesJanela[b].classList.toggle('ativa', botoesJanela[b].getAttribute('data-nav') === nome);
  }
  telaPainel.scrollTop = 0;
  if (nome === 'notas') { montarNotas(); }
}

/* Troca de tela por clique do usuario: entra no historico, para a setinha de voltar funcionar */
function irView(nome) {
  if (!NOMES_VIEWS[nome]) { nome = 'inicio'; }
  if (nome === viewAtual) { telaPainel.scrollTop = 0; return; }
  var n = (history.state && history.state.tela === 'painel' && history.state.n) || 0;
  try { history.pushState({ tela: 'painel', extra: nome, n: n + 1 }, '', '#painel'); } catch (e) {}
  mostrarView(nome);
}

/* Sai do painel e volta para o site, pulando todas as telas do painel no historico */
function sairDoPainel() {
  var n = (history.state && history.state.tela === 'painel' && history.state.n) || 0;
  history.go(-(n + 1));
  setTimeout(function () {
    if (telaAtual === 'painel') { aplicarTela(null); }
  }, 400);
}

function irParaSecao(id) {
  irView(id.replace('sec-', ''));
}

document.getElementById('atalho-foco').addEventListener('click', function () {
  irParaSecao('sec-estudar');
  if (!pomoRelogio) { escolherModo('foco'); alternarPomodoro(); }
});
document.getElementById('atalho-cron').addEventListener('click', function () {
  irParaSecao('sec-estudar');
  if (!cronRelogio) { alternarCron(); }
});
document.getElementById('atalho-metas').addEventListener('click', function () {
  irParaSecao('sec-metas');
});



/* ---------- Modos: Apolo (dia, foco) e Artemis (noite, comunidade) ---------- */
function criarCard(id, classe, titulo, nota) {
  var card = document.createElement('div');
  card.className = 'pcard ' + classe;
  card.id = id;
  var h = document.createElement('h3');
  h.textContent = titulo;
  var p = document.createElement('p');
  p.className = 'nota';
  p.textContent = nota;
  card.appendChild(h);
  card.appendChild(p);
  return card;
}

var gradePainel = document.querySelector('.painel-grid');

/* Faixa que mostra em qual modo voce esta */
(function () {
  var faixa = document.createElement('p');
  faixa.className = 'modo-faixa';
  var a = document.createElement('span');
  a.className = 'so-apolo';
  a.textContent = 'Modo Apolo: dia, foco e produtividade. Troque para o Modo Artemis e veja a noite, a calma e a comunidade.';
  var b = document.createElement('span');
  b.className = 'so-artemis';
  b.textContent = 'Modo Artemis: noite, calma e comunidade. Troque para o Modo Apolo e volte ao foco total.';
  faixa.appendChild(a);
  faixa.appendChild(b);
  document.querySelector('.painel-corpo').insertBefore(faixa, document.getElementById('sec-inicio'));
})();

/* So no Modo Apolo: desafio do dia */
(function () {
  var card = criarCard('card-desafio', 'so-apolo', 'Desafio do Apolo', 'Meta rápida de hoje: 50 minutos de foco.');
  var fundo = document.createElement('div');
  fundo.className = 'metas-barra-fundo';
  var barra = document.createElement('div');
  barra.id = 'desafio-barra';
  fundo.appendChild(barra);
  var texto = document.createElement('p');
  texto.className = 'desafio-texto';
  texto.id = 'desafio-texto';
  card.appendChild(fundo);
  card.appendChild(texto);
  gradePainel.insertBefore(card, document.getElementById('card-dicas'));
})();

/* So no Modo Artemis: sala de foco em dupla (exemplo) */
var salaAtiva = false;
(function () {
  var card = criarCard('card-sala', 'so-artemis', 'Sala de foco em dupla', 'Exemplo: estude ao lado de um parceiro, com o mesmo Pomodoro.');
  var linha = document.createElement('div');
  linha.className = 'parceiro';
  var av = document.createElement('div');
  av.className = 'avatar';
  av.textContent = 'M';
  var info = document.createElement('div');
  var nome = document.createElement('strong');
  nome.textContent = 'Marina (exemplo)';
  var estado = document.createElement('span');
  estado.textContent = 'Esperando você na sala';
  info.appendChild(nome);
  info.appendChild(estado);
  linha.appendChild(av);
  linha.appendChild(info);
  var entrar = document.createElement('button');
  entrar.type = 'button';
  entrar.className = 'atalho principal';
  entrar.textContent = 'Entrar na sala';
  entrar.addEventListener('click', function () {
    salaAtiva = !salaAtiva;
    if (salaAtiva) {
      estado.textContent = 'Estudando com você (exemplo)';
      entrar.textContent = 'Sair da sala';
      if (!pomoRelogio) { escolherModo('foco'); alternarPomodoro(); }
      mostrarAviso('Você entrou na sala de exemplo. Bons estudos!');
    } else {
      estado.textContent = 'Esperando você na sala';
      entrar.textContent = 'Entrar na sala';
    }
  });
  card.appendChild(linha);
  card.appendChild(entrar);
  gradePainel.insertBefore(card, document.getElementById('card-dicas'));
})();

/* So no Modo Artemis: match de parceiros (exemplo) */
var PERFIS = [
  { nome: 'Marina', info: 'Biologia · 18 a 24 anos', compat: 92 },
  { nome: 'Lucas', info: 'Matemática · 18 a 24 anos', compat: 88 },
  { nome: 'Beatriz', info: 'Redação · 18 a 24 anos', compat: 85 },
  { nome: 'Rafael', info: 'História · 18 a 24 anos', compat: 81 },
  { nome: 'Camila', info: 'Português · 18 a 24 anos', compat: 79 }
];
var perfilAtual = 0;
(function () {
  var card = criarCard('card-match', 'so-artemis', 'Match de parceiros', 'Exemplo: perfis de mentira, só pra você ver como vai ser.');
  var linha = document.createElement('div');
  linha.className = 'parceiro';
  var av = document.createElement('div');
  av.className = 'avatar';
  av.id = 'perfil-avatar';
  var info = document.createElement('div');
  var nome = document.createElement('strong');
  nome.id = 'perfil-nome';
  var detalhe = document.createElement('span');
  detalhe.id = 'perfil-info';
  info.appendChild(nome);
  info.appendChild(detalhe);
  linha.appendChild(av);
  linha.appendChild(info);
  var botoes = document.createElement('div');
  botoes.className = 'perfil-botoes';
  var passar = document.createElement('button');
  passar.type = 'button';
  passar.className = 'atalho';
  passar.textContent = 'Passar';
  var combinar = document.createElement('button');
  combinar.type = 'button';
  combinar.className = 'atalho principal';
  combinar.textContent = 'Combinar';
  passar.addEventListener('click', function () {
    perfilAtual++;
    desenharPerfil();
  });
  combinar.addEventListener('click', function () {
    mostrarAviso('Combinado! Você e ' + PERFIS[perfilAtual % PERFIS.length].nome + ' vão estudar juntos quando a comunidade abrir.');
    perfilAtual++;
    desenharPerfil();
  });
  botoes.appendChild(passar);
  botoes.appendChild(combinar);
  card.appendChild(linha);
  card.appendChild(botoes);
  gradePainel.insertBefore(card, document.getElementById('card-comunidade'));
  desenharPerfil();
})();

function desenharPerfil() {
  var p = PERFIS[perfilAtual % PERFIS.length];
  document.getElementById('perfil-avatar').textContent = p.nome.charAt(0);
  document.getElementById('perfil-nome').textContent = p.nome + ' · ' + p.compat + '% de afinidade';
  document.getElementById('perfil-info').textContent = p.info;
}

/* So no Modo Artemis: ranking da semana (so a sua linha e real) */
var RANK_EXEMPLO = [
  { nome: 'Marina', min: 540 },
  { nome: 'Lucas', min: 420 },
  { nome: 'Beatriz', min: 360 },
  { nome: 'Rafael', min: 240 },
  { nome: 'Camila', min: 180 }
];
(function () {
  var card = criarCard('card-ranking', 'so-artemis', 'Ranking da semana', 'Exemplo: só a sua linha usa dados reais.');
  var lista = document.createElement('ol');
  lista.className = 'ranking';
  lista.id = 'ranking-lista';
  card.appendChild(lista);
  gradePainel.insertBefore(card, document.getElementById('card-comunidade'));
})();

function minutosDaSemana() {
  var hoje = (new Date().getDay() + 6) % 7;
  var segunda = new Date();
  segunda.setDate(segunda.getDate() - hoje);
  var soma = 0;
  for (var q = 0; q < 7; q++) {
    var dia = new Date(segunda.getTime());
    dia.setDate(segunda.getDate() + q);
    soma += segundosDoDia(chaveDe(dia));
  }
  return Math.round(soma / 60);
}

function desenharRanking() {
  var lista = document.getElementById('ranking-lista');
  lista.innerHTML = '';
  var linhas = RANK_EXEMPLO.slice();
  linhas.push({ nome: 'Você', min: minutosDaSemana(), voce: true });
  linhas.sort(function (a, b) { return b.min - a.min; });
  var maior = Math.max(linhas[0].min, 1);
  for (var r = 0; r < linhas.length; r++) {
    var li = document.createElement('li');
    if (linhas[r].voce) { li.className = 'voce'; }
    var pos = document.createElement('span');
    pos.className = 'pos';
    pos.textContent = (r + 1) + 'º';
    var nome = document.createElement('span');
    nome.textContent = linhas[r].nome;
    var barra = document.createElement('div');
    barra.className = 'rank-barra';
    var cheio = document.createElement('div');
    cheio.style.width = Math.round(linhas[r].min / maior * 100) + '%';
    barra.appendChild(cheio);
    var valor = document.createElement('span');
    valor.className = 'rank-min';
    valor.textContent = linhas[r].min + ' min';
    li.appendChild(pos);
    li.appendChild(nome);
    li.appendChild(barra);
    li.appendChild(valor);
    lista.appendChild(li);
  }
}

/* Atualiza o que depende do tempo estudado */
function atualizarModos() {
  var min = minutosHoje();
  var alvo = 50;
  document.getElementById('desafio-texto').textContent = min >= alvo
    ? 'Desafio concluído! Você brilhou como o sol hoje.'
    : min + ' de ' + alvo + ' minutos de foco';
  document.getElementById('desafio-barra').style.width = Math.min(100, Math.round(min / alvo * 100)) + '%';
  desenharRanking();
  desenharXP();
}

/* Texto dos dois modos (tela Saiba mais e Início do painel) */
(function () {
  var texto = [
    '<h3 class="historia-titulo">Modo Apolo e Modo Artemis</h3>',
    '<p class="historia-sub">Dois jeitos de estudar. Troque quando quiser pela bolinha do menu.</p>',
    '<div class="historia-pares">',
    '<div class="par apolo"><h4>Apolo (dia)</h4><p>Visual claro, para foco e produtividade.</p><ul><li>Desafio de 50 minutos de foco por dia</li><li>Metas, Pomodoro, cronômetro e XP</li></ul></div>',
    '<div class="par artemis"><h4>Artemis (noite)</h4><p>Visual escuro, para calma e companhia.</p><ul><li>Sala de foco em dupla</li><li>Match de parceiros</li><li>Ranking da semana</li></ul><span>Chegam com a comunidade. Hoje são exemplos.</span></div>',
    '</div>',
    '<p>Notas, metas e progresso funcionam nos dois modos.</p>'
  ].join('');
  var sec = document.createElement('div');
  sec.className = 'historia';
  sec.innerHTML = texto;
  var rodape = document.querySelector('.como-rodape');
  rodape.parentNode.insertBefore(sec, rodape);
  var card = document.createElement('div');
  card.className = 'pcard historia';
  card.id = 'card-modos';
  card.innerHTML = texto;
  gradePainel.insertBefore(card, document.getElementById('sec-estudar'));
})();
    
    

/* ---------- Como funciona o nivel (XP) ---------- */
function calcularXP() {
  var minutos = Math.round(totalSegundos() / 60);
  var metasXp = (dados.metasFeitas || 0) * 10;
  var materiasXp = 0;
  for (var chave in dados.dias) {
    var mats = dados.dias[chave].mats || {};
    for (var nome in mats) {
      if (mats[nome] > 0) { materiasXp += 5; }
    }
  }
  return { minutos: minutos, metas: metasXp, materias: materiasXp, total: minutos + metasXp + materiasXp };
}

(function () {
  var card = criarCard('card-xp', '', 'Como você sobe de nível', 'Todo estudo vira XP. A cada 120 XP você sobe um nível.');
  var fundo = document.createElement('div');
  fundo.className = 'metas-barra-fundo';
  var barra = document.createElement('div');
  barra.id = 'xp-barra';
  fundo.appendChild(barra);
  var resumo = document.createElement('p');
  resumo.className = 'xp-resumo';
  resumo.id = 'xp-resumo';
  var regras = document.createElement('ul');
  regras.className = 'xp-regras';
  regras.innerHTML = [
    '<li><strong>1 XP por minuto de estudo</strong>No Pomodoro ou no cronômetro, em qualquer matéria.</li>',
    '<li><strong>+10 XP por meta concluída</strong>Marque as metas de hoje como feitas.</li>',
    '<li><strong>+5 XP por matéria diferente</strong>Cada matéria que você estuda no dia dá um bônus. Variar rende mais.</li>'
  ].join('');
  var niveis = document.createElement('p');
  niveis.className = 'xp-niveis';
  niveis.textContent = 'Níveis: ' + NIVEIS.join(' > ') + '.';
  card.appendChild(fundo);
  card.appendChild(resumo);
  card.appendChild(regras);
  card.appendChild(niveis);
  gradePainel.insertBefore(card, document.getElementById('sec-estudar'));
})();

function desenharXP() {
  var xp = calcularXP();
  var nv = calcularNivel();
  document.getElementById('xp-barra').style.width = Math.round(nv.xp / 120 * 100) + '%';
  document.getElementById('xp-resumo').textContent = 'Nível ' + nv.numero + ' · ' + nv.nome + ' · ' + nv.xp + ' de 120 XP para o próximo. Total: ' + xp.total + ' XP (' + xp.minutos + ' de foco, ' + xp.metas + ' de metas, ' + xp.materias + ' de matérias).';
}

/* ---------- Notas (bloco de notas com formatacao e imagens) ---------- */
var notas = [];
try { notas = JSON.parse(localStorage.getItem('apolo-notas')) || []; } catch (e) { notas = []; }
var notaAtualId = null;
var notaTimer = null;

var CORES_NOTA = ['padrao', 'amarelo', 'laranja', 'rosa', 'verde', 'azul', 'roxo', 'cinza'];
var NOMES_COR = { padrao: 'Padrão', amarelo: 'Amarelo', laranja: 'Laranja', rosa: 'Rosa', verde: 'Verde', azul: 'Azul', roxo: 'Roxo', cinza: 'Cinza' };
var TAGS_OK = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, P: 1, DIV: 1, H3: 1, UL: 1, OL: 1, LI: 1, IMG: 1, SPAN: 1 };
var notaFiltro = '';
var notaBusca = '';
var rapidaCor = 'padrao';
var rapidaPostit = false;
var rapidaImagens = [];

/* Notas antigas ganham os campos novos */
for (var nn = 0; nn < notas.length; nn++) {
  if (!notas[nn].cor) { notas[nn].cor = 'padrao'; }
  if (!notas[nn].tipo) { notas[nn].tipo = 'normal'; }
  notas[nn].fixada = !!notas[nn].fixada;
}

/* Deixa so formatacao simples e imagens. Protege contra codigo estranho. */
function limparHtml(html) {
  var doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
  var todos = doc.body.querySelectorAll('*');
  for (var q = 0; q < todos.length; q++) {
    var el = todos[q];
    if (!el.parentNode) { continue; }
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') {
      el.parentNode.removeChild(el);
      continue;
    }
    if (!TAGS_OK[el.tagName]) {
      el.parentNode.replaceChild(doc.createTextNode(el.textContent), el);
      continue;
    }
    var attrs = el.attributes;
    for (var a = attrs.length - 1; a >= 0; a--) {
      var nomeAttr = attrs[a].name;
      var manter = (el.tagName === 'IMG' && nomeAttr === 'src' && attrs[a].value.indexOf('data:image/') === 0);
      if (!manter) { el.removeAttribute(nomeAttr); }
    }
    if (el.tagName === 'IMG' && !el.getAttribute('src')) { el.parentNode.removeChild(el); }
  }
  return doc.body.innerHTML;
}

function textoParaHtml(texto) {
  var div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML.replace(/\n/g, '<br>');
}

(function () {
  var view = document.createElement('div');
  view.id = 'view-notas';
  view.innerHTML = [
    '<div class="notas-topo">',
    '<h2 class="grad">Notas</h2>',
    '<input type="search" id="notas-busca" placeholder="Buscar nas notas..." aria-label="Buscar nas notas">',
    '</div>',
    '<div class="nota-rapida" id="nota-rapida">',
    '<input type="text" id="rapida-titulo" placeholder="Título" maxlength="80">',
    '<textarea id="rapida-texto" rows="1" placeholder="Escreva uma nota..."></textarea>',
    '<div id="rapida-previa"></div>',
    '<div class="rapida-barra">',
    '<div class="paleta" id="rapida-paleta"></div>',
    '<select id="rapida-materia" aria-label="Matéria da nota"></select>',
    '<button type="button" class="mini-botao" id="rapida-postit">Post-it</button>',
    '<button type="button" class="mini-botao" id="rapida-imagem">Imagem</button>',
    '<input type="file" id="rapida-arquivo" accept="image/*" hidden>',
    '<button type="button" class="atalho principal" id="rapida-salvar">Salvar</button>',
    '</div>',
    '</div>',
    '<div class="notas-filtros" id="notas-filtros"></div>',
    '<div class="notas-grade" id="notas-grade"></div>',
    '<div class="nota-modal" id="nota-modal" aria-hidden="true">',
    '<div class="nota-modal-caixa" id="nota-modal-caixa">',
    '<div class="modal-topo">',
    '<input type="text" id="nota-titulo" placeholder="Título" maxlength="80">',
    '<button type="button" class="mini-botao" id="nota-fixar">Fixar</button>',
    '<button type="button" class="mini-botao" id="nota-fechar" aria-label="Fechar">&times;</button>',
    '</div>',
    '<div class="ferramentas">',
    '<button type="button" data-cmd="bold" title="Negrito"><b>B</b></button>',
    '<button type="button" data-cmd="italic" title="Itálico"><i>I</i></button>',
    '<button type="button" data-cmd="titulo" title="Título">Título</button>',
    '<button type="button" data-cmd="lista" title="Lista">Lista</button>',
    '<button type="button" data-cmd="imagem" title="Inserir imagem">Imagem</button>',
    '</div>',
    '<input type="file" id="nota-arquivo" accept="image/*" hidden>',
    '<div id="nota-texto" contenteditable="true" data-placeholder="Escreva aqui. Dá pra colar imagens também."></div>',
    '<div class="modal-rodape">',
    '<div class="paleta" id="nota-paleta"></div>',
    '<select id="nota-materia" aria-label="Matéria da nota"></select>',
    '<label class="check"><input type="checkbox" id="nota-postit"> Post-it</label>',
    '<span id="nota-status">Pronto</span>',
    '<button type="button" id="nota-apagar">Apagar</button>',
    '</div>',
    '</div>',
    '</div>'
  ].join('');
  document.querySelector('.painel-corpo').appendChild(view);

  /* Paletas de cores */
  criarPaleta(document.getElementById('rapida-paleta'), function (cor) { rapidaCor = cor; });
  criarPaleta(document.getElementById('nota-paleta'), function (cor) {
    var nota = notaPorId(notaAtualId);
    if (!nota) { return; }
    nota.cor = cor;
    aplicarCorModal(cor);
    guardarNota();
  });

  /* Caixa de nota rapida (como no Google Keep) */
  var caixa = document.getElementById('nota-rapida');
  var campoTexto = document.getElementById('rapida-texto');
  campoTexto.addEventListener('focus', function () { caixa.classList.add('aberta'); });
  campoTexto.addEventListener('input', function () {
    campoTexto.style.height = 'auto';
    campoTexto.style.height = Math.min(220, campoTexto.scrollHeight) + 'px';
  });
  document.getElementById('rapida-postit').addEventListener('click', function () {
    rapidaPostit = !rapidaPostit;
    this.classList.toggle('ativa', rapidaPostit);
  });
  document.getElementById('rapida-imagem').addEventListener('click', function () {
    document.getElementById('rapida-arquivo').click();
  });
  document.getElementById('rapida-arquivo').addEventListener('change', function () {
    if (this.files && this.files[0]) {
      lerImagem(this.files[0], function (url) {
        rapidaImagens.push(url);
        desenharPreviaRapida();
        caixa.classList.add('aberta');
      });
    }
    this.value = '';
  });
  document.getElementById('rapida-salvar').addEventListener('click', salvarRapida);
  document.addEventListener('mousedown', function (e) {
    if (caixa.classList.contains('aberta') && !caixa.contains(e.target)) { salvarRapida(); }
  });

  /* Busca */
  document.getElementById('notas-busca').addEventListener('input', function () {
    notaBusca = this.value.trim();
    desenharGradeNotas();
  });

  /* Janela de edicao da nota */
  document.getElementById('nota-fechar').addEventListener('click', fecharModalNota);
  document.getElementById('nota-modal').addEventListener('click', function (e) {
    if (e.target === this) { fecharModalNota(); }
  });
  document.getElementById('nota-fixar').addEventListener('click', function () {
    var nota = notaPorId(notaAtualId);
    if (!nota) { return; }
    nota.fixada = !nota.fixada;
    atualizarBotaoFixar(nota);
    guardarNota();
  });
  document.getElementById('nota-postit').addEventListener('change', agendarSalvar);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && notaAtualId) { fecharModalNota(); }
  });
})();
    
    

function salvarNotas() {
  try {
    localStorage.setItem('apolo-notas', JSON.stringify(notas));
    return true;
  } catch (e) {
    mostrarAviso('Sem espaço para salvar. Tente remover imagens grandes.');
    return false;
  }
}

function notaPorId(id) {
  for (var n = 0; n < notas.length; n++) {
    if (notas[n].id === id) { return notas[n]; }
  }
  return null;
}

function dataCurta(ms) {
  var d = new Date(ms);
  return d.getDate() + '/' + (d.getMonth() + 1);
}

function desenharSelectNota(atual) {
  var sel = document.getElementById('nota-materia');
  sel.innerHTML = '';
  var opcoes = [''].concat(dados.materias);
  for (var o = 0; o < opcoes.length; o++) {
    var op = document.createElement('option');
    op.value = opcoes[o];
    op.textContent = opcoes[o] || 'Sem matéria';
    if (opcoes[o] === atual) { op.selected = true; }
    sel.appendChild(op);
  }
}

function classeCor(cor) {
  return cor && cor !== 'padrao' ? ' cor-' + cor : '';
}

function criarPaleta(recipiente, aoEscolher) {
  for (var c = 0; c < CORES_NOTA.length; c++) {
    (function (cor) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cor-bolinha cor-' + cor;
      b.title = NOMES_COR[cor];
      b.setAttribute('data-cor', cor);
      b.addEventListener('click', function () {
        marcarPaleta(recipiente, cor);
        aoEscolher(cor);
      });
      recipiente.appendChild(b);
    })(CORES_NOTA[c]);
  }
  marcarPaleta(recipiente, 'padrao');
}

function marcarPaleta(recipiente, cor) {
  var bolinhas = recipiente.querySelectorAll('.cor-bolinha');
  for (var k = 0; k < bolinhas.length; k++) {
    bolinhas[k].classList.toggle('ativa', bolinhas[k].getAttribute('data-cor') === cor);
  }
}

function aplicarCorModal(cor) {
  document.getElementById('nota-modal-caixa').className = 'nota-modal-caixa' + classeCor(cor);
}

function atualizarBotaoFixar(nota) {
  var b = document.getElementById('nota-fixar');
  b.textContent = nota.fixada ? 'Fixada' : 'Fixar';
  b.classList.toggle('ativa', nota.fixada);
}

/* Notas que aparecem, de acordo com a busca e o filtro de materia */
function notasVisiveis() {
  var termo = notaBusca.toLowerCase();
  var lista = notas.filter(function (n) {
    if (notaFiltro === '__sem') {
      if (n.materia) { return false; }
    } else if (notaFiltro && n.materia !== notaFiltro) {
      return false;
    }
    if (!termo) { return true; }
    var texto = ((n.titulo || '') + ' ' + (n.html || '').replace(/<[^>]*>/g, ' ')).toLowerCase();
    return texto.indexOf(termo) >= 0;
  });
  lista.sort(function (a, b) {
    if (a.fixada !== b.fixada) { return a.fixada ? -1 : 1; }
    return b.atualizado - a.atualizado;
  });
  return lista;
}

/* Inclinacao fixa de cada post-it */
function giroDaNota(id) {
  var soma = 0;
  for (var c = 0; c < id.length; c++) { soma += id.charCodeAt(c); }
  return ((soma % 7) - 3) * 0.7;
}

function criarCartaoNota(nota) {
  var card = document.createElement('div');
  card.className = 'nota-card' + classeCor(nota.cor) + (nota.tipo === 'postit' ? ' postit' : '') + (nota.fixada ? ' fixada' : '');
  card.style.setProperty('--giro', giroDaNota(nota.id) + 'deg');
  if (nota.titulo) {
    var titulo = document.createElement('h4');
    titulo.textContent = nota.titulo;
    card.appendChild(titulo);
  }
  var corpo = document.createElement('div');
  corpo.className = 'nota-corpo';
  corpo.innerHTML = limparHtml(nota.html || '');
  card.appendChild(corpo);
  var rodape = document.createElement('div');
  rodape.className = 'nota-rodape';
  var info = document.createElement('span');
  info.textContent = (nota.materia || 'Sem matéria') + ' · ' + dataCurta(nota.atualizado);
  var acoes = document.createElement('div');
  acoes.className = 'nota-acoes';
  var fixar = document.createElement('button');
  fixar.type = 'button';
  fixar.textContent = nota.fixada ? 'Desafixar' : 'Fixar';
  fixar.addEventListener('click', function (e) {
    e.stopPropagation();
    nota.fixada = !nota.fixada;
    salvarNotas();
    desenharGradeNotas();
  });
  var apagar = document.createElement('button');
  apagar.type = 'button';
  apagar.textContent = 'Excluir';
  apagar.addEventListener('click', function (e) {
    e.stopPropagation();
    excluirNota(nota.id);
  });
  acoes.appendChild(fixar);
  acoes.appendChild(apagar);
  rodape.appendChild(info);
  rodape.appendChild(acoes);
  card.appendChild(rodape);
  card.addEventListener('click', function () { abrirModalNota(nota.id); });
  return card;
}

function desenharGradeNotas() {
  var grade = document.getElementById('notas-grade');
  grade.innerHTML = '';
  var lista = notasVisiveis();
  if (!lista.length) {
    var vazio = document.createElement('p');
    vazio.className = 'notas-vazio';
    vazio.textContent = notas.length ? 'Nenhuma nota encontrada.' : 'Suas notas aparecem aqui. Escreva a primeira na caixa acima.';
    grade.appendChild(vazio);
    return;
  }
  for (var n = 0; n < lista.length; n++) { grade.appendChild(criarCartaoNota(lista[n])); }
}

function desenharFiltros() {
  var area = document.getElementById('notas-filtros');
  area.innerHTML = '';
  var opcoes = [{ valor: '', texto: 'Todas' }];
  for (var m = 0; m < dados.materias.length; m++) {
    (function (mat) {
      if (notas.some(function (n) { return n.materia === mat; })) { opcoes.push({ valor: mat, texto: mat }); }
    })(dados.materias[m]);
  }
  if (notas.some(function (n) { return !n.materia; })) { opcoes.push({ valor: '__sem', texto: 'Sem matéria' }); }
  if (!opcoes.some(function (o) { return o.valor === notaFiltro; })) { notaFiltro = ''; }
  for (var o = 0; o < opcoes.length; o++) {
    (function (op) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'mini-botao' + (op.valor === notaFiltro ? ' ativa' : '');
      chip.textContent = op.texto;
      chip.addEventListener('click', function () {
        notaFiltro = op.valor;
        desenharFiltros();
        desenharGradeNotas();
      });
      area.appendChild(chip);
    })(opcoes[o]);
  }
}

function excluirNota(id) {
  if (!window.confirm('Excluir esta nota?')) { return; }
  notas = notas.filter(function (n) { return n.id !== id; });
  salvarNotas();
  if (id === notaAtualId) {
    clearTimeout(notaTimer);
    notaAtualId = null;
    var modal = document.getElementById('nota-modal');
    modal.classList.remove('aberta');
    modal.setAttribute('aria-hidden', 'true');
  }
  desenharFiltros();
  desenharGradeNotas();
}

function abrirModalNota(id) {
  var nota = notaPorId(id);
  if (!nota) { return; }
  notaAtualId = id;
  document.getElementById('nota-titulo').value = nota.titulo || '';
  document.getElementById('nota-texto').innerHTML = limparHtml(nota.html || '');
  desenharSelectNota(nota.materia);
  document.getElementById('nota-postit').checked = nota.tipo === 'postit';
  marcarPaleta(document.getElementById('nota-paleta'), nota.cor);
  aplicarCorModal(nota.cor);
  atualizarBotaoFixar(nota);
  document.getElementById('nota-status').textContent = 'Pronto';
  var modal = document.getElementById('nota-modal');
  modal.classList.add('aberta');
  modal.setAttribute('aria-hidden', 'false');
}

function fecharModalNota() {
  if (!notaAtualId) { return; }
  clearTimeout(notaTimer);
  guardarNota();
  var nota = notaPorId(notaAtualId);
  if (nota && !nota.titulo.trim() && !nota.html.replace(/<(?!img)[^>]*>/g, '').trim()) {
    notas = notas.filter(function (n) { return n.id !== nota.id; });
    salvarNotas();
  }
  notaAtualId = null;
  var modal = document.getElementById('nota-modal');
  modal.classList.remove('aberta');
  modal.setAttribute('aria-hidden', 'true');
  desenharFiltros();
  desenharGradeNotas();
}



function guardarNota() {
  var nota = notaPorId(notaAtualId);
  if (!nota) { return; }
  nota.titulo = document.getElementById('nota-titulo').value;
  nota.materia = document.getElementById('nota-materia').value;
  nota.html = limparHtml(document.getElementById('nota-texto').innerHTML);
  nota.tipo = document.getElementById('nota-postit').checked ? 'postit' : 'normal';
  nota.atualizado = Date.now();
  if (salvarNotas()) { document.getElementById('nota-status').textContent = 'Salvo'; }
  desenharFiltros();
  desenharGradeNotas();
}

function agendarSalvar() {
  document.getElementById('nota-status').textContent = 'Salvando...';
  clearTimeout(notaTimer);
  notaTimer = setTimeout(guardarNota, 500);
}

function preencherSelectMateria(sel, atual) {
  sel.innerHTML = '';
  var opcoes = [''].concat(dados.materias);
  for (var o = 0; o < opcoes.length; o++) {
    var op = document.createElement('option');
    op.value = opcoes[o];
    op.textContent = opcoes[o] || 'Sem matéria';
    if (opcoes[o] === atual) { op.selected = true; }
    sel.appendChild(op);
  }
}

function desenharPreviaRapida() {
  var previa = document.getElementById('rapida-previa');
  previa.innerHTML = '';
  for (var i = 0; i < rapidaImagens.length; i++) {
    var img = document.createElement('img');
    img.src = rapidaImagens[i];
    previa.appendChild(img);
  }
}

function limparRapida() {
  document.getElementById('rapida-titulo').value = '';
  var campo = document.getElementById('rapida-texto');
  campo.value = '';
  campo.style.height = 'auto';
  rapidaImagens = [];
  rapidaCor = 'padrao';
  rapidaPostit = false;
  marcarPaleta(document.getElementById('rapida-paleta'), 'padrao');
  document.getElementById('rapida-postit').classList.remove('ativa');
  desenharPreviaRapida();
  document.getElementById('nota-rapida').classList.remove('aberta');
}

function salvarRapida() {
  var titulo = document.getElementById('rapida-titulo').value.trim();
  var texto = document.getElementById('rapida-texto').value.trim();
  if (!titulo && !texto && !rapidaImagens.length) { limparRapida(); return; }
  var html = textoParaHtml(texto);
  for (var i = 0; i < rapidaImagens.length; i++) { html += '<img src="' + rapidaImagens[i] + '">'; }
  notas.unshift({
    id: 'n' + Date.now(),
    titulo: titulo,
    materia: document.getElementById('rapida-materia').value,
    html: html,
    cor: rapidaCor,
    tipo: rapidaPostit ? 'postit' : 'normal',
    fixada: false,
    atualizado: Date.now()
  });
  salvarNotas();
  limparRapida();
  desenharFiltros();
  desenharGradeNotas();
}

function montarNotas() {
  preencherSelectMateria(document.getElementById('rapida-materia'), dados.materiaAtual);
  desenharFiltros();
  desenharGradeNotas();
}

/* Reduz a imagem antes de guardar, para nao encher o armazenamento */
function lerImagem(arquivo, aoTerminar) {
  var leitor = new FileReader();
  leitor.onload = function () {
    var img = new Image();
    img.onload = function () {
      var escala = Math.min(1, 800 / Math.max(img.width, img.height));
      var c = document.createElement('canvas');
      c.width = Math.round(img.width * escala);
      c.height = Math.round(img.height * escala);
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      aoTerminar(c.toDataURL('image/jpeg', 0.75));
    };
    img.src = leitor.result;
  };
  leitor.readAsDataURL(arquivo);
}

function inserirImagem(arquivo) {
  lerImagem(arquivo, function (url) {
    document.getElementById('nota-texto').focus();
    document.execCommand('insertImage', false, url);
    agendarSalvar();
  });
}

function aplicarComando(cmd) {
  document.getElementById('nota-texto').focus();
  if (cmd === 'bold') { document.execCommand('bold'); }
  if (cmd === 'italic') { document.execCommand('italic'); }
  if (cmd === 'lista') { document.execCommand('insertUnorderedList'); }
  if (cmd === 'titulo') {
    var atual = String(document.queryCommandValue('formatBlock')).toLowerCase();
    document.execCommand('formatBlock', false, atual === 'h3' ? 'p' : 'h3');
  }
  if (cmd === 'imagem') { document.getElementById('nota-arquivo').click(); }
  agendarSalvar();
}

(function () {
  var botoes = document.querySelectorAll('.ferramentas button');
  for (var f = 0; f < botoes.length; f++) {
    botoes[f].addEventListener('mousedown', function (e) { e.preventDefault(); });
    botoes[f].addEventListener('click', function () { aplicarComando(this.getAttribute('data-cmd')); });
  }
  var texto = document.getElementById('nota-texto');
  texto.addEventListener('input', agendarSalvar);
  texto.addEventListener('paste', function (e) {
    var area = e.clipboardData;
    if (!area) { return; }
    var itens = area.items || [];
    for (var t = 0; t < itens.length; t++) {
      if (itens[t].type.indexOf('image') === 0) {
        e.preventDefault();
        inserirImagem(itens[t].getAsFile());
        return;
      }
    }
    e.preventDefault();
    document.execCommand('insertText', false, area.getData('text/plain'));
  });
  document.getElementById('nota-titulo').addEventListener('input', agendarSalvar);
  document.getElementById('nota-materia').addEventListener('change', agendarSalvar);
  document.getElementById('nota-arquivo').addEventListener('change', function () {
    if (this.files && this.files[0]) { inserirImagem(this.files[0]); }
    this.value = '';
  });
  document.getElementById('nota-apagar').addEventListener('click', function () {
    if (notaAtualId) { excluirNota(notaAtualId); }
  });
})();

/* Agora que todos os cartoes existem, marca a tela de cada um */
marcarViews();

/* ---------- Cronometro flutuante (janelinha sempre por cima de outros programas) ---------- */
var pipJanela = null;
var pipTempo = null;
var pipRotulo = null;
var pipBotao = null;
var NOMES_POMO = { foco: 'Foco', pausa: 'Pausa', longa: 'Pausa longa', teste: 'Teste' };

/* Descobre qual relogio esta valendo agora: Pomodoro, cronometro ou o Pomodoro parado */
function relogioFlutuante() {
  if (pomoRelogio) {
    var resto = Math.max(0, Math.round((pomoFim - Date.now()) / 1000));
    return { tipo: 'pomo', texto: formatar(resto), rotulo: 'Pomodoro · ' + NOMES_POMO[pomoModo], rodando: true, resto: resto };
  }
  if (cronRelogio || cronAgora() > 0) {
    return { tipo: 'cron', texto: formatarLongo(cronAgora()), rotulo: 'Cronômetro · ' + dados.materiaAtual, rodando: !!cronRelogio, resto: 1 };
  }
  return { tipo: 'pomo', texto: formatar(pomoRestante), rotulo: 'Pomodoro · ' + NOMES_POMO[pomoModo], rodando: false, resto: 1 };
}

function desenharFlutuante() {
  if (!pipJanela) { return; }
  var r = relogioFlutuante();
  pipTempo.textContent = r.texto;
  pipRotulo.textContent = r.rotulo;
  pipBotao.textContent = r.rodando ? 'Pausar' : (r.tipo === 'cron' ? 'Continuar' : 'Iniciar');
  pipJanela.document.body.classList.toggle('artemis', document.body.classList.contains('artemis'));
  if (pomoRelogio && r.resto <= 0) { terminarPomodoro(); }
}

function abrirFlutuante() {
  if (!('documentPictureInPicture' in window)) {
    mostrarAviso('Use o Chrome ou o Edge no computador para o cronômetro flutuante.');
    return;
  }
  if (pipJanela) { pipJanela.close(); return; }
  window.documentPictureInPicture.requestWindow({ width: 190, height: 250 }).then(function (janelaPip) {
    pipJanela = janelaPip;
    var doc = janelaPip.document;
    var estilo = doc.createElement('style');
    estilo.textContent = 'body{margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:Segoe UI,Arial,sans-serif;background:#fff6e0;color:#2b1a00;transition:background .5s}'
      + 'body.artemis{background:#070b1a;color:#eaf0ff}'
      + '.astro{width:120px;height:120px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#fff3b0 0%,#ffd000 45%,#ff7a00 100%);box-shadow:0 0 30px 8px rgba(255,184,0,.55);animation:pulso 4s ease-in-out infinite}'
      + 'body.artemis .astro{background:radial-gradient(circle at 35% 35%,#fff 0%,#dfe6ff 40%,#9fb0e8 100%);box-shadow:0 0 30px 8px rgba(190,205,255,.5)}'
      + '.tempo{font-size:24px;font-weight:800;color:#2b1a00;font-variant-numeric:tabular-nums}'
      + '.rotulo{font-size:12px;opacity:.85;text-align:center;padding:0 8px}'
      + 'button{border:none;border-radius:50px;padding:8px 22px;font-weight:700;cursor:pointer;background:linear-gradient(90deg,#ffb800,#ff6a00);color:#1a1100}'
      + 'body.artemis button{background:linear-gradient(90deg,#cfd8ff,#5b7cff);color:#070b1a}'
      + '@keyframes pulso{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}';
    doc.head.appendChild(estilo);
    doc.body.innerHTML = '<div class="astro"><span class="tempo" id="t">00:00</span></div><div class="rotulo" id="r"></div><button id="b" type="button">Iniciar</button>';
    pipTempo = doc.getElementById('t');
    pipRotulo = doc.getElementById('r');
    pipBotao = doc.getElementById('b');
    pipBotao.addEventListener('click', function () {
      if (relogioFlutuante().tipo === 'cron') { alternarCron(); } else { alternarPomodoro(); }
      desenharFlutuante();
    });
    janelaPip.addEventListener('pagehide', function () {
      pipJanela = null;
      document.getElementById('flutuante-botao').textContent = 'Cronômetro flutuante';
    });
    document.getElementById('flutuante-botao').textContent = 'Fechar flutuante';
    desenharFlutuante();
    janelaPip.setInterval(desenharFlutuante, 250);
  }).catch(function () {
    mostrarAviso('Não foi possível abrir a janela flutuante.');
  });
}

(function () {
  var botoes = document.querySelector('.cron-botoes');
  var b = document.createElement('button');
  b.type = 'button';
  b.id = 'flutuante-botao';
  b.textContent = 'Cronômetro flutuante';
  b.addEventListener('click', abrirFlutuante);
  botoes.appendChild(b);
  var nota = document.createElement('p');
  nota.className = 'nota';
  nota.style.textAlign = 'center';
  nota.style.margin = '12px 0 0';
  nota.textContent = 'Abre um sol ou uma lua sempre por cima de outros programas. Só no Chrome ou no Edge, no computador.';
  botoes.parentNode.insertBefore(nota, document.getElementById('cron-voltas'));
})();

/* ---------- Montar o painel de quem entrou ---------- */
function montarPainel() {
  if (!sessao) { return; }
  var nome = sessao.nome.charAt(0).toUpperCase() + sessao.nome.slice(1);
  var hora = new Date().getHours();
  document.getElementById('saudacao-hora').textContent = hora < 12 ? 'Bom dia' : (hora < 18 ? 'Boa tarde' : 'Boa noite');
  document.getElementById('saudacao-nome').textContent = nome;
  document.getElementById('saudacao-frase').textContent = frases[Math.floor(Math.random() * frases.length)];
  document.getElementById('quem-nome').textContent = nome;
  document.getElementById('avatar').textContent = nome.charAt(0).toUpperCase();
  document.getElementById('menu-nome').textContent = nome;
  document.getElementById('menu-email').textContent = sessao.email;
  telaPainel.scrollTop = 0;
  desenharSelectMateria();
  desenharPomodoro();
  desenharCron();
  desenharMetas();
  var pedida = history.state && history.state.tela === 'painel' ? history.state.extra : null;
  mostrarView(NOMES_VIEWS[pedida] ? pedida : 'inicio');
}

/* ---------- Bolinha flutuante e menu (janelinha arrastavel) ---------- */
function posicionar(el, x, y) {
  var maxX = window.innerWidth - el.offsetWidth;
  var maxY = window.innerHeight - el.offsetHeight;
  el.style.left = Math.max(0, Math.min(x, maxX)) + 'px';
  el.style.top = Math.max(0, Math.min(y, maxY)) + 'px';
  el.style.right = 'auto';
  el.style.bottom = 'auto';
}

/* Deixa um elemento arrastavel pela alca; guarda a posicao no navegador */
function tornarArrastavel(el, alca, chave, aoClicar) {
  var ativo = false;
  var arrastou = false;
  var x0 = 0;
  var y0 = 0;
  var dx = 0;
  var dy = 0;
  try {
    var pos = JSON.parse(localStorage.getItem(chave));
    if (pos && typeof pos.x === 'number') { posicionar(el, pos.x, pos.y); }
  } catch (e) {}
  alca.addEventListener('pointerdown', function (e) {
    var botaoClicado = e.target.closest ? e.target.closest('button') : null;
    if (botaoClicado && botaoClicado !== alca) { return; }
    var r = el.getBoundingClientRect();
    ativo = true;
    arrastou = false;
    x0 = e.clientX;
    y0 = e.clientY;
    dx = e.clientX - r.left;
    dy = e.clientY - r.top;
    try { alca.setPointerCapture(e.pointerId); } catch (err) {}
  });
  alca.addEventListener('pointermove', function (e) {
    if (!ativo) { return; }
    if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 6) { arrastou = true; }
    if (arrastou) { posicionar(el, e.clientX - dx, e.clientY - dy); }
  });
  alca.addEventListener('pointerup', function () {
    if (!ativo) { return; }
    ativo = false;
    if (arrastou) {
      var r = el.getBoundingClientRect();
      try { localStorage.setItem(chave, JSON.stringify({ x: r.left, y: r.top })); } catch (e) {}
    }
  });
  alca.addEventListener('click', function () {
    if (arrastou) { arrastou = false; return; }
    if (aoClicar) { aoClicar(); }
  });
}

var bolha = document.createElement('button');
bolha.id = 'bolha';
bolha.type = 'button';
bolha.title = 'Menu';
bolha.setAttribute('aria-label', 'Abrir menu');
bolha.innerHTML = '<span class="b-sol"></span><span class="b-lua"></span>';
telaPainel.appendChild(bolha);

var janela = document.createElement('div');
janela.id = 'mini-janela';
janela.innerHTML = [
  '<div class="mj-topo" id="mj-topo"><strong>Menu</strong><button type="button" id="mj-fechar" aria-label="Fechar menu">&times;</button></div>',
  '<div class="mj-corpo">',
  '<div class="mj-quem"><strong id="menu-nome"></strong><span id="menu-email"></span></div>',
  '<div id="mj-lista"></div>',
  '<div class="mj-sep"></div>',
  '<button type="button" id="modo-painel">Modo Artemis</button>',
  '<div class="mj-sep"></div>',
  '<button type="button" class="mj-item" id="item-site">Voltar ao site</button>',
  '<button type="button" class="mj-item" id="item-perfil">Meu perfil (em breve)</button>',
  '<button type="button" class="mj-item sair" id="item-sair">Sair</button>',
  '</div>'
].join('');
telaPainel.appendChild(janela);
document.getElementById('modo-painel').textContent = document.body.classList.contains('artemis') ? 'Modo Apolo' : 'Modo Artemis';

function fecharMiniJanela() { janela.classList.remove('aberta'); }
function alternarMiniJanela() {
  janela.classList.toggle('aberta');
  if (janela.classList.contains('aberta')) {
    var r = janela.getBoundingClientRect();
    posicionar(janela, r.left, r.top);
  }
}

(function () {
  var lista = document.getElementById('mj-lista');
  for (var v = 0; v < VIEWS.length; v++) {
    (function (nome) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mj-nav';
      b.setAttribute('data-nav', nome);
      b.textContent = NOMES_VIEWS[nome];
      b.addEventListener('click', function () {
        irView(nome);
        if (window.innerWidth < 700) { fecharMiniJanela(); }
      });
      lista.appendChild(b);
    })(VIEWS[v]);
  }
})();

tornarArrastavel(bolha, bolha, 'apolo-pos-bolha', alternarMiniJanela);
tornarArrastavel(janela, document.getElementById('mj-topo'), 'apolo-pos-janela', null);

document.getElementById('mj-fechar').addEventListener('click', fecharMiniJanela);
document.querySelector('.painel-topo .marca').addEventListener('click', function () {
  irView('inicio');
});
document.getElementById('config-botao').addEventListener('click', alternarMiniJanela);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { fecharMiniJanela(); }
});
document.getElementById('item-site').addEventListener('click', function () {
  fecharMiniJanela();
  sairDoPainel();
});
document.getElementById('item-perfil').addEventListener('click', function () {
  mostrarAviso('Perfil em breve');
});
document.getElementById('item-sair').addEventListener('click', sair);
document.getElementById('avisar-comunidade').addEventListener('click', function () {
  mostrarAviso('Combinado! Você será avisado quando a comunidade abrir.');
});
document.getElementById('modo-painel').addEventListener('click', function () {
  aplicarModo(!document.body.classList.contains('artemis'), true);
});


atualizarMenu();

/* Se a pagina for recarregada com uma tela aberta, reabre a mesma tela */
if (history.state && history.state.tela) {
  aplicarTela(history.state.tela, history.state.extra);
}