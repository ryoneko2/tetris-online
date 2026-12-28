(function(){
  const params=new URLSearchParams(location.search);
  const nonce=params.get('nonce');
  const action=params.get('action')||'login';
  const button=document.getElementById('loginButton');
  const status=document.getElementById('status');
  function show(message){status.textContent=message;}
  if(!nonce||!window.opener){button.disabled=true;show('認証情報を確認できません。この画面を閉じてゲームから開き直してください。');return;}
  if(!window.firebase||!firebase.apps||!firebase.apps.length){button.disabled=true;show('Firebase設定を読み込めませんでした。');return;}
  const auth=window.tetrisFirebaseAuth||firebase.auth();
  if(action==='logout'){
    button.hidden=true;
    show('Googleアカウントからログアウトしています...');
    auth.signOut().then(()=>{
      if(window.opener&&!window.opener.closed)window.opener.postMessage({type:'TETRIS_LOGOUT_SUCCESS',nonce},'*');
      show('ログアウトしました。この画面を閉じています...');
      setTimeout(()=>window.close(),300);
    }).catch(error=>{
      console.error('ログアウトエラー:',error);
      const message=error&&error.message?error.message:'不明なエラー';
      if(window.opener&&!window.opener.closed)window.opener.postMessage({type:'TETRIS_LOGOUT_ERROR',nonce,message},'*');
      show('ログアウトできませんでした: '+message);
    });
    return;
  }
  button.addEventListener('click',async function(){
    button.disabled=true;show('Googleログインを確認しています...');
    try{
      // 既存セッションがあれば再利用し、期限切れ前のIDトークンを更新する。
      let user=auth.currentUser;
      if(!user){
        const provider=new firebase.auth.GoogleAuthProvider();
        const result=await auth.signInWithPopup(provider);
        user=result.user;
      }
      if(!user)throw new Error('Googleアカウントを確認できませんでした。');
      const idToken=await user.getIdToken(true);
      const profile={uid:user.uid,displayName:user.displayName||'プレイヤー',name:user.displayName||'プレイヤー',email:user.email||''};
      if(!window.opener||window.opener.closed)throw new Error('ゲーム画面との接続が切れました。ゲーム画面からやり直してください。');
      window.opener.postMessage({type:'TETRIS_AUTH_SUCCESS',nonce,idToken,profile},'*');
      show('ログインに成功しました。この画面を閉じています...');
      setTimeout(()=>window.close(),300);
    }catch(error){
      console.error('Google認証エラー:',error);
      show('ログインできませんでした: '+(error&&error.message?error.message:'不明なエラー'));
      button.disabled=false;
    }
  });
})();
