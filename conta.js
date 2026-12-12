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
})();