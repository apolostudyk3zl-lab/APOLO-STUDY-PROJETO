/* Apolo Study - nuvem (Supabase).
   Guarda um retrato dos seus dados (metas, estudo, XP, notas, marcadores e lixeira)
   e traz de volta em qualquer aparelho. Precisa vir depois do conta.js. */

(function () {
  var cliente = window.apoloCliente;
  if (!cliente) { return; }

  var CHAVES = {
    dados: 'apolo-dados',
    metas: 'apolo-metas',
    notas: 'apolo-notas',
    marcadores: 'apolo-marcadores',
    lixeira: 'apolo-lixeira',
    historicoMetas: 'apolo-metas-historico'
  };
  var LIMITE = 900000;
  var TRINTA_DIAS = 30 * 24 * 60 * 60 * 1000;
  var usuario = null;
  var pronto = false;
  var aplicando = false;
  var pendente = false;
  var temporizador = null;

  /* Mensagem de estado dentro do menu da bolinha */
  var statusEl = null;
  var quem = document.querySelector('.mj-quem');
  if (quem) {
    statusEl = document.createElement('span');
    statusEl.id = 'nuvem-status';
    quem.appendChild(statusEl);
  }
  function dizer(texto) {
    if (statusEl) { statusEl.textContent = texto; }
  }

  /* ----- Dados guardados neste aparelho ----- */
  function lerChave(chave, padrao) {
    try {
      var v = JSON.parse(localStorage.getItem(chave));
      return (v === null || v === undefined) ? padrao : v;
    } catch (e) {
      return padrao;
    }
  }

  function lerLocal() {
    return {
      dados: lerChave(CHAVES.dados, null),
      metas: lerChave(CHAVES.metas, null),
      notas: lerChave(CHAVES.notas, []),
      marcadores: lerChave(CHAVES.marcadores, []),
      lixeira: lerChave(CHAVES.lixeira, []),
      historicoMetas: lerChave(CHAVES.historicoMetas, [])
    };
  }

  function gravarLocal(retrato) {
    aplicando = true;
    try {
      if (retrato.dados) { localStorage.setItem(CHAVES.dados, JSON.stringify(retrato.dados)); }
      if (retrato.metas) { localStorage.setItem(CHAVES.metas, JSON.stringify(retrato.metas)); }
      localStorage.setItem(CHAVES.notas, JSON.stringify(retrato.notas || []));
      localStorage.setItem(CHAVES.marcadores, JSON.stringify(retrato.marcadores || []));
      localStorage.setItem(CHAVES.lixeira, JSON.stringify(retrato.lixeira || []));
      localStorage.setItem(CHAVES.historicoMetas, JSON.stringify(retrato.historicoMetas || []));
    } catch (e) {}
    aplicando = false;
  }

  function limparLocal() {
    aplicando = true;
    for (var k in CHAVES) {
      try { localStorage.removeItem(CHAVES[k]); } catch (e) {}
    }
    aplicando = false;
  }

  /* Texto sempre na mesma ordem, para comparar dois retratos */
  function canonico(v) {
    if (Array.isArray(v)) { return '[' + v.map(canonico).join(',') + ']'; }
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().map(function (k) {
        return JSON.stringify(k) + ':' + canonico(v[k]);
      }).join(',') + '}';
    }
    return JSON.stringify(v === undefined ? null : v);
  }

  /* ----- Como juntar o que ja existe com o que veio da nuvem ----- */
  function uniao(x, y) {
    var r = (x || []).slice();
    (y || []).forEach(function (item) {
      if (r.indexOf(item) < 0) { r.push(item); }
    });
    return r;
  }

  /* Tempo de estudo: fica o maior valor de cada dia e materia */
  function mesclarDados(a, b) {
    if (!a) { return b || null; }
    if (!b) { return a; }
    var s = JSON.parse(JSON.stringify(a));
    s.dias = s.dias || {};
    var diasB = b.dias || {};
    for (var dia in diasB) {
      var d = s.dias[dia] || { seg: 0, mats: {} };
      d.mats = d.mats || {};
      var matsB = (diasB[dia] && diasB[dia].mats) || {};
      for (var m in matsB) { d.mats[m] = Math.max(d.mats[m] || 0, matsB[m] || 0); }
      var soma = 0;
      for (var k in d.mats) { soma += d.mats[k]; }
      d.seg = soma;
      s.dias[dia] = d;
    }
    s.materias = uniao(s.materias, b.materias);
    s.conquistas = uniao(s.conquistas, b.conquistas);
    s.sessoes = Math.max(s.sessoes || 0, b.sessoes || 0);
    s.metasFeitas = Math.max(s.metasFeitas || 0, b.metasFeitas || 0);
    if (!s.materiaAtual && b.materiaAtual) { s.materiaAtual = b.materiaAtual; }
    if ((s.metaDia || 120) === 120 && b.metaDia) { s.metaDia = b.metaDia; }
    return s;
  }

  function mesclar(a, b, remotoNovo) {
    var dados = mesclarDados(a.dados, b.dados);
    var metas = (remotoNovo && Array.isArray(b.metas)) ? b.metas : a.metas;
    var marcadores = remotoNovo ? (b.marcadores || []) : (a.marcadores || []);
    var lixeira = remotoNovo ? (b.lixeira || []) : (a.lixeira || []);

    /* Notas: fica a versao mais recente de cada uma */
    var mapaNotas = {};
    (a.notas || []).forEach(function (n) { mapaNotas[n.id] = n; });
    (b.notas || []).forEach(function (n) {
      var atual = mapaNotas[n.id];
      if (!atual || (n.atualizado || 0) > (atual.atualizado || 0)) { mapaNotas[n.id] = n; }
    });

    /* Lixeira: se a mesma nota esta nas duas listas, vence o que aconteceu por ultimo */
    var mapaLixeira = {};
    lixeira.forEach(function (item) {
      if (item && item.nota && item.nota.id) { mapaLixeira[item.nota.id] = item; }
    });
    Object.keys(mapaLixeira).forEach(function (id) {
      if (!mapaNotas[id]) { return; }
      if ((mapaNotas[id].atualizado || 0) > (mapaLixeira[id].apagadaEm || 0)) {
        delete mapaLixeira[id];
      } else {
        delete mapaNotas[id];
      }
    });

    var agora = Date.now();
    var notas = Object.keys(mapaNotas).map(function (id) { return mapaNotas[id]; })
      .sort(function (x, y) { return (y.atualizado || 0) - (x.atualizado || 0); });
    var itensLixeira = Object.keys(mapaLixeira).map(function (id) { return mapaLixeira[id]; })
      .filter(function (item) { return agora - (item.apagadaEm || 0) < TRINTA_DIAS; })
      .sort(function (x, y) { return (y.apagadaEm || 0) - (x.apagadaEm || 0); });

    var historicoMetas = remotoNovo ? (b.historicoMetas || []) : (a.historicoMetas || []);

    return { dados: dados, metas: metas, notas: notas, marcadores: marcadores, lixeira: itensLixeira, historicoMetas: historicoMetas };
  }

  /* ----- Enviar para a nuvem ----- */
  function enviar() {
    if (!usuario) { return; }
    var retrato = lerLocal();
    if (JSON.stringify(retrato).length > LIMITE) {
      dizer('Limite de espaço da nuvem atingido');
      mostrarAviso('Limite de espaço na nuvem atingido. Remova imagens grandes das notas.');
      return;
    }
    var agora = new Date().toISOString();
    cliente.from('estado_app').upsert(
      { user_id: usuario.id, dados: retrato, atualizado_em: agora },
      { onConflict: 'user_id' }
    ).then(function (r) {
      if (r.error) {
        dizer('Sem conexão: salvo só neste aparelho');
        return;
      }
      localStorage.setItem('apolo-sync-ultimo', agora);
      dizer('Salvo na nuvem');
    }, function () {
      dizer('Sem conexão: salvo só neste aparelho');
    });
  }

  function agendarEnvio() {
    if (!usuario) { return; }
    if (!pronto) { pendente = true; return; }
    dizer('Salvando...');
    clearTimeout(temporizador);
    temporizador = setTimeout(enviar, 3000);
  }

  /* Toda vez que o site grava um dos dados, agenda o envio */
  var setItemOriginal = Storage.prototype.setItem;
  Storage.prototype.setItem = function (chave) {
    setItemOriginal.apply(this, arguments);
    if (this === window.localStorage && !aplicando) {
      for (var k in CHAVES) {
        if (CHAVES[k] === chave) { agendarEnvio(); break; }
      }
    }
  };

  function recarregar() {
    var ultima = parseInt(sessionStorage.getItem('apolo-recarregou') || '0', 10);
    if (Date.now() - ultima < 15000) {
      dizer('Salvo na nuvem');
      return;
    }
    sessionStorage.setItem('apolo-recarregou', String(Date.now()));
    dizer('Atualizando seus dados...');
    location.reload();
  }

  /* ----- Ao entrar: traz da nuvem e junta com o que ja existe aqui ----- */
  function iniciar(user) {
    usuario = user;
    pronto = false;
    var mudou = false;

    /* Se estes dados eram de outra conta, nao misturar */
    var dono = localStorage.getItem('apolo-dono');
    if (dono && dono !== user.id) {
      limparLocal();
      localStorage.removeItem('apolo-sync-ultimo');
      mudou = true;
    }
    localStorage.setItem('apolo-dono', user.id);
    dizer('Sincronizando...');

    cliente.from('estado_app').select('dados, atualizado_em').eq('user_id', user.id).maybeSingle().then(function (r) {
      if (r.error) {
        pronto = true;
        dizer('Sem conexão: salvo só neste aparelho');
        if (mudou) { recarregar(); }
        return;
      }
      var local = lerLocal();
      var remoto = r.data;
      var final = local;
      if (remoto && remoto.dados) {
        var ultimo = localStorage.getItem('apolo-sync-ultimo');
        var remotoNovo = !ultimo || new Date(remoto.atualizado_em).getTime() > new Date(ultimo).getTime();
        final = mesclar(local, remoto.dados, remotoNovo);
        localStorage.setItem('apolo-sync-ultimo', remoto.atualizado_em);
      }
      if (canonico(local) !== canonico(final)) {
        gravarLocal(final);
        mudou = true;
      }
      pronto = true;
      if (mudou) { recarregar(); return; }
      var igual = remoto && remoto.dados && canonico(remoto.dados) === canonico(final);
      if (!igual || pendente) {
        pendente = false;
        enviar();
      } else {
        dizer('Salvo na nuvem');
      }
    }, function () {
      pronto = true;
      dizer('Sem conexão: salvo só neste aparelho');
    });
  }

  /* Fica de olho em quem entra e quem sai */
  cliente.auth.onAuthStateChange(function (evento, sessaoAuth) {
    if (evento === 'SIGNED_OUT') {
      usuario = null;
      pronto = false;
      dizer('');
      return;
    }
    if (sessaoAuth && sessaoAuth.user && (!usuario || usuario.id !== sessaoAuth.user.id)) {
      var pessoa = sessaoAuth.user;
      setTimeout(function () { iniciar(pessoa); }, 0);
    }
  });
})();