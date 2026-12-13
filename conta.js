/* Apolo Study - conta de verdade (cadastro e login com o Supabase).
   Precisa vir depois do painel.js, do marcadores.js e da biblioteca do supabase-js. */

(function () {
  var SUPABASE_URL = 'https://pcokworapkmqdzhpgydg.supabase.co';
  var SUPABASE_CHAVE = 'sb_publishable_ibIWjQkUtsrGB_n3AXpN5w_QU9daqYP';
  /* Endereco do site publicado: para onde o link do e-mail leva a pessoa (troque quando tiver o dominio proprio) */
  var SITE_PUBLICO = 'https://apolostudyk3zl-lab.github.io/APOLO-STUDY-PROJETO/';

  if (typeof supabase === 'undefined' || !supabase.createClient) {
    console.warn('O Supabase nao carregou. Confira a internet e o index.html.');
    return;
  }

  /* A pessoa chegou por um link de e-mail? O Supabase deixa os dados no endereco da pagina. */
  var enderecoAuth = (location.hash + '&' + location.search).toLowerCase();
  var veioDoEmail = enderecoAuth.indexOf('access_token') >= 0 || enderecoAuth.indexOf('type=signup') >= 0 || enderecoAuth.indexOf('type=magiclink') >= 0;
  var linkRuim = enderecoAuth.indexOf('error_code=') >= 0 || enderecoAuth.indexOf('error=access_denied') >= 0;

  var cliente = supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE);
  window.apoloCliente = cliente; /* usado nos proximos passos (notas, estudo, metas) */

  function traduzirErro(erro) {
    var mensagem = ((erro && erro.message) || '').toLowerCase();
    var codigo = (erro && erro.code) || '';
    if (codigo === 'same_password' || mensagem.indexOf('different from the old password') >= 0) { return 'A nova senha precisa ser diferente da atual.'; }
    if (mensagem.indexOf('invalid login credentials') >= 0) { return 'E-mail ou senha incorretos.'; }
    if (mensagem.indexOf('already registered') >= 0 || codigo === 'user_already_exists') { return 'Esse e-mail já tem cadastro. Use a aba Entrar.'; }
    if (mensagem.indexOf('email not confirmed') >= 0) { return 'Confirme seu e-mail antes de entrar. Veja sua caixa de entrada.'; }
    if ((erro && erro.status === 429) || codigo === 'over_email_send_rate_limit' || codigo === 'over_request_rate_limit') {
      return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
    }
    if (mensagem.indexOf('password') >= 0) { return 'Senha fraca. Use pelo menos 8 caracteres.'; }
    if (mensagem.indexOf('fetch') >= 0 || mensagem.indexOf('network') >= 0) { return 'Sem conexão com o servidor. Verifique sua internet.'; }
    return 'Não foi possível concluir. Tente de novo em instantes.';
  }

  function ocupado(sim) {
    botaoEnviar.disabled = sim;
    botaoEnviar.textContent = sim ? 'Aguarde...' : (modoLogin === 'cadastro' ? 'Criar conta' : 'Entrar');
  }

  /* Pega o nome da pessoa no perfil (ou usa o que veio no cadastro) */
  function buscarNome(usuario, aoTerminar) {
    var padrao = (usuario.user_metadata && usuario.user_metadata.nome) || (usuario.email || '').split('@')[0];
    cliente.from('perfis').select('nome').eq('id', usuario.id).maybeSingle().then(function (r) {
      aoTerminar((r && r.data && r.data.nome) || padrao);
    }, function () {
      aoTerminar(padrao);
    });
  }

  /* Chamada pelo formulario de cadastro e login */
  window.contaEnviar = function (modo, nome, email, senha, faixa) {
    msg.textContent = '';
    ocupado(true);
    var promessa = modo === 'cadastro'
      ? cliente.auth.signUp({ email: email, password: senha, options: { data: { nome: nome, faixa_etaria: faixa }, emailRedirectTo: SITE_PUBLICO } })
      : cliente.auth.signInWithPassword({ email: email, password: senha });
    promessa.then(function (r) {
      ocupado(false);
      if (r.error) { msg.textContent = traduzirErro(r.error); return; }
      if (!r.data.session) {
        msg.textContent = 'Enviamos um e-mail de confirmação. Abra o link e depois entre na aba Entrar.';
        return;
      }
      buscarNome(r.data.user, function (nomeFinal) {
        mostrarAviso(modo === 'cadastro' ? 'Bem-vindo ao Apolo Study!' : 'Que bom te ver de volta!');
        entrarNoPainel(nomeFinal, r.data.user.email);
      });
    }, function (e) {
      ocupado(false);
      msg.textContent = traduzirErro(e);
    });
  };

  /* Sair de verdade: encerra a sessao no Supabase e depois limpa o painel */
  var sairOriginal = sair;
  var botaoSair = document.getElementById('item-sair');
  botaoSair.removeEventListener('click', sairOriginal);
  botaoSair.addEventListener('click', function () {
    sairOriginal();
    cliente.auth.signOut();
  });

  function encerrarLocal() {
    if (!sessao) { return; }
    sessao = null;
    try { localStorage.removeItem('apolo-sessao'); } catch (e) {}
    atualizarMenu();
    if (telaAtual === 'painel') { aplicarTela(null); }
  }

  /* Link do e-mail vencido ou ja usado: explica e leva para a tela de entrar */
  if (linkRuim) {
    history.replaceState(null, '', location.pathname);
    setTimeout(function () {
      irPara('login', 'entrar');
      msg.textContent = 'Esse link expirou ou já foi usado. Se você já confirmou o e-mail, é só entrar aqui.';
    }, 400);
  }

  /* Ao abrir o site: confere se existe uma sessao real guardada */
  cliente.auth.getSession().then(function (r) {
    var s = r && r.data ? r.data.session : null;
    if (!s) { encerrarLocal(); return; }
    buscarNome(s.user, function (nome) {
      if (veioDoEmail) {
        veioDoEmail = false;
        mostrarAviso('E-mail confirmado! Bem-vindo ao Apolo Study.');
        entrarNoPainel(nome, s.user.email);
        return;
      }
      var mudou = !sessao || sessao.nome !== nome;
      sessao = { nome: nome, email: s.user.email };
      try { localStorage.setItem('apolo-sessao', JSON.stringify(sessao)); } catch (e) {}
      atualizarMenu();
      if (mudou && telaAtual === 'painel') { montarPainel(); }
    });
  });

  /* Se a pessoa sair em outra aba, sai aqui tambem */
  cliente.auth.onAuthStateChange(function (evento) {
    if (evento === 'SIGNED_OUT') { encerrarLocal(); }
  });

  /* ----- Botao para ver ou esconder a senha ----- */
  function adicionarOlho(input) {
    var caixa = input.parentNode;
    if (!caixa.classList.contains('senha-caixa')) {
      caixa = document.createElement('div');
      caixa.className = 'senha-caixa';
      input.parentNode.insertBefore(caixa, input);
      caixa.appendChild(input);
    }
    var botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'ver-senha';
    botao.textContent = 'Mostrar';
    botao.setAttribute('aria-label', 'Mostrar ou esconder a senha');
    botao.addEventListener('click', function () {
      var mostrar = input.type === 'password';
      input.type = mostrar ? 'text' : 'password';
      botao.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    });
    caixa.appendChild(botao);
  }
  adicionarOlho(inputSenha);

  /* ----- Meu perfil: alterar senha ----- */
  var modalPerfil = document.createElement('div');
  modalPerfil.className = 'nota-modal';
  modalPerfil.id = 'perfil-modal';
  modalPerfil.setAttribute('aria-hidden', 'true');
  modalPerfil.innerHTML = [
    '<div class="nota-modal-caixa perfil-caixa">',
    '<div class="modal-topo">',
    '<h3 class="lixeira-titulo">Meu perfil</h3>',
    '<button type="button" class="mini-botao" id="perfil-fechar" aria-label="Fechar">&times;</button>',
    '</div>',
    '<p class="perfil-email" id="perfil-email"></p>',
    '<h4 class="perfil-sub">Alterar senha</h4>',
    '<div class="campo"><label for="senha-atual">Senha atual</label><div class="senha-caixa"><input type="password" id="senha-atual" autocomplete="current-password"></div></div>',
    '<div class="campo"><label for="senha-nova">Nova senha</label><div class="senha-caixa"><input type="password" id="senha-nova" autocomplete="new-password" placeholder="Mínimo de 8 caracteres"></div></div>',
    '<div class="campo"><label for="senha-repetir">Repita a nova senha</label><div class="senha-caixa"><input type="password" id="senha-repetir" autocomplete="new-password"></div></div>',
    '<p class="msg" id="perfil-msg"></p>',
    '<button class="enviar" id="senha-salvar" type="button">Alterar senha</button>',
    '</div>'
  ].join('');
  telaPainel.appendChild(modalPerfil);
  adicionarOlho(document.getElementById('senha-atual'));
  adicionarOlho(document.getElementById('senha-nova'));
  adicionarOlho(document.getElementById('senha-repetir'));

  var perfilMsg = document.getElementById('perfil-msg');

  function abrirPerfil() {
    fecharMiniJanela();
    document.getElementById('perfil-email').textContent = sessao ? sessao.email : '';
    var campos = ['senha-atual', 'senha-nova', 'senha-repetir'];
    for (var c = 0; c < campos.length; c++) {
      var el = document.getElementById(campos[c]);
      el.value = '';
      el.type = 'password';
    }
    var olhos = modalPerfil.querySelectorAll('.ver-senha');
    for (var o = 0; o < olhos.length; o++) { olhos[o].textContent = 'Mostrar'; }
    perfilMsg.textContent = '';
    modalPerfil.classList.add('aberta');
    modalPerfil.setAttribute('aria-hidden', 'false');
  }

  function fecharPerfil() {
    modalPerfil.classList.remove('aberta');
    modalPerfil.setAttribute('aria-hidden', 'true');
  }

  /* O item Meu perfil do menu passa a abrir esta janela (troca o aviso "em breve") */
  var itemPerfil = document.getElementById('item-perfil');
  var itemPerfilNovo = itemPerfil.cloneNode(true);
  itemPerfilNovo.textContent = 'Meu perfil';
  itemPerfil.parentNode.replaceChild(itemPerfilNovo, itemPerfil);
  itemPerfilNovo.addEventListener('click', abrirPerfil);

  document.getElementById('perfil-fechar').addEventListener('click', fecharPerfil);
  modalPerfil.addEventListener('click', function (e) {
    if (e.target === modalPerfil) { fecharPerfil(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { fecharPerfil(); }
  });

  document.getElementById('senha-salvar').addEventListener('click', function () {
    var botaoSalvar = this;
    var atual = document.getElementById('senha-atual').value;
    var nova = document.getElementById('senha-nova').value;
    var repetir = document.getElementById('senha-repetir').value;
    perfilMsg.textContent = '';
    if (!sessao) { perfilMsg.textContent = 'Entre na sua conta para alterar a senha.'; return; }
    if (!atual || !nova || !repetir) { perfilMsg.textContent = 'Preencha os três campos.'; return; }
    if (nova.length < 8) { perfilMsg.textContent = 'A nova senha precisa ter pelo menos 8 caracteres.'; return; }
    if (nova !== repetir) { perfilMsg.textContent = 'As senhas novas não são iguais.'; return; }
    if (nova === atual) { perfilMsg.textContent = 'A nova senha precisa ser diferente da atual.'; return; }
    botaoSalvar.disabled = true;
    botaoSalvar.textContent = 'Aguarde...';
    function liberar() {
      botaoSalvar.disabled = false;
      botaoSalvar.textContent = 'Alterar senha';
    }
    /* Primeiro confere a senha atual, depois troca */
    cliente.auth.signInWithPassword({ email: sessao.email, password: atual }).then(function (r) {
      if (r.error) {
        liberar();
        perfilMsg.textContent = 'A senha atual está incorreta.';
        return;
      }
      return cliente.auth.updateUser({ password: nova }).then(function (r2) {
        liberar();
        if (r2.error) { perfilMsg.textContent = traduzirErro(r2.error); return; }
        mostrarAviso('Senha alterada com sucesso!');
        fecharPerfil();
      });
    }).catch(function (e) {
      liberar();
      perfilMsg.textContent = traduzirErro(e);
    });
  });
})();
