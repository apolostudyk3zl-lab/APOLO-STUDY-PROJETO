/* Apolo Study - marcadores e quadro das notas.
   Este arquivo acrescenta recursos a tela Notas do painel.js e precisa vir depois dele. */

(function () {
  if (typeof notas === 'undefined' || !document.getElementById('view-notas')) { return; }

  var marcadores = [];
  try { marcadores = JSON.parse(localStorage.getItem('apolo-marcadores')) || []; } catch (e) { marcadores = []; }
  var marcadorFiltro = '';
  var notaModo = 'grade';
  try { if (localStorage.getItem('apolo-notas-modo') === 'quadro') { notaModo = 'quadro'; } } catch (e) {}

  /* Notas antigas ganham o campo marcador */
  for (var nn = 0; nn < notas.length; nn++) {
    if (!notas[nn].marcador) { notas[nn].marcador = ''; }
  }

  /* ----- Pecas novas dentro da tela Notas ----- */
  var topo = document.querySelector('.notas-topo');
  var modos = document.createElement('div');
  modos.className = 'modos-nota';
  modos.innerHTML = '<button type="button" class="mini-botao" id="modo-grade">Grade</button><button type="button" class="mini-botao" id="modo-quadro">Quadro</button>';
  topo.appendChild(modos);

  var filtros = document.getElementById('notas-filtros');
  var barra = document.createElement('div');
  barra.className = 'marcadores-barra';
  filtros.parentNode.insertBefore(barra, filtros.nextSibling);

  var grade = document.getElementById('notas-grade');
  var quadro = document.createElement('div');
  quadro.className = 'notas-quadro';
  grade.parentNode.insertBefore(quadro, grade.nextSibling);

  var selMateria = document.getElementById('nota-materia');
  var selMarcador = document.createElement('select');
  selMarcador.id = 'nota-marcador';
  selMarcador.setAttribute('aria-label', 'Marcador da nota');
  selMateria.parentNode.insertBefore(selMarcador, selMateria.nextSibling);
  selMarcador.addEventListener('change', agendarSalvar);

  /* ----- Marcadores ----- */
  function salvarMarcadores() {
    try { localStorage.setItem('apolo-marcadores', JSON.stringify(marcadores)); } catch (e) {}
  }

  function preencherSelectMarcador(atual) {
    selMarcador.innerHTML = '';
    var opcoes = [''].concat(marcadores);
    for (var o = 0; o < opcoes.length; o++) {
      var op = document.createElement('option');
      op.value = opcoes[o];
      op.textContent = opcoes[o] || 'Sem marcador';
      if (opcoes[o] === (atual || '')) { op.selected = true; }
      selMarcador.appendChild(op);
    }
  }

  /* Faz um elemento aceitar notas arrastadas para ele */
  function tornarAlvo(el, alvo) {
    el.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    });
    el.addEventListener('dragenter', function (e) {
      e.preventDefault();
      el.classList.add('alvo');
    });
    el.addEventListener('dragleave', function () { el.classList.remove('alvo'); });
    el.addEventListener('drop', function (e) {
      e.preventDefault();
      el.classList.remove('alvo');
      var id = e.dataTransfer.getData('text/plain');
      if (id) { moverNota(id, alvo); }
    });
  }

  function moverNota(id, alvo) {
    var nota = notaPorId(id);
    if (!nota || (nota.marcador || '') === alvo) { return; }
    nota.marcador = alvo;
    salvarNotas();
    desenharGradeNotas();
    mostrarAviso(alvo ? 'Nota movida para ' + alvo : 'Nota sem marcador');
  }

  function criarMarcador(nome) {
    nome = nome.trim();
    if (!nome) { return; }
    for (var m = 0; m < marcadores.length; m++) {
      if (marcadores[m].toLowerCase() === nome.toLowerCase()) {
        mostrarAviso('Esse marcador já existe.');
        return;
      }
    }
    marcadores.push(nome);
    salvarMarcadores();
    desenharGradeNotas();
    mostrarAviso('Marcador criado. Arraste as notas para ele.');
  }

  function excluirMarcador(nome) {
    confirmar('Excluir o marcador "' + nome + '"?', 'As notas continuam, só ficam sem marcador.', 'Excluir', function () {
      marcadores = marcadores.filter(function (m) { return m !== nome; });
      for (var n = 0; n < notas.length; n++) {
        if (notas[n].marcador === nome) { notas[n].marcador = ''; }
      }
      if (marcadorFiltro === nome) { marcadorFiltro = ''; }
      salvarMarcadores();
      salvarNotas();
      desenharGradeNotas();
    });
  }

  function desenharMarcadores() {
    barra.innerHTML = '';
    barra.style.display = notaModo === 'quadro' ? 'none' : 'flex';
    if (marcadorFiltro !== '' && marcadorFiltro !== '__sem' && marcadores.indexOf(marcadorFiltro) < 0) { marcadorFiltro = ''; }
    var rotulo = document.createElement('span');
    rotulo.className = 'marcadores-rotulo';
    rotulo.textContent = 'Marcadores:';
    barra.appendChild(rotulo);
    var itens = [
      { valor: '', texto: 'Todos', alvo: null, total: notas.length },
      { valor: '__sem', texto: 'Sem marcador', alvo: '', total: notas.filter(function (n) { return !n.marcador; }).length }
    ];
    for (var m = 0; m < marcadores.length; m++) {
      (function (nome) {
        itens.push({ valor: nome, texto: nome, alvo: nome, removivel: true, total: notas.filter(function (n) { return n.marcador === nome; }).length });
      })(marcadores[m]);
    }
    if (!marcadores.length) { itens = []; }
    for (var i = 0; i < itens.length; i++) {
      (function (item) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'mini-botao' + (item.valor === marcadorFiltro ? ' ativa' : '');
        chip.textContent = item.texto + ' (' + item.total + ')';
        chip.addEventListener('click', function () {
          marcadorFiltro = item.valor;
          desenharGradeNotas();
        });
        if (item.alvo !== null) { tornarAlvo(chip, item.alvo); }
        if (item.removivel) {
          var x = document.createElement('span');
          x.className = 'x';
          x.textContent = '×';
          x.title = 'Excluir marcador';
          x.addEventListener('click', function (e) {
            e.stopPropagation();
            excluirMarcador(item.valor);
          });
          chip.appendChild(x);
        }
        barra.appendChild(chip);
      })(itens[i]);
    }
    var novo = document.createElement('input');
    novo.type = 'text';
    novo.id = 'novo-marcador';
    novo.maxLength = 24;
    novo.placeholder = '+ Novo marcador (Enter)';
    novo.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { criarMarcador(novo.value); }
    });
    barra.appendChild(novo);
  }

  /* ----- Quadro: uma coluna por marcador; as notas se arrastam de uma para outra ----- */
  function desenharQuadro() {
    quadro.innerHTML = '';
    var lista = notasVisiveis(true);
    var colunas = [{ nome: '', titulo: 'Sem marcador' }];
    for (var m = 0; m < marcadores.length; m++) { colunas.push({ nome: marcadores[m], titulo: marcadores[m] }); }
    for (var c = 0; c < colunas.length; c++) {
      (function (coluna) {
        var col = document.createElement('div');
        col.className = 'coluna-quadro';
        var daColuna = lista.filter(function (n) { return (n.marcador || '') === coluna.nome; });
        var cab = document.createElement('h4');
        var nomeCol = document.createElement('span');
        nomeCol.textContent = coluna.titulo;
        var total = document.createElement('span');
        total.textContent = daColuna.length;
        cab.appendChild(nomeCol);
        cab.appendChild(total);
        if (coluna.nome) {
          var apagar = document.createElement('button');
          apagar.type = 'button';
          apagar.className = 'x-coluna';
          apagar.textContent = '×';
          apagar.title = 'Excluir marcador';
          apagar.addEventListener('click', function () { excluirMarcador(coluna.nome); });
          cab.appendChild(apagar);
        }
        col.appendChild(cab);
        if (!daColuna.length) {
          var vazio = document.createElement('p');
          vazio.className = 'coluna-vazia';
          vazio.textContent = 'Arraste notas para cá';
          col.appendChild(vazio);
        }
        for (var n = 0; n < daColuna.length; n++) { col.appendChild(criarCartaoNota(daColuna[n])); }
        tornarAlvo(col, coluna.nome);
        quadro.appendChild(col);
      })(colunas[c]);
    }
  }

  function atualizarBotoesModo() {
    document.getElementById('modo-grade').classList.toggle('ativa', notaModo === 'grade');
    document.getElementById('modo-quadro').classList.toggle('ativa', notaModo === 'quadro');
  }

  function definirModoNotas(modo) {
    notaModo = modo;
    try { localStorage.setItem('apolo-notas-modo', modo); } catch (e) {}
    atualizarBotoesModo();
    desenharGradeNotas();
  }

  document.getElementById('modo-grade').addEventListener('click', function () { definirModoNotas('grade'); });
  document.getElementById('modo-quadro').addEventListener('click', function () { definirModoNotas('quadro'); });

  /* ----- Encaixe nas funcoes do painel.js (cada uma chama a versao original) ----- */
  var notasVisiveisBase = notasVisiveis;
  notasVisiveis = function (ignorarMarcador) {
    var lista = notasVisiveisBase();
    if (ignorarMarcador) { return lista; }
    return lista.filter(function (n) {
      if (marcadorFiltro === '__sem') { return !n.marcador; }
      if (marcadorFiltro) { return n.marcador === marcadorFiltro; }
      return true;
    });
  };

  var criarCartaoBase = criarCartaoNota;
  criarCartaoNota = function (nota) {
    var card = criarCartaoBase(nota);
    card.draggable = true;
    card.addEventListener('dragstart', function (e) {
      e.dataTransfer.setData('text/plain', nota.id);
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('arrastando');
    });
    card.addEventListener('dragend', function () { card.classList.remove('arrastando'); });
    return card;
  };

  var desenharGradeBase = desenharGradeNotas;
  desenharGradeNotas = function () {
    desenharMarcadores();
    if (notaModo === 'quadro') {
      grade.style.display = 'none';
      quadro.style.display = 'flex';
      desenharQuadro();
      return;
    }
    quadro.style.display = 'none';
    grade.style.display = '';
    desenharGradeBase();
  };

  var abrirModalBase = abrirModalNota;
  abrirModalNota = function (id) {
    abrirModalBase(id);
    var nota = notaPorId(id);
    if (nota) { preencherSelectMarcador(nota.marcador); }
  };

  var guardarNotaBase = guardarNota;
  guardarNota = function () {
    var nota = notaPorId(notaAtualId);
    if (nota) { nota.marcador = selMarcador.value; }
    guardarNotaBase();
  };

  /* Nota nova criada com um marcador selecionado ja entra nele */
  var salvarNotasBase = salvarNotas;
  salvarNotas = function () {
    if (notas.length && notas[0].marcador === undefined) {
      notas[0].marcador = (marcadorFiltro && marcadorFiltro !== '__sem') ? marcadorFiltro : '';
    }
    return salvarNotasBase();
  };

  var montarNotasBase = montarNotas;
  montarNotas = function () {
    montarNotasBase();
    atualizarBotoesModo();
  };

  /* ----- Janela de confirmacao do site (no lugar da caixinha do navegador) ----- */
  var dialogo = document.createElement('div');
  dialogo.className = 'nota-modal dialogo';
  dialogo.setAttribute('aria-hidden', 'true');
  dialogo.innerHTML = [
    '<div class="dialogo-caixa" role="alertdialog" aria-labelledby="dialogo-titulo">',
    '<h3 id="dialogo-titulo"></h3>',
    '<p id="dialogo-texto"></p>',
    '<div class="dialogo-botoes">',
    '<button type="button" class="mini-botao" id="dialogo-cancelar">Cancelar</button>',
    '<button type="button" class="atalho principal" id="dialogo-ok">Confirmar</button>',
    '</div>',
    '</div>'
  ].join('');
  document.getElementById('view-notas').appendChild(dialogo);
  var dialogoAcao = null;

  function fecharDialogo() {
    dialogo.classList.remove('aberta');
    dialogo.setAttribute('aria-hidden', 'true');
    dialogoAcao = null;
  }

  function confirmar(titulo, texto, rotuloBotao, aoConfirmar) {
    document.getElementById('dialogo-titulo').textContent = titulo;
    document.getElementById('dialogo-texto').textContent = texto;
    document.getElementById('dialogo-ok').textContent = rotuloBotao;
    dialogoAcao = aoConfirmar;
    dialogo.classList.add('aberta');
    dialogo.setAttribute('aria-hidden', 'false');
    document.getElementById('dialogo-ok').focus();
  }

  document.getElementById('dialogo-ok').addEventListener('click', function () {
    var acao = dialogoAcao;
    fecharDialogo();
    if (acao) { acao(); }
  });
  document.getElementById('dialogo-cancelar').addEventListener('click', fecharDialogo);
  dialogo.addEventListener('click', function (e) {
    if (e.target === dialogo) { fecharDialogo(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialogo.classList.contains('aberta')) {
      e.stopPropagation();
      fecharDialogo();
    }
  }, true);

  /* ----- Lixeira: notas excluidas ficam 30 dias e podem ser restauradas ----- */
  var lixeira = [];
  try { lixeira = JSON.parse(localStorage.getItem('apolo-lixeira')) || []; } catch (e) { lixeira = []; }
  var TRINTA_DIAS = 30 * 24 * 60 * 60 * 1000;
  lixeira = lixeira.filter(function (item) { return Date.now() - item.apagadaEm < TRINTA_DIAS; });

  function salvarLixeira() {
    try {
      localStorage.setItem('apolo-lixeira', JSON.stringify(lixeira));
      return true;
    } catch (e) {
      return false;
    }
  }

  var botaoLixeira = document.createElement('button');
  botaoLixeira.type = 'button';
  botaoLixeira.className = 'mini-botao';
  botaoLixeira.id = 'abrir-lixeira';
  modos.appendChild(botaoLixeira);

  var modalLixeira = document.createElement('div');
  modalLixeira.className = 'nota-modal';
  modalLixeira.id = 'lixeira-modal';
  modalLixeira.setAttribute('aria-hidden', 'true');
  modalLixeira.innerHTML = [
    '<div class="nota-modal-caixa">',
    '<div class="modal-topo">',
    '<h3 class="lixeira-titulo">Lixeira</h3>',
    '<button type="button" class="mini-botao" id="lixeira-esvaziar">Esvaziar</button>',
    '<button type="button" class="mini-botao" id="lixeira-fechar" aria-label="Fechar">&times;</button>',
    '</div>',
    '<p class="lixeira-aviso">As notas excluídas ficam aqui por 30 dias e podem ser restauradas. Depois disso, somem de vez.</p>',
    '<ul class="lixeira-lista" id="lixeira-lista"></ul>',
    '</div>'
  ].join('');
  document.getElementById('view-notas').appendChild(modalLixeira);

  function atualizarBotaoLixeira() {
    botaoLixeira.textContent = 'Lixeira (' + lixeira.length + ')';
  }

  function restaurarNota(item) {
    var nota = item.nota;
    if (nota.marcador && marcadores.indexOf(nota.marcador) < 0) { nota.marcador = ''; }
    nota.atualizado = Date.now();
    notas.unshift(nota);
    lixeira = lixeira.filter(function (x) { return x !== item; });
    salvarLixeira();
    salvarNotas();
    desenharLixeira();
    atualizarBotaoLixeira();
    desenharFiltros();
    desenharGradeNotas();
    mostrarAviso('Nota restaurada');
  }

  function desenharLixeira() {
    var lista = document.getElementById('lixeira-lista');
    lista.innerHTML = '';
    if (!lixeira.length) {
      var vazio = document.createElement('li');
      vazio.className = 'lixeira-vazia';
      vazio.textContent = 'A lixeira está vazia.';
      lista.appendChild(vazio);
      return;
    }
    for (var i = 0; i < lixeira.length; i++) {
      (function (item) {
        var nota = item.nota;
        var li = document.createElement('li');
        var info = document.createElement('div');
        var titulo = document.createElement('strong');
        titulo.textContent = nota.titulo || 'Sem título';
        var trecho = document.createElement('span');
        var texto = (nota.html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        trecho.textContent = (texto.length > 70 ? texto.slice(0, 70) + '...' : texto) || '(só imagem)';
        info.appendChild(titulo);
        info.appendChild(trecho);
        var acoes = document.createElement('div');
        acoes.className = 'lixeira-acoes';
        var restaurar = document.createElement('button');
        restaurar.type = 'button';
        restaurar.className = 'mini-botao ativa';
        restaurar.textContent = 'Restaurar';
        restaurar.addEventListener('click', function () { restaurarNota(item); });
        var apagarDeVez = document.createElement('button');
        apagarDeVez.type = 'button';
        apagarDeVez.className = 'mini-botao';
        apagarDeVez.textContent = 'Excluir de vez';
        apagarDeVez.addEventListener('click', function () {
          confirmar('Excluir de vez?', 'Essa nota será apagada e não dá para desfazer.', 'Excluir de vez', function () {
            lixeira = lixeira.filter(function (x) { return x !== item; });
            salvarLixeira();
            desenharLixeira();
            atualizarBotaoLixeira();
          });
        });
        acoes.appendChild(restaurar);
        acoes.appendChild(apagarDeVez);
        li.appendChild(info);
        li.appendChild(acoes);
        lista.appendChild(li);
      })(lixeira[i]);
    }
  }

  function abrirLixeira() {
    desenharLixeira();
    modalLixeira.classList.add('aberta');
    modalLixeira.setAttribute('aria-hidden', 'false');
  }

  function fecharLixeira() {
    modalLixeira.classList.remove('aberta');
    modalLixeira.setAttribute('aria-hidden', 'true');
  }

  botaoLixeira.addEventListener('click', abrirLixeira);
  document.getElementById('lixeira-fechar').addEventListener('click', fecharLixeira);
  modalLixeira.addEventListener('click', function (e) {
    if (e.target === modalLixeira) { fecharLixeira(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { fecharLixeira(); }
  });
  document.getElementById('lixeira-esvaziar').addEventListener('click', function () {
    if (!lixeira.length) { return; }
    confirmar('Esvaziar a lixeira?', 'Todas as notas da lixeira serão apagadas de vez. Não dá para desfazer.', 'Esvaziar', function () {
      lixeira = [];
      salvarLixeira();
      desenharLixeira();
      atualizarBotaoLixeira();
    });
  });

  /* Excluir uma nota agora manda para a lixeira (a versao antiga apagava na hora) */
  excluirNota = function (id) {
    var nota = notaPorId(id);
    if (!nota) { return; }
    lixeira.unshift({ nota: nota, apagadaEm: Date.now() });
    if (!salvarLixeira()) {
      lixeira.shift();
      mostrarAviso('Sem espaço para a lixeira. Esvazie a lixeira e tente de novo.');
      return;
    }
    notas = notas.filter(function (n) { return n.id !== id; });
    salvarNotas();
    if (id === notaAtualId) {
      clearTimeout(notaTimer);
      notaAtualId = null;
      var modal = document.getElementById('nota-modal');
      modal.classList.remove('aberta');
      modal.setAttribute('aria-hidden', 'true');
    }
    atualizarBotaoLixeira();
    desenharFiltros();
    desenharGradeNotas();
    mostrarAviso('Nota movida para a lixeira. Dá para restaurar em "Lixeira".');
  };

  atualizarBotaoLixeira();
  atualizarBotoesModo();
})();