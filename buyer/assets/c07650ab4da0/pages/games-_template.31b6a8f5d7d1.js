/* ══════════════════════════════════════════════════════════════════════════
   * Game Runtime  (JS Engine layer — shared across all games using this template)
   *
   * Responsibilities:
   *   1. Read window._gameConfig injected by the Flutter Shell (Dart)
   *   2. Fetch manifest.json and merge with Flutter config
   *   3. Load assets listed in manifest with a progress bar
   *   4. Manage the Flutter ↔ WebView communication bridge
   *   5. Manage game lifecycle (init → ready → running → destroy)
   *   6. Expose window._gameEngine for the Game Implementation (game.js)
   *   7. Expose window.cancelAutoSpin for Flutter evaluateJavascript
   * ════════════════════════════════════════════════════════════════════════ */
  (function () {
    'use strict';

    // ── 1. Flutter-injected config (set by Dart before page load) ──────────
    // window._gameConfig is written by Dart via evaluateJavascript /
    // initialUserScripts before the page script runs on native builds.
    // On web it may be injected by the parent window via postMessage or left
    // as undefined; default to an empty object so all later merges are safe.
    const flutterConfig = (typeof window._gameConfig === 'object' && window._gameConfig !== null)
      ? window._gameConfig
      : {};

    // ── 2. Loading UI helpers ───────────────────────────────────────────────
    const loadingScreen = document.getElementById('loading-screen');
    const loadingBar    = document.getElementById('loading-bar');
    const loadingStatus = document.getElementById('loading-status');
    const gameRoot      = document.getElementById('game-root');
    const loadingTitle  = document.getElementById('loading-title');

    function setProgress(fraction, statusText) {
      if (loadingBar)    loadingBar.style.width  = Math.round(fraction * 100) + '%';
      if (loadingStatus) loadingStatus.textContent = statusText || '';
    }

    function showGame(title) {
      if (loadingTitle) loadingTitle.textContent = title || 'Game';
      loadingScreen.hidden = true;
      gameRoot.hidden      = false;
    }

    // ── 3. Flutter Bridge ───────────────────────────────────────────────────
    // Shared bridge loaded from ../_runtime/flutter_bridge.js.
    // Platform routing: callHandler('goBack') [iOS] / flutter://goback [Android]
    //                   postMessage [Flutter Web iframe] / history.back() [mobile browser]
    const bridge = window._flutterBridge;

    // ── 4. Auto-spin state (managed by runtime so Flutter can cancel it) ────
    let _autoSpin = false;

    // ── 5. Build the engine object exposed to game.js ──────────────────────
    const engine = {
      /** Merged game config: manifest.config overridden by flutterConfig. */
      config: {},

      /** Parsed manifest.json (available after init). */
      manifest: null,

      /** Flutter ↔ WebView communication bridge. */
      bridge,

      /** Enable or disable auto-spin mode. */
      setAutoSpin(enabled) { _autoSpin = !!enabled; },

      /** Returns true when auto-spin is currently active. */
      isAutoSpin() { return _autoSpin; },

      /**
       * Cancels auto-spin if it is active.
       * Returns true if auto-spin was running (and is now cancelled),
       * false if it was already off.
       * Also exposed as window.cancelAutoSpin so Flutter can call it via
       * evaluateJavascript without knowing about the engine object.
       */
      cancelAutoSpin() {
        if (!_autoSpin) return false;
        _autoSpin = false;
        return true;
      },
    };

    // Expose cancelAutoSpin at window level for Flutter evaluateJavascript:
    //   _webViewController?.evaluateJavascript(
    //     source: 'window.cancelAutoSpin ? window.cancelAutoSpin() : false')
    window.cancelAutoSpin = () => engine.cancelAutoSpin();

    // Make engine available to game.js.
    window._gameEngine = engine;

    // ── 6. Asset loader ─────────────────────────────────────────────────────
    async function loadAssets(urls, cdnBase) {
      if (!urls || urls.length === 0) return;
      let done = 0;
      const resolveUrl = (u) =>
        (cdnBase && !u.startsWith('http') && !u.startsWith('/'))
          ? cdnBase.replace(/\/$/, '') + '/' + u
          : u;
      await Promise.all(
        urls.map((url) =>
          fetch(resolveUrl(url)).then((res) => {
            if (!res.ok) console.warn('[GameRuntime] asset load HTTP error', res.status, url);
            done++;
            setProgress(0.1 + (done / urls.length) * 0.8, `載入資源 ${done}/${urls.length}`);
          }).catch((err) => {
            // Non-fatal: count failed asset as done so progress still advances.
            console.warn('[GameRuntime] asset load failed (skipped):', url, err);
            done++;
            setProgress(0.1 + (done / urls.length) * 0.8, `資源 ${done}/${urls.length} (略過)`);
          })
        )
      );
    }

    // ── 7. Init ─────────────────────────────────────────────────────────────
    async function init() {
      try {
        setProgress(0, '讀取遊戲設定');

        // Fetch manifest.json from the same directory as index.html.
        const resp = await fetch('manifest.json');
        if (!resp.ok) throw new Error('manifest.json fetch failed: ' + resp.status);
        const manifest = await resp.json();
        engine.manifest = manifest;

        // Merge config: manifest defaults < flutter-injected overrides.
        engine.config = Object.assign({}, manifest.config || {}, flutterConfig);

        // Update loading title to the game's actual title.
        if (loadingTitle) loadingTitle.textContent = manifest.title || '載入中…';

        setProgress(0.1, '載入遊戲資源');

        // Resolve CDN base URL from Flutter config (highest priority) then manifest.
        const cdnBase = flutterConfig.cdnBaseUrl || manifest.cdnBaseUrl || null;

        // Load assets listed in manifest.
        await loadAssets(manifest.assets || [], cdnBase);

        setProgress(0.9, '初始化遊戲');
        setProgress(1.0, '就緒');

        // Show the game UI (hides loading screen — do this after progress is 100%).
        showGame(manifest.title);

        // Dynamically load the game implementation (game.js or custom entryPoint).
        const entryPoint = manifest.entryPoint || 'game.js';
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = entryPoint;
          s.onload  = resolve;
          s.onerror = () => reject(new Error('Failed to load ' + entryPoint));
          document.head.appendChild(s);
        });
      } catch (err) {
        // Show error in loading status so developers can debug.
        if (loadingStatus) loadingStatus.textContent = '錯誤: ' + err.message;
        console.error('[GameRuntime] init failed:', err);
      }
    }

    init();
  }());
