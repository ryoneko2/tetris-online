(function(){
  const params = new URLSearchParams(location.search);
  const nonce = params.get('nonce');
  const action = params.get('action') || 'login';
  const button = document.getElementById('loginButton');
  const status = document.getElementById('status');

  function show(message){
    if(status) status.textContent = message;
  }

  function finish(type, extra = {}){
    if(!window.opener || window.opener.closed){
      throw new Error('ゲーム画面との接続がありません。ゲーム画面からやり直してください。');
    }
    window.opener.postMessage({type, nonce, ...extra}, '*');
    show(type === 'TETRIS_LOGOUT_SUCCESS'
      ? 'ログアウトしました。この画面を閉じています...'
      : 'ログインに成功しました。この画面を閉じています...');
    setTimeout(() => window.close(), 400);
  }

  if(!nonce || !window.opener){
    if(button) button.disabled = true;
    show('認証情報を確認できません。この画面を閉じてゲームから開き直してください。');
    return;
  }

  if(!window.firebase || !firebase.apps || !firebase.apps.length){
    if(button) button.disabled = true;
    show('Firebase設定を読み込めませんでした。');
    return;
  }

  const auth = window.tetrisFirebaseAuth || firebase.auth();

  // ログアウト要求ではGoogleログイン画面を表示せず、Firebaseセッションを終了する。
  if(action === 'logout'){
    if(button) button.style.display = 'none';
    show('Googleアカウントからログアウトしています...');
    auth.signOut().then(() => {
      finish('TETRIS_LOGOUT_SUCCESS');
    }).catch(error => {
      console.error('Googleログアウトエラー:', error);
      show('ログアウトできませんでした: ' + (error && error.message ? error.message : '不明なエラー'));
      if(button){
        button.style.display = '';
        button.disabled = false;
        button.textContent = '閉じる';
        button.onclick = () => window.close();
      }
    });
    return;
  }

  if(!button){
    show('ログインボタンが見つかりません。');
    return;
  }

  button.textContent = 'Googleでログイン';
  button.addEventListener('click', async function(){
    button.disabled = true;
    show('Googleアカウントを選択してください...');

    try{
      const provider = new firebase.auth.GoogleAuthProvider();

      // 毎回Googleのアカウント選択画面を表示する。
      provider.setCustomParameters({prompt: 'select_account'});

      // currentUserを再利用せず、選択したGoogleアカウントでログインする。
      const result = await auth.signInWithPopup(provider);
      const user = result.user;

      if(!user) throw new Error('Googleアカウントを確認できませんでした。');

      const idToken = await user.getIdToken(true);
      const profile = {
        uid: user.uid,
        displayName: user.displayName || 'プレイヤー',
        name: user.displayName || 'プレイヤー',
        email: user.email || ''
      };

      finish('TETRIS_AUTH_SUCCESS', {idToken, profile});
    }catch(error){
      console.error('Google認証エラー:', error);
      show('ログインできませんでした: ' + (error && error.message ? error.message : '不明なエラー'));
      button.disabled = false;
    }
  });
})();
