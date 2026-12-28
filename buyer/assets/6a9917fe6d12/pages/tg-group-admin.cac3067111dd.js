(function () {
      var API_BASE = 'https://agoramarketapi.purrtechllc.com/api';
      var TARGET_PATH = '/tg/group/admin';
      var statusEl = document.getElementById('status');

      function setStatus(text) {
        if (statusEl) statusEl.textContent = text;
      }
      function allowsLegacyHostAuth() {
        return !!window.AgoraLegacyAuth && window.AgoraLegacyAuth.allows();
      }

      var tg = window.Telegram && window.Telegram.WebApp;
      if (!tg) {
        setStatus('請在 Telegram 中開啟此頁。');
        return;
      }

      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') {
        tg.disableVerticalSwipes();
      }

      var initData = String(tg.initData || '').trim();
      if (!initData) {
        setStatus('無法取得 Telegram 身分資訊。');
        return;
      }

      function resolveTargetPath() {
        var startParam = String(tg.initDataUnsafe && tg.initDataUnsafe.start_param || '').trim();
        if (startParam.indexOf('partner_invite_') === 0) {
          var token = startParam.substring('partner_invite_'.length);
          if (token) return TARGET_PATH + '?invite=' + encodeURIComponent(token);
        }
        return TARGET_PATH;
      }

      (async function () {
        try {
          setStatus('正在驗證 Telegram 身分...');
          if (!allowsLegacyHostAuth()) {
            setStatus('請返回商城繼續目前的登入，或更新後重新開啟。');
            return;
          }
          var resp = await fetch(API_BASE + '/auth/telegram-webapp/exchange-jwt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData: initData }),
          });
          if (!resp.ok) {
            console.error('[tg/group/admin] auth failed: endpoint=exchange-jwt status=' + resp.status);
            setStatus('登入失敗 (' + resp.status + ')');
            return;
          }

          var json = await resp.json();
          var body = json.data != null ? json.data : json;
          var jwt = String(body.jwt || body.token || body.accessToken || '').trim();
          if (!jwt) {
            setStatus('登入失敗（無 token）');
            return;
          }

          var userInfo = body.userInfo || body || {};
          var userId = String(userInfo.id || userInfo.userId || body.userId || '');
          var userRole = String(userInfo.role || body.role || 'USER').toUpperCase();

          if (!allowsLegacyHostAuth()) {
            setStatus('登入狀態已變更，請返回商城繼續。');
            return;
          }
          window.AgoraLegacyAuth.setItem('_tg_store_jwt', jwt);
          window.AgoraLegacyAuth.setItem('_tg_store_issued_at', String(Date.now()));
          window.AgoraLegacyAuth.setItem('_tg_store_uid', userId);
          window.AgoraLegacyAuth.setItem('_tg_store_role', userRole);
          var targetPath = resolveTargetPath();
          window.AgoraLegacyAuth.setItem('_tg_store_target_path', targetPath);
          window.AgoraLegacyAuth.removeItem('_tg_store_ref');

          setStatus('正在進入群主管理...');
          window.AgoraLegacyAuth.requireActive();
          window.location.replace('/#' + targetPath);
        } catch (err) {
          console.error('[tg/group/admin] error: errorType=' + ((err && err.name) || 'UnknownError'));
          setStatus('載入錯誤，請重試。');
        }
      })();
    })();
