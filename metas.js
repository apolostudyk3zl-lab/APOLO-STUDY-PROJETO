/* Apolo Study - historico de metas concluidas (tela Metas).
   Estende o painel.js. Precisa vir depois dele. */

(function () {
  if (typeof metas === 'undefined' || !document.getElementById('card-metas')) { return; }

  var LIMITE_HISTORICO = 500;
  var NOMES_DIA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var historico = [];
  try { historico = JSON.parse(localStorage.getItem('apolo-metas-historico')) || []; } catch (e) { historico = []; }

  function salvarHistorico() {
    try { localStorage.setItem('apolo-metas-historico', JSON.stringify(historico)); } catch (e) {}
  }

  function inicioDoDia(ms) {
    var d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  /* Toda meta concluida passa a guardar o dia em que foi concluida */
  var salvarMetasBase = salvarMetas;
  salvarMetas = function () {
    for (var i = 0; i < metas.length; i++) {
      if (metas[i].f && !metas[i].fim) { metas[i].fim = Date.now(); }
      if (!metas[i].f && metas[i].fim) { delete metas[i].fim; }
    }
    salvarMetasBase();
  };

  /* Metas concluidas em dias anteriores saem da lista de hoje e vao para o historico */
  function arquivarAntigas() {
    var hoje = inicioDoDia(Date.now());
    var mexeu = false;
    for (var i = metas.length - 1; i >= 0; i--) {
      var m = metas[i];
      if (m.f && !m.fim) {
        m.fim = Date.now();
        mexeu = true;
      } else if (m.f && m.fim < hoje) {
        historico.push({ t: m.t, fim: m.fim });
        metas.splice(i, 1);
        mexeu = true;
      }
    }
    if (mexeu) {
      historico.sort(function (a, b) { return b.fim - a.fim; });
      if (historico.length > LIMITE_HISTORICO) { historico.length = LIMITE_HISTORICO; }
      salvarHistorico();
      salvarMetas();
    }
  }

  /* ----- Cartao Metas concluidas, dentro da tela Metas ----- */
  var card = document.createElement('div');
  card.className = 'pcard';
  card.id = 'card-concluidas';
  card.setAttribute('data-view', 'metas');
  card.innerHTML = [
    '<h3>Metas concluídas</h3>',
    '<p class="nota" id="concluidas-resumo"></p>',
    '<div id="concluidas-lista"></div>'
  ].join('');
  var cardMetas = document.getElementById('card-metas');
  cardMetas.parentNode.insertBefore(card, cardMetas.nextSibling);

  function rotuloDia(ms) {
    var dias = Math.round((inicioDoDia(Date.now()) - inicioDoDia(ms)) / 86400000);
    if (dias === 1) { return 'Ontem'; }
    var d = new Date(ms);
    return NOMES_DIA[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1);
  }

  function reabrirMeta(item) {
    historico = historico.filter(function (x) { return x !== item; });
    metas.push({ t: item.t, f: false });
    dados.metasFeitas = Math.max(0, (dados.metasFeitas || 0) - 1);
    salvarDados();
    salvarHistorico();
    salvarMetas();
    desenharMetas();
  }

  function desenharHistorico() {
    var lista = document.getElementById('concluidas-lista');
    lista.innerHTML = '';
    var feitasHoje = metas.filter(function (m) { return m.f; }).length;
    var total = historico.length + feitasHoje;
    document.getElementById('concluidas-resumo').textContent = total
      ? total + (total === 1 ? ' meta concluída no total.' : ' metas concluídas no total.')
      : 'As metas que você concluir vão para cá no dia seguinte.';
    var grupos = {};
    var ordem = [];
    historico.forEach(function (item) {
      var chave = inicioDoDia(item.fim);
      if (!grupos[chave]) {
        grupos[chave] = [];
        ordem.push(chave);
      }
      grupos[chave].push(item);
    });
    ordem.sort(function (a, b) { return b - a; });
    ordem.forEach(function (chave) {
      var titulo = document.createElement('h4');
      titulo.className = 'concluidas-dia';
      titulo.textContent = rotuloDia(chave) + ' · ' + grupos[chave].length;
      lista.appendChild(titulo);
      var ul = document.createElement('ul');
      ul.className = 'concluidas-itens';
      grupos[chave].forEach(function (item) {
        var li = document.createElement('li');
        var texto = document.createElement('span');
        texto.textContent = item.t;
        var reabrir = document.createElement('button');
        reabrir.type = 'button';
        reabrir.textContent = 'Reabrir';
        reabrir.addEventListener('click', function () { reabrirMeta(item); });
        li.appendChild(texto);
        li.appendChild(reabrir);
        ul.appendChild(li);
      });
      lista.appendChild(ul);
    });
  }

  /* Encaixe no desenho da lista de metas do painel.js */
  var desenharMetasBase = desenharMetas;
  desenharMetas = function () {
    arquivarAntigas();
    desenharMetasBase();
    if (metas.length && metas.every(function (m) { return m.f; })) {
      var resumo = document.getElementById('metas-texto');
      resumo.textContent += ' · Tudo feito por hoje! Amanhã elas vão para as metas concluídas.';
    }
    desenharHistorico();
  };

  arquivarAntigas();
})();