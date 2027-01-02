(function () {
      var API_BASE = 'https://agoramarketapi.purrtechllc.com/api';
      function allowsLegacyHostAuth() {
        return !!window.AgoraLegacyAuth && window.AgoraLegacyAuth.allows();
      }
      var USDT_TELEMETRY_ENDPOINT =
        API_BASE + '/public/traffic/usdt-landing/events';
      var DESKTOP_CACHE_VERSION_KEY = '_tg_store_runtime_cache_sha';
      var statusEl = document.getElementById('status');
      var recoveryActionsEl = document.getElementById('recovery-actions');
      var retryButtonEl = document.getElementById('retry-button');
      var returnBotButtonEl = document.getElementById('return-bot-button');
      var errorCodeEl = document.getElementById('error-code');
      var startupStage = 'bootstrap';
      var demoLocale = 'zh-Hant';
      var frontendSha = (function () {
        try {
          var meta = document.querySelector('meta[name="agora-frontend-sha"]');
          var value = String((meta && meta.content) || '').trim();
          return /^[0-9a-f]{40}$/i.test(value) ? value.toLowerCase() : 'local';
        } catch (_) {
          return 'local';
        }
      })();
      function setStatus(t) { if (statusEl) statusEl.textContent = t; }
      function localeForDemoRoute(route) {
        var normalized = String(route || '').trim().toLowerCase();
        if (normalized === 'marketplace_demo_en') return 'en';
        if (normalized === 'marketplace_demo_th') return 'th';
        return 'zh-Hant';
      }
      function useDemoLocale(route) {
        demoLocale = localeForDemoRoute(route);
        document.documentElement.lang = demoLocale;
      }
      function localizedStatus(zhHant, english, thai) {
        if (demoLocale === 'en') return english;
        if (demoLocale === 'th') return thai;
        return zhHant;
      }
      function safeErrorCode(value) {
        var normalized = String(value || 'UNKNOWN')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_]+/g, '_')
          .replace(/^_+|_+$/g, '');
        return (normalized || 'UNKNOWN').slice(0, 48);
      }
      function showRecoveryActions(code) {
        if (!recoveryActionsEl) return;
        if (retryButtonEl) {
          retryButtonEl.textContent = localizedStatus(
            '重新嘗試',
            'Try again',
            'ลองอีกครั้ง'
          );
          retryButtonEl.onclick = function () { window.location.reload(); };
        }
        if (returnBotButtonEl) {
          returnBotButtonEl.textContent = localizedStatus(
            '返回 Bot',
            'Return to bot',
            'กลับไปที่บอต'
          );
          returnBotButtonEl.onclick = function () {
            try {
              var currentWebApp = window.Telegram && window.Telegram.WebApp;
              var hasTelegramContext = Boolean(
                String(currentWebApp && currentWebApp.initData || '').trim()
              );
              if (hasTelegramContext &&
                  currentWebApp &&
                  typeof currentWebApp.close === 'function') {
                currentWebApp.close();
                return;
              }
            } catch (_) {}
            window.location.assign('https://t.me/agora_login_bot');
          };
        }
        if (errorCodeEl) {
          errorCodeEl.textContent = localizedStatus(
            '錯誤編號：',
            'Error code: ',
            'รหัสข้อผิดพลาด: '
          ) + safeErrorCode(code);
        }
        recoveryActionsEl.hidden = false;
      }
      function safeErrorName(err) {
        try {
          var name = String((err && err.name) || 'UnknownError');
          return /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(name)
            ? name
            : 'UnknownError';
        } catch (_) {
          return 'UnknownError';
        }
      }
      function logStageError(level, stage, err) {
        try {
          var message = '[tg/store] stage=' + stage +
            ' errorType=' + safeErrorName(err) +
            ' frontendSha=' + frontendSha;
          if (level === 'warn') {
            console.warn(message);
          } else {
            console.error(message);
          }
        } catch (_) {}
      }
      function parseQuery(value) {
        var out = {};
        if (!value) return out;
        var search = String(value);
        if (search.charAt(0) === '?') search = search.slice(1);
        if (!search) return out;
        var params = new URLSearchParams(search);
        params.forEach(function (paramValue, key) {
          out[key] = paramValue;
        });
        return out;
      }
      function eventId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
          return window.crypto.randomUUID();
        }
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (token) {
          var random = Math.floor(Math.random() * 16);
          var value = token === 'x' ? random : (random & 0x3) | 0x8;
          return value.toString(16);
        });
      }
      function postStartappReceived(event, attempt) {
        return Promise.resolve().then(function () {
          return fetch(USDT_TELEMETRY_ENDPOINT, {
            method: 'POST',
            mode: 'cors',
            credentials: 'omit',
            cache: 'no-store',
            keepalive: true,
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(event),
          });
        }).then(function (response) {
          if (!response.ok) throw new Error('telemetry status ' + response.status);
          return response.json();
        }).catch(function (err) {
          if (attempt >= 1) {
            logStageError('warn', 'startapp_telemetry', err);
            return null;
          }
          return new Promise(function (resolve) {
            setTimeout(function () {
              resolve(postStartappReceived(event, attempt + 1));
            }, 250);
          });
        });
      }
      function recordStartappReceived(routeTarget) {
        if (!routeTarget || routeTarget.probe) return Promise.resolve(null);
        try {
          var routing = window.TgStoreRouting;
          if (!routing || typeof routing.buildStartappReceivedEvent !== 'function') {
            logStageError('warn', 'startapp_event_builder', {
              name: 'LegacyRoutingApiError',
            });
            return Promise.resolve(null);
          }
          var event = routing.buildStartappReceivedEvent(
            routeTarget,
            eventId()
          );
          if (!event) return Promise.resolve(null);
          return Promise.resolve(postStartappReceived(event, 0)).catch(function (err) {
            logStageError('warn', 'startapp_telemetry', err);
            return null;
          });
        } catch (err) {
          logStageError('warn', 'startapp_event_builder', err);
          return Promise.resolve(null);
        }
      }
      function detachOptionalTask(task, stage) {
        Promise.resolve(task).catch(function (err) {
          logStageError('warn', stage, err);
        });
      }
      function readInitDataSummary(initData) {
        var params = parseQuery(initData);
        return {
          present: Boolean(initData),
          startParam: params.start_param || '',
          hasHash: Boolean(params.hash),
          hasUser: Boolean(params.user),
          hasAuthDate: Boolean(params.auth_date),
        };
      }
      function buildProbeEvidence(routeTarget, tg, authBody, authResult) {
        var locationParams = parseQuery(window.location.search);
        return {
          capturedAt: new Date().toISOString(),
          source: 'tg-store-ref-probe',
          location: {
            searchKeys: Object.keys(locationParams).sort(),
            startapp: locationParams.startapp || '',
            tgWebAppStartParam: locationParams.tgWebAppStartParam || '',
          },
          telegramRuntime: {
            hasWebApp: Boolean(tg),
            initDataUnsafeStartParam: String((tg.initDataUnsafe || {}).start_param || ''),
            initDataSummary: readInitDataSummary(String(tg.initData || '')),
          },
          resolvedRoute: {
            route: routeTarget.route,
            ref: routeTarget.ref,
            referrerGroupId: routeTarget.referrerGroupId,
            targetPath: routeTarget.targetPath,
            hashTarget: routeTarget.hashTarget,
          },
          authRequest: {
            endpoint: '/api/auth/telegram-webapp/exchange-jwt',
            initData: '<redacted>',
            sentReferrerGroupId: Object.prototype.hasOwnProperty.call(authBody, 'referrerGroupId'),
            referrerGroupId: authBody.referrerGroupId == null ? null : authBody.referrerGroupId,
          },
          authResponse: authResult,
        };
      }
      function hasTelegramVersion(webApp, version) {
        try {
          return typeof webApp.isVersionAtLeast === 'function' &&
            webApp.isVersionAtLeast(version) === true;
        } catch (_) {
          return false;
        }
      }
      function isMobileTelegramWebApp(webApp) {
        try {
          var platform = String(webApp && webApp.platform || '').toLowerCase();
          if (platform === 'ios' || platform === 'android' || platform === 'android_x') {
            return true;
          }
          if (platform === 'tdesktop' || platform === 'weba' || platform === 'webk' ||
              platform === 'macos' || platform === 'windows' || platform === 'linux') {
            return false;
          }
        } catch (_) {}
        try {
          var ua = String(navigator.userAgent || '');
          if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
        } catch (_) {}
        try {
          return window.matchMedia &&
            window.matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
        } catch (_) {
          return false;
        }
      }
      function isTelegramDesktopWebApp(webApp) {
        try {
          var platform = String(webApp && webApp.platform || '').toLowerCase();
          if (platform === 'tdesktop' || platform === 'windows' ||
              platform === 'macos' || platform === 'linux') return true;
          if (platform === 'ios' || platform === 'android' ||
              platform === 'android_x' || platform === 'weba' ||
              platform === 'webk') return false;
        } catch (_) {}
        try {
          var ua = String(navigator.userAgent || '');
          return /TelegramDesktop/i.test(ua) ||
            (/Windows NT/i.test(ua) && /Edg\//i.test(ua));
        } catch (_) {
          return false;
        }
      }
      function persistTelegramEntryContext(webApp) {
        try {
          if (webApp && webApp.initData) {
            try {
              sessionStorage.setItem('_agora_tg_sdk_entry_until', String(Date.now() + 60000));
            } catch (_) {}
          }
          var platform = String(webApp && webApp.platform || '').trim().toLowerCase();
          var visualViewport = window.visualViewport;
          var serializedContext = JSON.stringify({
            desktop: isTelegramDesktopWebApp(webApp),
            platform: platform,
            visualViewportWidth: Number(
              visualViewport && visualViewport.width || 0
            ),
            visualViewportHeight: Number(
              visualViewport && visualViewport.height || 0
            ),
            viewportStableHeight: Number(
              webApp && (webApp.viewportStableHeight || webApp.viewportHeight) || 0
            ),
            expiresAt: Date.now() + (12 * 60 * 60 * 1000)
          });
          var persisted = false;
          try {
            sessionStorage.setItem('_tg_store_entry_context', serializedContext);
            persisted = true;
          } catch (err) {
            logStageError('warn', 'entry_context_session_storage', err);
          }
          try {
            localStorage.setItem('_tg_store_entry_context', serializedContext);
            persisted = true;
          } catch (err) {
            logStageError('warn', 'entry_context_local_storage', err);
          }
          return persisted;
        } catch (err) {
          logStageError('warn', 'entry_context_storage', err);
          return false;
        }
      }
      function persistHostSession(routeTarget, jwt, userId, userRole, themeMode) {
        try {
          window.AgoraLegacyAuth.setItem('_tg_store_jwt', jwt);
          window.AgoraLegacyAuth.setItem('_tg_store_issued_at', String(Date.now()));
          window.AgoraLegacyAuth.setItem('_tg_store_uid', userId);
          window.AgoraLegacyAuth.setItem('_tg_store_role', userRole);
          window.AgoraLegacyAuth.setItem('_tg_store_target_path', routeTarget.targetPath);
          if (themeMode) {
            window.AgoraLegacyAuth.setItem('_tg_store_theme', themeMode);
          } else {
            window.AgoraLegacyAuth.removeItem('_tg_store_theme');
          }
          if (routeTarget.ref) {
            window.AgoraLegacyAuth.setItem('_tg_store_ref', routeTarget.ref);
          } else {
            window.AgoraLegacyAuth.removeItem('_tg_store_ref');
          }
          return true;
        } catch (err) {
          // Telegram Desktop may temporarily deny or reset origin storage.
          // The Flutter shell can still authenticate directly with initData,
          // so storage is an optimization and must never block storefront entry.
          logStageError('warn', 'session_storage', err);
          return false;
        }
      }
      async function resetTelegramDesktopRuntimeCache(webApp) {
        if (!isTelegramDesktopWebApp(webApp)) return;

        var versionMarker = frontendSha === 'local' ? '' : frontendSha;
        if (versionMarker) {
          try {
            if (window.localStorage &&
                typeof window.localStorage.getItem === 'function' &&
                String(window.localStorage.getItem(DESKTOP_CACHE_VERSION_KEY) || '')
                  .trim().toLowerCase() === versionMarker) {
              return;
            }
          } catch (err) {
            logStageError('warn', 'desktop_cache_version_read', err);
          }
        }

        var cleanupSucceeded = true;

        try {
          if (navigator.serviceWorker &&
              typeof navigator.serviceWorker.getRegistrations === 'function') {
            var registrations = await navigator.serviceWorker.getRegistrations();
            await Promise.all(registrations.map(function (registration) {
              // The push-only worker has no Flutter cache or document control.
              var pushScope = new URL('/push/', window.location.href).href;
              var pushScript = new URL('/push/worker.js', window.location.href).href;
              if (registration.scope === pushScope &&
                  [registration.active, registration.waiting, registration.installing]
                    .filter(Boolean).length > 0 &&
                  [registration.active, registration.waiting, registration.installing]
                    .filter(Boolean).every(function (worker) { return worker.scriptURL === pushScript; })) return;
              return registration.unregister();
            }));
          }
        } catch (err) {
          cleanupSucceeded = false;
          logStageError('warn', 'desktop_service_worker_reset', err);
        }

        try {
          if (window.caches && typeof window.caches.keys === 'function') {
            var cacheNames = await window.caches.keys();
            await Promise.all(cacheNames
              .filter(function (cacheName) { return /^agora-/i.test(cacheName); })
              .map(function (cacheName) { return window.caches.delete(cacheName); }));
          }
        } catch (err) {
          cleanupSucceeded = false;
          logStageError('warn', 'desktop_cache_reset', err);
        }

        if (cleanupSucceeded && versionMarker) {
          try {
            if (window.localStorage &&
                typeof window.localStorage.setItem === 'function') {
              window.localStorage.setItem(DESKTOP_CACHE_VERSION_KEY, versionMarker);
            }
          } catch (err) {
            logStageError('warn', 'desktop_cache_version_write', err);
          }
        }
      }
      function redirectToStore(hashTarget) {
        if (!allowsLegacyHostAuth()) {
          setStatus('登入狀態已變更，請返回商城繼續。');
          return;
        }
        try {
          window.location.replace(hashTarget);
          return;
        } catch (err) {
          logStageError('warn', 'store_redirect_replace', err);
        }

        try {
          window.location.assign(hashTarget);
          return;
        } catch (err) {
          logStageError('warn', 'store_redirect_assign', err);
        }

        // Last same-origin fallback for embedded WebViews that reject direct
        // location navigation but still allow history mutation + reload.
        window.history.replaceState(null, '', hashTarget);
        window.location.reload();
      }
      function requestTelegramViewport(webApp, reason) {
        try {
          if (!webApp) return;
          if (typeof webApp.ready === 'function') webApp.ready();
          var isMobileWebApp = isMobileTelegramWebApp(webApp);
          if (isMobileWebApp && typeof webApp.expand === 'function') {
            webApp.expand();
          }
          if (hasTelegramVersion(webApp, '7.7') &&
              typeof webApp.disableVerticalSwipes === 'function') {
            webApp.disableVerticalSwipes();
          }
          if (isMobileWebApp &&
              hasTelegramVersion(webApp, '8.0') &&
              typeof webApp.requestFullscreen === 'function') {
            webApp.requestFullscreen();
          }
          window.__agoraTelegramViewportRequested = reason;
        } catch (_) {}
      }
      function readTelegramThemeMode(webApp) {
        try {
          var colorScheme = String(webApp && webApp.colorScheme || '').trim().toLowerCase();
          if (colorScheme === 'dark' || colorScheme === 'light') return colorScheme;
        } catch (_) {}
        try {
          var params = (webApp && webApp.themeParams) || {};
          var bg = String(params.bg_color || params.secondary_bg_color || '').trim().toLowerCase();
          if (bg && /^#?[0-9a-f]{6}$/.test(bg)) {
            var hex = bg.charAt(0) === '#' ? bg.slice(1) : bg;
            var r = parseInt(hex.slice(0, 2), 16);
            var g = parseInt(hex.slice(2, 4), 16);
            var b = parseInt(hex.slice(4, 6), 16);
            var luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
            return luminance < 0.5 ? 'dark' : 'light';
          }
        } catch (_) {}
        return '';
      }
      function showProbeEvidence(evidence, continueFn) {
        if (statusEl) statusEl.style.display = 'none';
        var panel = document.createElement('main');
        panel.className = 'probe-panel';
        var title = document.createElement('h1');
        title.textContent = 'TG Referrer Probe';
        var note = document.createElement('p');
        note.textContent = 'Sanitized runtime evidence. initData, JWT, bot tokens, and API keys are redacted.';
        var pre = document.createElement('pre');
        pre.textContent = JSON.stringify(evidence, null, 2);
        var actions = document.createElement('div');
        actions.className = 'probe-actions';
        var copy = document.createElement('button');
        copy.textContent = 'Copy Evidence';
        copy.onclick = async function () {
          try {
            await navigator.clipboard.writeText(pre.textContent);
            copy.textContent = 'Copied';
          } catch (_) {
            copy.textContent = 'Copy Failed';
          }
        };
        actions.appendChild(copy);
        if (typeof continueFn === 'function') {
          var next = document.createElement('button');
          next.className = 'secondary';
          next.textContent = 'Continue';
          next.onclick = continueFn;
          actions.appendChild(next);
        }
        panel.appendChild(title);
        panel.appendChild(note);
        panel.appendChild(pre);
        panel.appendChild(actions);
        document.body.innerHTML = '';
        document.body.appendChild(panel);
      }

      var locationParams = parseQuery(window.location.search);
      var tg = window.Telegram && window.Telegram.WebApp;
      var initialRoute = String(
        (tg && (tg.initDataUnsafe || {}).start_param) ||
        locationParams.startapp ||
        locationParams.start ||
        ''
      );
      useDemoLocale(initialRoute);
      if (!tg) {
        setStatus(localizedStatus(
          '請在 Telegram 中開啟',
          'Please open this in Telegram',
          'โปรดเปิดหน้านี้ใน Telegram'
        ));
        showRecoveryActions('TG_RUNTIME_MISSING');
        return;
      }
      requestTelegramViewport(tg, 'tg-store-startup');
      setTimeout(function () { requestTelegramViewport(tg, 'tg-store-retry-250ms'); }, 250);
      setTimeout(function () { requestTelegramViewport(tg, 'tg-store-retry-900ms'); }, 900);

      var initData = String(tg.initData || '').trim();
      if (!initData) {
        setStatus(localizedStatus(
          '無法取得 Telegram 身分資訊',
          'Unable to read Telegram identity',
          'ไม่สามารถอ่านข้อมูลประจำตัว Telegram ได้'
        ));
        showRecoveryActions('TG_INIT_DATA_MISSING');
        return;
      }

      (async function () {
        var readiness = window.AgoraStorefrontReadiness;
        var launchContext = null;
        var authClientContext = null;
        var hostJwtAuthPath = null;
        var authOutcomeRecorded = false;
        try {
          startupStage = 'route_resolution';
          var routeTarget = window.TgStoreRouting.resolveTarget({
            search: window.location.search,
            initDataUnsafe: tg.initDataUnsafe || {},
          });
          useDemoLocale(routeTarget.route);

          try {
            if (readiness && typeof readiness.beginLaunch === 'function') {
              launchContext = readiness.beginLaunch(window, {
                probe: routeTarget.probe,
                targetPath: routeTarget.targetPath,
              });
              authClientContext = {
                clientPlatform: String(tg.platform || 'unknown').trim().toLowerCase(),
                clientVersion: frontendSha,
              };
              hostJwtAuthPath = readiness.AUTH_PATHS && readiness.AUTH_PATHS.hostJwt;
              if (launchContext && hostJwtAuthPath &&
                  typeof readiness.recordAuthStarted === 'function') {
                detachOptionalTask(
                  readiness.recordAuthStarted(
                    window,
                    launchContext,
                    hostJwtAuthPath,
                    authClientContext
                  ),
                  'storefront_auth_started'
                );
              }
            }
          } catch (err) {
            logStageError('warn', 'storefront_auth_started', err);
          }

          setStatus(localizedStatus(
            '驗證身分中...',
            'Verifying your identity...',
            'กำลังยืนยันตัวตน...'
          ));
          startupStage = 'auth_exchange';
          if (!allowsLegacyHostAuth()) {
            setStatus('請返回商城繼續目前的登入，或更新後重新開啟。');
            return;
          }
          var authBody = { initData: initData };
          if (routeTarget.referrerGroupId !== null) {
            authBody.referrerGroupId = routeTarget.referrerGroupId;
          }
          var authResult = { status: null, ok: false };
          var resp = await fetch(API_BASE + '/auth/telegram-webapp/exchange-jwt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(authBody),
          });
          authResult.status = resp.status;
          authResult.ok = resp.ok;
          if (!resp.ok) {
            console.error('[tg/store] auth failed: endpoint=exchange-jwt status=' + resp.status);
            if (launchContext && hostJwtAuthPath && readiness &&
                typeof readiness.recordAuthOutcome === 'function') {
              authOutcomeRecorded = true;
              detachOptionalTask(
                readiness.recordAuthOutcome(
                  window,
                  launchContext,
                  false,
                  hostJwtAuthPath,
                  authClientContext,
                  resp.status >= 500 ? 'HTTP_SERVER' : 'HTTP_CLIENT'
                ),
                'storefront_auth_http_failed'
              );
            }
            if (routeTarget.probe) {
              showProbeEvidence(buildProbeEvidence(routeTarget, tg, authBody, authResult), null);
              return;
            }
            setStatus(localizedStatus(
              '登入失敗',
              'Sign-in failed',
              'เข้าสู่ระบบไม่สำเร็จ'
            ) + ' (' + resp.status + ')');
            showRecoveryActions('TG_AUTH_HTTP_' + resp.status);
            return;
          }

          startupStage = 'auth_response';
          var json = await resp.json();
          var body = json.data != null ? json.data : json;
          var jwt = String(body.jwt || body.token || body.accessToken || '').trim();
          if (!jwt) {
            if (launchContext && hostJwtAuthPath && readiness &&
                typeof readiness.recordAuthOutcome === 'function') {
              authOutcomeRecorded = true;
              detachOptionalTask(
                readiness.recordAuthOutcome(
                  window,
                  launchContext,
                  false,
                  hostJwtAuthPath,
                  authClientContext,
                  'TOKEN_MISSING'
                ),
                'storefront_auth_token_missing'
              );
            }
            setStatus(localizedStatus(
              '登入失敗（無 token）',
              'Sign-in failed (missing token)',
              'เข้าสู่ระบบไม่สำเร็จ (ไม่มีโทเคน)'
            ));
            showRecoveryActions('TG_AUTH_TOKEN_MISSING');
            return;
          }

          var userInfo = body.userInfo || body || {};
          if (!allowsLegacyHostAuth()) {
            setStatus('登入狀態已變更，請返回商城繼續。');
            return;
          }
          var userId = String(userInfo.id || userInfo.userId || body.userId || '');
          var userRole = String(userInfo.role || body.role || 'USER').toUpperCase();
          authResult.tokenReceived = Boolean(jwt);
          authResult.responseUserIdPresent = Boolean(userId);
          authResult.role = userRole || 'USER';

          // 預植 JWT 可避免 Flutter 再換一次 token；若 WebView storage
          // 不可用，Flutter 仍會以 Telegram initData 自動登入。
          startupStage = 'session_storage';
          var themeMode = readTelegramThemeMode(tg);
          authResult.entryContextPersisted = persistTelegramEntryContext(tg);
          authResult.hostStoragePersisted = persistHostSession(
            routeTarget,
            jwt,
            userId,
            userRole,
            themeMode
          );
          if (!allowsLegacyHostAuth()) {
            setStatus('登入狀態已變更，請返回商城繼續。');
            return;
          }
          if (launchContext && hostJwtAuthPath && readiness &&
              typeof readiness.recordAuthOutcome === 'function') {
            authOutcomeRecorded = true;
            detachOptionalTask(
              readiness.recordAuthOutcome(
                window,
                launchContext,
                authResult.hostStoragePersisted,
                hostJwtAuthPath,
                authClientContext,
                authResult.hostStoragePersisted ? null : 'STORAGE_UNAVAILABLE'
              ),
              authResult.hostStoragePersisted
                ? 'storefront_auth_succeeded'
                : 'storefront_auth_storage_failed'
            );
          }

          setStatus(localizedStatus(
            '進入商城中...',
            'Opening the buyer store...',
            'กำลังเปิดร้านค้าสำหรับผู้ซื้อ...'
          ));
          startupStage = 'optional_startapp_telemetry';
          var startappTelemetry = recordStartappReceived(routeTarget);
          var storefrontTelemetry = Promise.resolve(null);
          try {
            if (launchContext && readiness &&
                typeof readiness.recordAttempt === 'function') {
              storefrontTelemetry = readiness.recordAttempt(window, launchContext);
            }
          } catch (err) {
            logStageError('warn', 'storefront_readiness_telemetry', err);
          }
          if (routeTarget.probe) {
            showProbeEvidence(
              buildProbeEvidence(routeTarget, tg, authBody, authResult),
              function () { redirectToStore(routeTarget.hashTarget); }
            );
            return;
          }
          detachOptionalTask(startappTelemetry, 'startapp_telemetry');
          detachOptionalTask(
            storefrontTelemetry,
            'storefront_readiness_telemetry'
          );
          startupStage = 'desktop_runtime_reset';
          await resetTelegramDesktopRuntimeCache(tg);
          startupStage = 'store_redirect';
          redirectToStore(routeTarget.hashTarget);
        } catch (err) {
          if (!authOutcomeRecorded && launchContext && hostJwtAuthPath && readiness &&
              typeof readiness.recordAuthOutcome === 'function') {
            authOutcomeRecorded = true;
            detachOptionalTask(
              readiness.recordAuthOutcome(
                window,
                launchContext,
                false,
                hostJwtAuthPath,
                authClientContext,
                startupStage === 'auth_exchange' ? 'NETWORK' : 'STARTUP'
              ),
              'storefront_auth_startup_failed'
            );
          }
          logStageError('error', startupStage, err);
          setStatus(localizedStatus(
            '載入錯誤（' + startupStage + '），請重試',
            'Loading failed (' + startupStage + '). Please try again.',
            'โหลดไม่สำเร็จ (' + startupStage + ') โปรดลองอีกครั้ง'
          ));
          showRecoveryActions('TG_STARTUP_' + startupStage);
        }
      })();
    })();
