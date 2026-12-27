(function () {
      var API_BASE = 'https://agoramarketapi.purrtechllc.com/api';
      var statusEl = document.getElementById('status');
      function setStatus(t) { if (statusEl) statusEl.textContent = t; }
      function allowsLegacyHostAuth() {
        return !!window.AgoraLegacyAuth && window.AgoraLegacyAuth.allows();
      }

      var SWITCH_QUESTION = {
        'zh-TW': '這個連結要用另一個 Telegram 帳號進入遊戲，下注會記在那個帳號上。\n確定要切換嗎？',
        'zh-CN': '这个链接要用另一个 Telegram 账号进入游戏，下注会记在那个账号上。\n确定要切换吗？',
        'en': 'This link would play as another Telegram account, and bets would count for that account.\nSwitch accounts?',
        'th': 'ลิงก์นี้จะเข้าเกมด้วยบัญชี Telegram อื่น และเดิมพันจะนับเป็นของบัญชีนั้น\nต้องการสลับบัญชีหรือไม่',
      };
      // SharedPreferences stores a JSON string; the old aliases store it as is.
      function stored(key) {
        var raw = window.localStorage.getItem(key) || '';
        try {
          if (raw.charAt(0) === '"') raw = String(JSON.parse(raw));
        } catch (_) {}
        return raw;
      }
      // Unverified on purpose: it only decides whether to ask.
      function subjectOf(token) {
        try {
          var part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
          while (part.length % 4) part += '=';
          var subject = JSON.parse(window.atob(part)).sub;
          return typeof subject === 'string' && subject ? subject : null;
        } catch (_) {
          return null;
        }
      }
      // Anyone's link can carry their own launch data to this page.
      function allowsAccount(jwt) {
        var held = ['flutter.auth_token', 'flutter.refresh_token', 'access_token', 'refresh_token']
          .map(stored).filter(Boolean);
        var next = subjectOf(jwt);
        if (!held.length || (next && held.every(function (token) { return subjectOf(token) === next; }))) return true;
        var saved = stored('flutter.language');
        var language = /^en/.test(saved) ? 'en' : /^th/.test(saved) ? 'th' : saved === 'zh-CN' ? 'zh-CN' : 'zh-TW';
        try {
          return window.confirm(SWITCH_QUESTION[language]);
        } catch (_) {
          return false;
        }
      }

      var tg = window.Telegram && window.Telegram.WebApp;
      if (!tg) { setStatus('請在 Telegram 中開啟'); return; }
      tg.ready();
      tg.expand();

      var initData = String(tg.initData || '').trim();
      if (!initData) { setStatus('無法取得 Telegram 身分資訊'); return; }

      (async function () {
        try {
          setStatus('驗證身分中...');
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
            console.error('[tg/slot] auth failed: endpoint=exchange-jwt status=' + resp.status);
            setStatus('登入失敗 (' + resp.status + ')');
            return;
          }
          var json = await resp.json();
          var body = json.data != null ? json.data : json;
          var jwt = String(body.jwt || body.token || body.accessToken || '').trim();
          if (!jwt) { setStatus('登入失敗（無 token）'); return; }

          // Before the token is used for anything.
          if (!allowsAccount(jwt)) {
            // An earlier visit's hand-over goes too.
            ['_flutter_game_jwt', '_flutter_game_balance', '_flutter_game_api_base',
              '_flutter_game_id', '_flutter_game_tg_safe_top'].forEach(function (key) {
              window.AgoraLegacyAuth.removeItem(key);
            });
            setStatus('已取消，保留目前的登入。');
            return;
          }

          var userInfo = body.userInfo || body || {};
          var balance = Number(
            userInfo.balance != null ? userInfo.balance :
            body.balance != null ? body.balance : 0
          );
          if (isNaN(balance)) balance = 0;

          if (!allowsLegacyHostAuth()) {
            setStatus('登入狀態已變更，請返回商城繼續。');
            return;
          }
          // exchange-jwt may not include balance — fetch real balance from /auth/me
          setStatus('取得餘額中...');
          try {
            var meResp = await fetch(API_BASE + '/auth/me', {
              headers: { 'Authorization': 'Bearer ' + jwt },
            });
            if (meResp.ok) {
              var meJson = await meResp.json();
              var meBody = meJson.data != null ? meJson.data : meJson;
              var meUser = meBody.userInfo || meBody || {};
              var realBal = Number(
                meUser.balance != null ? meUser.balance :
                meBody.balance != null ? meBody.balance : balance
              );
              if (!isNaN(realBal)) balance = realBal;
            }
          } catch (_) {}

          // Read TG safe area before navigating away (unavailable after redirect)
          var safeTop = 0;
          try {
            safeTop = (tg.safeAreaInsets && tg.safeAreaInsets.top || 0) +
                      (tg.contentSafeAreaInsets && tg.contentSafeAreaInsets.top || 0);
          } catch (_) {}

          // Store for flutter_adapter.js self-host path
          if (!allowsLegacyHostAuth()) {
            setStatus('登入狀態已變更，請返回商城繼續。');
            return;
          }
          window.AgoraLegacyAuth.setItem('_flutter_game_jwt',         jwt);
          window.AgoraLegacyAuth.setItem('_flutter_game_balance',     balance.toFixed(4));
          window.AgoraLegacyAuth.setItem('_flutter_game_api_base',    API_BASE);
          window.AgoraLegacyAuth.setItem('_flutter_game_id',          'moon_dance');
          window.AgoraLegacyAuth.setItem('_flutter_game_tg_safe_top', String(safeTop));

          setStatus('進入遊戲中...');
          // Use ?hosted=1 so viewport_manager enables the TG safe-area offset logic.
          // flutter_adapter.js treats hosted=1 the same as flutter=1 for self-host transport.
          window.AgoraLegacyAuth.requireActive();
          window.location.replace('/games/moon_dance/index.html?hosted=1&_ts=' + Date.now());
        } catch (err) {
          console.error('[tg/slot] error: errorType=' + ((err && err.name) || 'UnknownError'));
          setStatus('載入錯誤，請重試');
        }
      })();
    })();
