import * as THREE from '../_vendor/three-0.160.0/three.module.js';
import { GLTFLoader } from '../_vendor/three-0.160.0/GLTFLoader.js';
import { DRACOLoader } from '../_vendor/three-0.160.0/DRACOLoader.js';
import { createViewportManager } from '../_runtime/viewport_manager.js';
import { createLogManager } from '../_runtime/log_manager.js';
import { createMenuManager } from '../_runtime/menu_manager.js';
import { createAnimationLoopManager } from '../_runtime/animation_loop_manager.js';
import { initWalletPanel, openWalletPanel, closeWalletPanel, walletIsOpen, walletUpdateBalance } from '../_runtime/wallet_panel.js';

// ── Early game-state declarations ────────────────────────────────────────────
// Declared here (before any event listeners or IIFEs) so that `applyBalance()`
// — which is a hoisted function declaration — never hits a TDZ error even if
// HOST_INIT fires before the Three.js setup block at the bottom of the module
// has been reached during execution.
let balance    = 0; // USDT × 100 units; updated by applyBalance() on HOST_INIT / SPIN_RESULT
let isSpinning = false;
// ─────────────────────────────────────────────────────────────────────────────

// ===== Loading screen =====
const gameLoader   = document.getElementById('game-loader');
const glBar        = document.getElementById('gl-bar');
const glStatus     = document.getElementById('gl-status');
let   _loaderHidden = false;

function setLoadProgress(pct, msg) {
  // Clamp progress bar to 0-100% to prevent visual overflow
  const clampedPct = Math.max(0, Math.min(pct, 100));
  glBar.style.width = clampedPct + '%';
  if (msg) glStatus.textContent = msg;
}

function hideLoader() {
  if (_loaderHidden) return;
  _loaderHidden = true;
  setLoadProgress(100, '載入完成！');
  setTimeout(() => gameLoader.classList.add('fade-out'), 300);
}

// Show a full-screen auth error overlay and permanently lock the spin button.
// Called when HOST_INIT arrives with no JWT, or when the auth timeout fires.
let _authErrorShown = false;
function showAuthError() {
  if (_authErrorShown) return;
  _authErrorShown = true;
  // Force-hide the loader so the error screen appears cleanly.
  _loaderHidden = true;
  gameLoader.classList.add('fade-out');
  document.getElementById('auth-error').classList.remove('hidden');
  addLog('未登入狀態，顯示登入錯誤畫面', 'warn');
}

setLoadProgress(5, '初始化引擎...');

// ===== Host Bridge (Telegram Mini App host ↔ game iframe protocol) =====
// Opened exclusively via web/tg/slot/index.html with query param ?hosted=1.
// The host page handles Telegram initData exchange and balance checks; this
// game page only renders visuals and communicates back via postMessage.
//
// Message protocol (all messages carry a `type` string field):
//   Host → Game:  HOST_INIT  { jwt, balance (USDT), demoMode, username }
//                 HOST_LOG { level, message, ts }
//                 SPIN_RESULT { symbols[3], multiplier, winAmount (USDT), newBalance (USDT), mode }
//                 SPIN_ERROR  { message }
//                 RTP_RESULT { data }
//                 RTP_ERROR { message }
//   Game → Host:  GAME_READY {}
//                 SPIN_REQUEST { requestId, clientRoundId, clientSeed, nonce,
//                                betIndex, betAmount, mode: 'REAL'|'DEMO' }
//                 RTP_REQUEST {}
//                 GO_BACK {}

// Strict origin for postMessage — must match both directions.

// ===== Log system =====
const logPanel = document.getElementById('log-panel');
const logToggle = document.getElementById('log-toggle');
const logManager = createLogManager({
  logPanelEl: logPanel,
  logToggleEl: logToggle,
  maxLogs: 200,
  storageKey: 'slot_game_log',
  icons: { error: '✗', warn: '!', info: '·' },
});
const addLog = logManager.addLog;
logManager.patchConsole();

// ===== Uniform viewport scaling =====
// #gv is a fixed 430x900 design canvas. Scale it as one unit to fit the screen.
let gvScale = Math.min(window.innerWidth / 430, window.innerHeight / 900);
const _isHostedMode = new URLSearchParams(window.location.search).get('hosted') === '1';
const ENABLE_VV_FIX_LOG = false;
const viewportManager = createViewportManager({
  gvEl: document.getElementById('gv'),
  hostedMode: _isHostedMode,
  enableVvFixLog: ENABLE_VV_FIX_LOG,
  onScaleChange: (scale) => { gvScale = scale; },
  onLog: (msg, type) => addLog(msg, type),
});

window.__vvDebugContext = viewportManager.createDebugContext(
  () => ({
    hosted:  _isHostedMode,
    adapter: window.__gameHost ? 'loaded' : 'none',
  }),
  () => viewportManager.getRenderedLayout(),
);

viewportManager.init();

// ===== Mobile performance detection =====
// Lower rendering quality on mobile to avoid GPU/CPU overload (laggy scrolling)
// Feature-detect touch/coarse-pointer devices instead of UA sniffing (UA can be spoofed).
const IS_MOBILE = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768;
// DPR cap: multiply device DPR by the CSS viewport scale so the canvas buffer resolution
// always matches the physical screen resolution of the reel area.  Cap at 2.5 to limit
// GPU memory on very-high-DPI devices while still rendering crisply.
const DPR_CAP = 2.5;
// Compute effective pixel ratio: devicePixelRatio × gvScale ensures the canvas buffer
// has enough pixels to cover the physical display area after the CSS scale() transform.
function calcDPR() { return Math.min(window.devicePixelRatio * gvScale, DPR_CAP); }

// ===== WebGL2 renderer (WebGPU removed for broad iOS/Android compatibility) =====
// Using THREE.WebGLRenderer ensures the game works on iOS 10.1+ WKWebView and
// older Android WebView without requiring importmaps or top-level await.
// Top-level await (needed for dynamic WebGPU import) is only available in
// iOS 15+ modules, so removing it makes the module load on iOS 12–14 as well.

// ===== Three.js scene setup (reel section only) =====
const reelSection = document.getElementById('reel-section');
const W = reelSection.clientWidth;
// Canvas renders at 340px (bleeds 71px above/below the 198px section, clipped by overflow:hidden)
// Section: 42.5px (top edge row) + 113px (winner row) + 42.5px (bottom edge row) = 198px
const H = 340;

setLoadProgress(10, '建立場景...');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040215);

const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 60);
camera.position.set(0, 0, 6.8);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: !IS_MOBILE, alpha: false });
renderer.setSize(W, H);
renderer.setPixelRatio(calcDPR());
// ACES filmic tone mapping is expensive on mobile — use linear for better throughput
renderer.toneMapping = IS_MOBILE ? THREE.LinearToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
document.getElementById('reel-canvas-wrap').appendChild(renderer.domElement);
setLoadProgress(20, '初始化渲染器...');

// ===== Lighting =====
scene.add(new THREE.AmbientLight(0xb0b8ff, 0.7));
const keyLight = new THREE.DirectionalLight(0xd0d8ff, 2.2);
keyLight.position.set(4, 8, 8);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x6644ff, 1.6);
rimLight.position.set(-5, 3, -3);
scene.add(rimLight);
const fillLight = new THREE.PointLight(0x8844ff, 1.4, 22);
fillLight.position.set(0, 2, 6);
scene.add(fillLight);
// Two colored orbiting point lights for disco/stage feel
// Skip on mobile — dynamic point lights require per-fragment shader computation every frame
const orbitLightA = new THREE.PointLight(0xaa44ff, 1.8, 18); // purple
const orbitLightB = new THREE.PointLight(0x44aaff, 1.6, 16); // blue
if (!IS_MOBILE) {
  scene.add(orbitLightA);
  scene.add(orbitLightB);
}

// ===== Character scene (moon_dance.glb) =====
const charWrap     = document.getElementById('char-canvas-wrap');
const charW        = charWrap.clientWidth  || 200;
const charH        = charWrap.clientHeight || 200;

const charScene    = new THREE.Scene();

const charCamera   = new THREE.PerspectiveCamera(50, charW / charH, 0.1, 50);
charCamera.position.set(0, 0.9, 3.04); // updated post-load to camZ = CHAR_FIT_TARGET * 1.2
charCamera.lookAt(0, 0.9, 0);

const charRenderer = new THREE.WebGLRenderer({ antialias: !IS_MOBILE, alpha: true });
charRenderer.setSize(charW, charH);
charRenderer.setPixelRatio(calcDPR());
charRenderer.setClearColor(0x000000, 0); // fully transparent background
charWrap.appendChild(charRenderer.domElement);

// Character lighting — neutral white so GLB material colours render correctly
charScene.add(new THREE.AmbientLight(0xffffff, 0.6));
const charKey = new THREE.DirectionalLight(0xfff8f0, 1.8); // slightly warm white key
charKey.position.set(2, 6, 5);
charScene.add(charKey);
const charRim = new THREE.DirectionalLight(0xddeeff, 0.8); // cool blue rim for depth
charRim.position.set(-4, 2, -2);
charScene.add(charRim);
// Stage spotlight from above — purple hue to match moon dance theme
const charSpot = new THREE.SpotLight(0xaa88ff, 2.5, 12, Math.PI / 5, 0.35);
charSpot.position.set(0, 8, 3);
charSpot.target.position.set(0, 1, 0); // aim at chest height
charScene.add(charSpot);
charScene.add(charSpot.target);

let charMixer  = null;
let charModel  = null;
let charAction = null;       // legacy reference (unused after subclip setup)
let charAnimating = false;   // true only while win dance animation is playing

// ── Subclip actions (set up after GLB loads) ─────────────────────────────────
// Frame table (60 fps):
//   1–219  → Big Win  (~3.6 s)
//   220–369 → Small Win (~2.5 s)
//   370–420 → Fall / no-win ×2 (~0.85 s)
const CHAR_FPS             = 60;
const CHAR_FRAMES_BIG_WIN  = { start: 1,   end: 548  };
const CHAR_FRAMES_SMALL_WIN= { start: 549, end: 923  };
const CHAR_FRAMES_FALL     = { start: 924, end: 1050 };
let charActionBigWin   = null;
let charActionSmallWin = null;
let charActionFall     = null;
let _consecutiveMisses = 0;  // trigger fall after 2 consecutive no-wins

/** Stop all subclip actions and play the requested one. */
function _playCharAnim(type) {
  [charActionBigWin, charActionSmallWin, charActionFall].forEach(a => { if (a) a.stop(); });
  let action = null;
  if      (type === 'big')   action = charActionBigWin;
  else if (type === 'small') action = charActionSmallWin;
  else if (type === 'fall')  action = charActionFall;
  if (action) { charAnimating = true; action.reset().play(); }
}

const gltfLoader = new GLTFLoader();

// Draco mesh-compression decoder.  moon_dance.glb is now Draco-compressed
// (KHR_draco_mesh_compression in extensionsRequired) — without this loader
// the GLTFLoader would throw "no DRACOLoader instance provided" on load().
// Served from _vendor like every other script here: this origin holds the
// sign-in.  Same version three.js 0.160 ships with, to avoid decoder drift.
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('../_vendor/draco-1.5.6/');
gltfLoader.setDRACOLoader(dracoLoader);

// moon_dance.glb uses the KHR_materials_pbrSpecularGlossiness extension which
// Three.js removed from core in r156.  Without this plugin every material falls
// back to a plain gray MeshStandardMaterial.  The plugin converts:
//   diffuseFactor/diffuseTexture  → color / map
//   glossinessFactor              → roughness = 1 − glossiness
//   specularGlossinessTexture     → roughnessMap (approximation)
const SPEC_GLOSS_EXT = 'KHR_materials_pbrSpecularGlossiness';
gltfLoader.register(parser => ({
  name: SPEC_GLOSS_EXT,
  getMaterialType(materialIndex) {
    const mat = parser.json.materials?.[materialIndex];
    if (!mat?.extensions?.[SPEC_GLOSS_EXT]) return null;
    return THREE.MeshStandardMaterial;
  },
  extendMaterialParams(materialIndex, materialParams) {
    const mat = parser.json.materials?.[materialIndex];
    if (!mat?.extensions?.[SPEC_GLOSS_EXT]) return Promise.resolve();
    const ext     = mat.extensions[SPEC_GLOSS_EXT];
    const pending = [];
    if (Array.isArray(ext.diffuseFactor)) {
      const [r, g, b, a] = ext.diffuseFactor;
      materialParams.color   = new THREE.Color(r, g, b);
      materialParams.opacity = a ?? 1;
    }
    if (ext.diffuseTexture !== undefined) {
      pending.push(parser.assignTexture(materialParams, 'map', ext.diffuseTexture, THREE.SRGBColorSpace));
    }
    materialParams.metalness = 0;
    materialParams.roughness = ext.glossinessFactor !== undefined ? 1 - ext.glossinessFactor : 1;
    if (ext.specularGlossinessTexture !== undefined) {
      pending.push(parser.assignTexture(materialParams, 'roughnessMap', ext.specularGlossinessTexture));
    }
    return Promise.all(pending);
  }
}));

// On mobile: show a "ready" state immediately and start model background fetch later
setLoadProgress(IS_MOBILE ? 100 : 30, IS_MOBILE ? '遊戲就緒' : '載入 3D 模型...');

// ===== Lazy 3D model loading =====
// On mobile, the game becomes interactive immediately with the emoji placeholder.
// The GLB is loaded in the background after a short delay so it doesn't block
// the first spin and doesn't compete with the reel renderer for bandwidth.
//
// On desktop (or fast connections), load immediately as before.
//
// Connection speed gate: if navigator.connection reports slow-2g/2g, skip the
// 3D model entirely to avoid blocking on a high-latency mobile network.
function shouldSkipGlb() {
  // Network Information API — only unprefixed form is in the current spec;
  // prefixed moz/webkit variants were experimental and removed, kept here only as
  // a defensive fallback for very old WebView builds.
  const conn = navigator.connection; // mozConnection/webkitConnection removed from all browsers
  if (!conn) return false;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

function loadCharModel() {
  if (shouldSkipGlb()) {
    console.warn('慢速網絡 — 跳過 3D 模型載入');
    hideLoader();
    return;
  }
  const progressState = {
    startLogged: false,
    midLogged: false,
    doneLogged: false,
    over100Warned: false,
  };
  gltfLoader.load('./moon_dance.glb',
  (gltf) => {
    charModel = gltf.scene;
    const CHAR_FIT_TARGET = 2.535; // 1.95 × 1.3 = 2.535 (second 30 % enlargement)
    const CHAR_Y_OFFSET   = -0.55; // shift model down so raised arms don't clip top edge

    // Step 1 – add to scene so updateWorldMatrix propagates the full hierarchy
    // (including Node 4's built-in 0.0254 inches→metres scale matrix).
    charScene.add(charModel);
    charModel.updateWorldMatrix(true, true);

    // expandByObject is intentionally NOT used here.  Three.js r155+ made it call
    // SkinnedMesh.computeBoundingBox() which applies bone-weight transforms; but
    // bone matrices are uninitialised before the first render, so every skinned
    // vertex collapses near the origin → returns ~0.087 m instead of ~2.9 m.
    // Instead we do a manual traverse: setFromBufferAttribute gives the REST-POSE
    // local bounds (no bones), then applyMatrix4(matrixWorld) converts them to the
    // correct world-space extent.
    const worldBox = new THREE.Box3();
    const _meshBox = new THREE.Box3();
    charModel.traverse(node => {
      if (!node.isMesh) return;
      const pos = node.geometry.getAttribute('position');
      if (!pos) return;
      _meshBox.setFromBufferAttribute(pos);   // REST-POSE local bounds
      _meshBox.applyMatrix4(node.matrixWorld); // world-space transform
      worldBox.union(_meshBox);
    });
    const worldSize   = worldBox.getSize(new THREE.Vector3());
    const worldCenter = worldBox.getCenter(new THREE.Vector3());

    // Step 2 – fit: scale so the tallest dimension = CHAR_FIT_TARGET world units.
    // Use multiplyScalar (not setScalar) to PRESERVE the GLB's existing root scale
    // (e.g. 0.01 for a Mixamo cm→m conversion).  setScalar would overwrite it,
    // making the model ~100× taller than intended and showing only the shoes.
    const fitScale = CHAR_FIT_TARGET / Math.max(worldSize.x, worldSize.y, worldSize.z);
    charModel.scale.multiplyScalar(fitScale);

    // Step 3 – reposition: feet at y=0, centered on x/z.
    // worldBox was measured before the multiplicative scale, so we still multiply
    // by fitScale to convert old-world coords → new-world coords.
    charModel.position.set(
      -worldCenter.x * fitScale,
      -worldBox.min.y * fitScale + CHAR_Y_OFFSET,  // feet at y=0 + downward offset
      -worldCenter.z * fitScale
    );

    // Step 4 – aim camera at waist/chest level (40% of model height from ground).
    const modelWorldH = worldSize.y * fitScale;   // ≈ CHAR_FIT_TARGET
    const scaledMidY  = modelWorldH * 0.35;       // slightly below centre → headroom for raised arms
    const camZ        = CHAR_FIT_TARGET * 1.2;    // model fills ~87% of frame height (almost full section, slight breathing room)
    charCamera.position.set(0, scaledMidY, camZ);
    charCamera.lookAt(0, scaledMidY, 0);
    charCamera.updateProjectionMatrix();
    // Set up animation — idle (rest pose); only plays on win/fall events
    if (gltf.animations && gltf.animations.length > 0) {
      charMixer = new THREE.AnimationMixer(charModel);
      const baseClip = gltf.animations[0];
      window.__anim_baseClip = baseClip; // exposed for AnimDebugPanel
      // Show total frame count in debug panel header
      const _totalFrames = Math.round(baseClip.duration * CHAR_FPS);
      const _tfEl = document.getElementById('adb-total-frames');
      if (_tfEl) _tfEl.textContent = `總幀數 ${_totalFrames} (${baseClip.duration.toFixed(2)}s @ ${CHAR_FPS}fps)　`;

      // Create sub-clips from the shared frame table
      const bigClip   = THREE.AnimationUtils.subclip(baseClip, 'bigWin',   CHAR_FRAMES_BIG_WIN.start,   CHAR_FRAMES_BIG_WIN.end,   CHAR_FPS);
      const smallClip = THREE.AnimationUtils.subclip(baseClip, 'smallWin', CHAR_FRAMES_SMALL_WIN.start, CHAR_FRAMES_SMALL_WIN.end, CHAR_FPS);
      const fallClip  = THREE.AnimationUtils.subclip(baseClip, 'fall',     CHAR_FRAMES_FALL.start,      CHAR_FRAMES_FALL.end,      CHAR_FPS);

      charActionBigWin   = charMixer.clipAction(bigClip);
      charActionSmallWin = charMixer.clipAction(smallClip);
      charActionFall     = charMixer.clipAction(fallClip);

      [charActionBigWin, charActionSmallWin, charActionFall].forEach(a => {
        a.setLoop(THREE.LoopOnce);
        a.clampWhenFinished = false; // return to rest pose (t=0) on finish
      });
      // 'finished' fires when any LoopOnce action ends → reset charAnimating flag
      charMixer.addEventListener('finished', () => { charAnimating = false; });
      // Do NOT call .play() — model stays in rest pose until triggered
    }
    // Hide emoji placeholder — 3D model loaded
    document.getElementById('pig-char').classList.add('hidden');
    console.log('Character model loaded (moon_dance.glb)');
  },
  (xhr) => {
    if (xhr.lengthComputable) {
      // Clamp progress to [0, 100] to avoid spurious over-100% reports from browser prefetch
      const rawPct = xhr.loaded / xhr.total * 100;
      const pct = Math.min(Math.round(rawPct), 100);
      // Map model loading 0-100% to overall progress 30-90%
      const overallPct = Math.min(30 + Math.round(pct * 0.6), 90); // cap at 90% until complete
      if (!IS_MOBILE) setLoadProgress(overallPct, `載入模型 ${pct}%`);
      // Log one-time milestones only, to avoid repeated 100% spam.
      if (!progressState.startLogged && pct < 10) {
        console.log(`Model loading: ${pct}%`);
        progressState.startLogged = true;
      }
      if (!progressState.midLogged && pct >= 50 && pct < 100) {
        console.log(`Model loading: ${pct}%`);
        progressState.midLogged = true;
      }
      if (!progressState.doneLogged && pct === 100) {
        console.log('Model loading: 100%');
        progressState.doneLogged = true;
      }
      if (!progressState.over100Warned && rawPct > 100) {
        console.warn(`Model loading raw progress >100 detected: ${rawPct.toFixed(2)}% (clamped)`);
        progressState.over100Warned = true;
      }
    }
  },
  (err) => {
    console.error('Character model failed to load:', err?.message || String(err));
    addLog(`3D 模型加載失敗，以 Emoji 替代繼續: ${err?.message || String(err)}`, 'warn');
    // Model is not a gate — game remains playable with the emoji placeholder.
  }
  );
}

// Delay (ms) before the background GLB fetch starts on mobile — long enough for the
// reel renderer to complete its first frame and textures to upload to GPU.
const MOBILE_MODEL_LOAD_DELAY_MS = 1500;

if (IS_MOBILE) {
  // Mobile: delay the GLB fetch so the reel renderer can complete its first
  // frame and upload textures before the model download competes for bandwidth.
  // The loader remains visible until _checkAndUnlockSpin() dismisses it.
  setLoadProgress(30, '載入模型中...');
  setTimeout(loadCharModel, MOBILE_MODEL_LOAD_DELAY_MS);
} else {
  loadCharModel();
}

// ===== Symbol texture factory =====

// ===== Load symbols sprite sheet (symbols.png) without blocking game startup =====
// The sprite sheet is a 1×9 vertical strip (9 symbols stacked top-to-bottom, 307×2700 px total).
// UV coordinates in spriteMap are resolution-independent.
let _symbolsSpriteLoaded = false;
const _symbolsSpriteImg = new Image();
const _symbolsSpriteReady = new Promise((resolve) => {
  _symbolsSpriteImg.onload = () => {
    _symbolsSpriteLoaded = true;
    resolve(_symbolsSpriteImg);
  };
  _symbolsSpriteImg.onerror = () => {
    addLog('symbols.png 載入失敗，先使用文字符號', 'warn');
    resolve(null);
  };
  _symbolsSpriteImg.src = './symbols.png';
});

// Named sprite map – UV coordinates (0–1) for each cell in the 1×9 vertical strip.
// Sheet: 9 symbols stacked top-to-bottom, each 307×300 px (total 307×2700 px).
// Resolution-independent: u0/v0 = top-left corner, u1/v1 = bottom-right corner.
const spriteMap = [
  { name: 'apple',      u0: 0.0,     v0: 0.0,     u1: 1.0, v1: 0.11111 }, // row 0  0–300 px
  { name: 'cherry',     u0: 0.0,     v0: 0.11111, u1: 1.0, v1: 0.22222 }, // row 1  300–600 px
  { name: 'seven',      u0: 0.0,     v0: 0.22222, u1: 1.0, v1: 0.33333 }, // row 2  600–900 px
  { name: 'lemon',      u0: 0.0,     v0: 0.33333, u1: 1.0, v1: 0.44444 }, // row 3  900–1200 px
  { name: 'bar',        u0: 0.0,     v0: 0.44444, u1: 1.0, v1: 0.55556 }, // row 4  1200–1500 px
  { name: 'grapes',     u0: 0.0,     v0: 0.55556, u1: 1.0, v1: 0.66667 }, // row 5  1500–1800 px
  { name: 'heart',      u0: 0.0,     v0: 0.66667, u1: 1.0, v1: 0.77778 }, // row 6  1800–2100 px
  { name: 'bell',       u0: 0.0,     v0: 0.77778, u1: 1.0, v1: 0.88889 }, // row 7  2100–2400 px
  { name: 'watermelon', u0: 0.0,     v0: 0.88889, u1: 1.0, v1: 1.0     }, // row 8  2400–2700 px
];

// Use 256×256 on mobile (4× less GPU memory bandwidth vs 512×512)
function makeSymbolTex(idx) {
  const cv = document.createElement('canvas');
  const TEX = IS_MOBILE ? 256 : 512;
  cv.width = cv.height = TEX;
  const ctx = cv.getContext('2d');

  _drawSymbolToCanvas(ctx, idx, TEX, TEX);
  return new THREE.CanvasTexture(cv);
}

function _drawSymbolFallback(ctx, idx, width, height) {
  const labels = ['🍎', '🍒', '7', '🍋', 'BAR', '🍇', '❤', '🔔', '🍉'];
  ctx.fillStyle = '#1b103a';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#fff4bf';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.max(16, Math.floor(width * 0.38))}px system-ui, sans-serif`;
  ctx.fillText(labels[idx] || '?', width / 2, height / 2);
}

function _drawSymbolToCanvas(ctx, idx, width, height) {
  if (!_symbolsSpriteLoaded || !_symbolsSpriteImg.naturalWidth || !_symbolsSpriteImg.naturalHeight) {
    _drawSymbolFallback(ctx, idx, width, height);
    return;
  }

  const { u0, v0, u1, v1 } = spriteMap[idx] ?? spriteMap[spriteMap.length - 1];
  const iw = _symbolsSpriteImg.naturalWidth;
  const ih = _symbolsSpriteImg.naturalHeight;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(
    _symbolsSpriteImg,
    u0 * iw, v0 * ih, (u1 - u0) * iw, (v1 - v0) * ih,  // source rect (resolution-independent)
    0,       0,       width,           height             // destination: full output canvas
  );
}

// Keep reel symbols aligned with backend symbolIds (0..spriteMap.length-1).
// Backend may return id 8 (watermelon), so all spriteMap entries must be active.
const ACTIVE_SYMBOL_COUNT = spriteMap.length;
const ACTIVE_SYMBOL_NAMES = Array.from(
  { length: ACTIVE_SYMBOL_COUNT },
  (_, idx) => spriteMap[idx]?.name ?? `sym${idx}`,
);

// Reverse map: lowercase name → symbol index, built from the full spriteMap so that
// symbols outside the 6 active reel-strip entries (e.g. heart, bell, watermelon) are
// also resolvable when the backend returns them.
// Aliases cover the case-insensitive backend names and singular/plural variants.
const _symNameToIdx = (() => {
  const nameToIndexMap = {};
  spriteMap.forEach((s, i) => { nameToIndexMap[s.name.toLowerCase()] = i; });
  // Backend sends "GRAPE" (singular) but spriteMap entry is "grapes" (plural)
  if (nameToIndexMap['grapes'] !== undefined) nameToIndexMap['grape'] = nameToIndexMap['grapes'];
  // Moon Dance treats WILD as symbol id 0 (same visual asset used by apple in sprite map)
  if (nameToIndexMap['apple'] !== undefined) nameToIndexMap['wild'] = nameToIndexMap['apple'];
  // Add any other known backend→sprite aliases here as needed
  return nameToIndexMap;
})();

/** Convert a backend symbol value (string name or numeric index) to a numeric sprite index.
 *  Returns -1 if the name is not recognised or the input is null/undefined/empty.
 *  Accepts any casing (e.g. "LEMON", "lemon", "Lemon" all resolve to the same index). */
function _resolveSymIdx(nameOrIdx) {
  if (nameOrIdx == null) return -1;
  if (typeof nameOrIdx === 'number') return nameOrIdx;
  const key = String(nameOrIdx).trim().toLowerCase();
  return key.length > 0 ? (_symNameToIdx[key] ?? -1) : -1;
}

const symTextures = Array.from(
  { length: ACTIVE_SYMBOL_COUNT },
  (_, idx) => makeSymbolTex(idx),
);

_symbolsSpriteReady.then(() => {
  if (!_symbolsSpriteLoaded) return;
  symTextures.forEach((tex, idx) => {
    const ctx = tex.image.getContext('2d');
    if (!ctx) return;
    _drawSymbolToCanvas(ctx, idx, tex.image.width, tex.image.height);
    tex.needsUpdate = true;
  });
  document.querySelectorAll('.pt-sym-img').forEach(cv => {
    const idx = parseInt(cv.dataset.symIdx, 10);
    _drawPaytableSymbolCanvas(cv, idx);
  });
});

// Populate paytable canvas images from the already-rendered symbol texture canvases
document.querySelectorAll('.pt-sym-img').forEach(cv => {
  const idx = parseInt(cv.dataset.symIdx, 10);
  cv.getContext('2d').drawImage(symTextures[idx].image, 0, 0, cv.width, cv.height);
});

function _drawPaytableSymbolCanvas(canvasEl, symIdx) {
  const idx = Number(symIdx);
  if (Number.isNaN(idx) || idx < 0 || idx >= symTextures.length) return;
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  _drawSymbolToCanvas(ctx, idx, canvasEl.width, canvasEl.height);
}

// symIds: array of sprite indices to display (e.g. [0,1,1] = WILD+CHERRY×2)
function _buildPaytableRow(symIds, multiplier) {
  const row = document.createElement('div');
  row.className = 'pt-row';

  const syms = document.createElement('span');
  syms.className = 'pt-syms';
  symIds.forEach((sid) => {
    const cv = document.createElement('canvas');
    cv.className = 'pt-sym-img';
    cv.width = 26;
    cv.height = 26;
    cv.dataset.symIdx = String(sid);
    syms.appendChild(cv);
    _drawPaytableSymbolCanvas(cv, sid);
  });

  const val = document.createElement('span');
  val.className = 'pt-val';
  val.textContent = String(multiplier);

  row.appendChild(syms);
  row.appendChild(val);
  return row;
}

/** Parse one RTP entry → { symIds, multiplier } for paytable display.
 *  Handles: X×3 | WILD+X×2 | WILD×2+X | X×2 (consolation)
 *  Returns null when the entry cannot be parsed. */
function _parseRtpEntry(entry) {
  const multiplier = Number(entry?.multiplier ?? entry?.payout ?? entry?.c);
  if (Number.isNaN(multiplier)) return null;

  const rawSymbol = entry?.symbolId ?? entry?.symIdx ?? entry?.symbol?.id ?? entry?.symbol ?? entry?.a;
  let symbolId = -1;
  if (typeof rawSymbol === 'number') {
    symbolId = rawSymbol;
  } else if (rawSymbol != null) {
    const s = String(rawSymbol).trim();
    const parsed = Number(s);
    symbolId = Number.isNaN(parsed) ? _resolveSymIdx(s) : parsed;
  }
  if (symbolId < 0 || symbolId >= spriteMap.length) return null;

  const combo = String(entry?.combo ?? entry?.b ?? '');
  let symIds;

  if (/WILD×2\+/i.test(combo)) {
    // "WILD×2+CHERRY" → [WILD, WILD, CHERRY]
    const m = combo.match(/WILD×2\+(\w+)/i);
    const targetId = m ? _resolveSymIdx(m[1].toLowerCase()) : -1;
    symIds = [0, 0, targetId >= 0 ? targetId : symbolId];
  } else if (/WILD\+/i.test(combo) && /×2/.test(combo)) {
    // "WILD+CHERRY×2" → [WILD, CHERRY, CHERRY]
    symIds = [0, symbolId, symbolId];
  } else if (/×3/.test(combo)) {
    // "CHERRY×3" → [CHERRY, CHERRY, CHERRY]
    symIds = [symbolId, symbolId, symbolId];
  } else if (/×2/.test(combo)) {
    // "CHERRY×2 (安慰獎)" — consolation, 2 symbols only
    symIds = [symbolId, symbolId];
  } else {
    return null;
  }

  return { symIds, multiplier };
}

let _syncingPaytableScroll = false;

function _ensurePaytableScrollSync(cols) {
  if (!cols || cols.length < 2) return;
  const left = cols[0];
  const right = cols[1];
  if (!left || !right) return;
  if (left.dataset.syncScrollBound === '1') return;

  const mirrorScroll = (source, target) => {
    if (_syncingPaytableScroll) return;
    _syncingPaytableScroll = true;
    target.scrollTop = source.scrollTop;
    _syncingPaytableScroll = false;
  };

  left.addEventListener('scroll', () => mirrorScroll(left, right), { passive: true });
  right.addEventListener('scroll', () => mirrorScroll(right, left), { passive: true });
  left.dataset.syncScrollBound = '1';
  right.dataset.syncScrollBound = '1';
}

function _renderPaytableRows(rows) {
  const cols = document.querySelectorAll('#paytable .pt-col');
  if (!cols || cols.length < 2) return 0;

  _ensurePaytableScrollSync(cols);

  const leftRows = [];
  const rightRows = [];
  // Row-major distribution keeps columns visually balanced:
  // #1 left, #2 right, #3 left, #4 right, ...
  rows.forEach((item, idx) => {
    if (idx % 2 === 0) {
      leftRows.push(item);
    } else {
      rightRows.push(item);
    }
  });
  const perCol = [leftRows, rightRows];

  cols.forEach((col, idx) => {
    col.innerHTML = '';
    perCol[idx].forEach((item) => {
      col.appendChild(_buildPaytableRow(item.symIds, item.multiplier));
    });
    col.scrollTop = 0;
  });

  return rows.length;
}

// ===== Reel construction (vertical strip – 3 symbols visible: top / winner / bottom) =====
// Derive geometry from the camera so reels always fill the visible frustum exactly.
// VISIBLE_H = 2 × tan(FOV/2) × z   →   3 equal rows fill the full height
// VISIBLE_W = VISIBLE_H × aspect   →   3 equal columns fill the full width
const REEL_GAP = 0.06; // world-unit gap between adjacent reels

function computeReelGeometry(w, h) {
  const fovRad   = camera.fov * Math.PI / 180;
  const visibleH = 2 * Math.tan(fovRad / 2) * camera.position.z;
  const visibleW = visibleH * (w / h);
  const CARD_W   = (visibleW - 2 * REEL_GAP) / 3;
  const CARD_H   = visibleH / 3;
  const REEL_X   = [-(CARD_W + REEL_GAP), 0, CARD_W + REEL_GAP];
  return { CARD_W, CARD_H, REEL_X };
}

let { CARD_W, CARD_H, REEL_X } = computeReelGeometry(W, H);
// Custom weighted reel strips — symbol index × stop count per reel.
// Keep all backend symbolIds snap-safe by ensuring each reel contains 0..8.
// Rare symbols: apple(0), heart(6), bell(7), watermelon(8) appear once each.
const REEL_STRIPS = [
  [0, 6, 7, 8, 1,1,1, 2,2,2,2, 3,3,3,3,3,3, 4,4,4,4,4,4, 5,5,5,5,5,5], // R0: apple leads
  [5,5,5,5,5,5, 0, 6, 7, 8, 1,1,1, 2,2,2,2, 3,3,3,3,3,3, 4,4,4,4,4,4], // R1: grapes leads
  [3,3,3,3,3,3, 4,4,4,4,4,4, 5,5,5,5,5,5, 0, 6, 7, 8, 1,1,1, 2,2,2,2], // R2: lemon leads
];
const N_STRIP   = REEL_STRIPS[0].length; // stops per reel (auto-derived from REEL_STRIPS)
const N_SYMBOLS = ACTIVE_SYMBOL_COUNT;   // 9 distinct symbols (0–8)
// Recycling clip boundary: one card beyond the top/bottom of the visible area
let STRIP_CLIP = (Math.floor(N_STRIP / 2) + 1) * CARD_H;

const reelGroups = [];

REEL_X.forEach((rx, ri) => {
  const strip = new THREE.Group();
  strip.position.set(rx, 0, 0);

  for (let i = 0; i < N_STRIP; i++) {
    const symIdx = REEL_STRIPS[ri][i];
    const mat = new THREE.MeshStandardMaterial({
      map: symTextures[symIdx],
      metalness: 0.06, roughness: 0.88,
    });
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_W, CARD_H),
      mat
    );
    // Center the strip: card at index Math.floor(N_STRIP/2) sits at y=0 (winner row)
    card.position.y = (i - Math.floor(N_STRIP / 2)) * CARD_H;
    card.position.z = 0;
    card.userData.symIdx = symIdx;   // tracked so the reel snap logic can read it after stop
    strip.add(card);
  }

  strip.userData = { spinning: false, speed: 0 };
  scene.add(strip);
  reelGroups.push(strip);
});

// ===== Game state =====
// (balance and isSpinning are declared near the top of the module to avoid TDZ)

const API_BASE     = window.__AGORA_API_BASE_URL || 'https://agoramarketapi.purrtechllc.com/api';
const BET_LEVELS   = [100, 250, 500, 1000, 2500];
let betIdx         = 1;                          // start at USDT 2.50 (250 units)
const currentBet   = () => BET_LEVELS[betIdx];
const MAX_SPIN_SPEED   = 0.32;
const MIN_SPIN_SPEED   = 0.002; // minimum speed threshold before reel comes to rest
const AUTO_SPIN_PRESS_DELAY = 500;  // ms long-press to activate auto-spin
const AUTO_SPIN_INTERVAL    = 600;  // ms pause between normal auto-spin rounds
const BIG_WIN_DISPLAY_MS    = 3200; // 2300ms fade-start + 900ms fade-out = total big-win overlay duration
const WIN_DISPLAY_MS        = 2100; // 1200ms fade-start + 900ms fade-out = regular win overlay duration
// Reel stop timing: three reels snap staggered, 450ms apart.
const REEL_STOP_DELAYS_MS = [600, 1050, 1500];


const balanceEl = document.getElementById('balance-val');
const winEl     = document.getElementById('win-val');
const betLabel  = document.getElementById('bet-label');
const spinBtn   = document.getElementById('spin-btn');
const spinStatusEl = null; // removed — bet amount is now shown in bet-label (cb-label under + button)

// A sandboxed host without allow-same-origin throws a SecurityError when it
// touches localStorage. Flutter hosting gets normal storage when available;
// embedded hosts can fall back to state supplied by postMessage.
function safeLocalStorageGet(key) {
  if (window.__gameHost?.isRetired()) return null;
  if (key === '_flutter_game_jwt' && usesHttpOnlySlotHost()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch (_) {
    return null;
  }
}

function usesHttpOnlySlotHost() {
  return new URLSearchParams(window.location.search).get('v2host') === '1' ||
    window.__agoraAuth?.authMode === 'v2-http-only';
}

function safeLocalStorageSet(key, value) {
  if (window.__gameHost?.isRetired()) return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (_) {
    return false;
  }
}

// ── Host init callback ────────────────────────────────────────────────────────
// Defined HERE (after balanceEl / winEl / spinBtn) so the adapter's retry loop
// cannot call it before these DOM constants are initialised (TDZ guard).
// flutter_adapter.js polls typeof window._game_onHostInit === 'function' every
// 50 ms and only fires once this definition is reached.
window._game_onHostInit = function ({
  jwt,
  balance: hostBalance,
  demoMode,
  username,
  tgSafeAreaTop,
  authMode,
  hostAuthenticated,
} = {}) {
  if (window.__gameHost?.isRetired()) return;
  const usesHttpOnlyHostSession = authMode === 'v2-http-only' && hostAuthenticated === true;
  if (!jwt && !usesHttpOnlyHostSession) {
    addLog('HOST_INIT 無 JWT，判定為未登入', 'warn');
    showAuthError();
    return;
  }

  if (Number.isFinite(Number(tgSafeAreaTop))) {
    viewportManager.setHostSafeTop(Number(tgSafeAreaTop));
  }
  viewportManager.fit();

  // An HttpOnly host keeps its bearer token in the parent server-side session.
  // The isolated game receives only an authenticated-host marker and delegates
  // every account read/write to that parent via postMessage.
  window.__agoraAuth = {
    token: jwt || '',
    authMode: usesHttpOnlyHostSession ? 'v2-http-only' : 'bearer',
    hostAuthenticated: usesHttpOnlyHostSession,
  };
  window.__hostDemoMode = !!demoMode;

  applyBalance(Number(hostBalance) || 0);

  if (username) {
    safeLocalStorageSet('first_name', username);
    window.__agoraAuth.firstName = username;
  }

  fetchAndApplyBalance().catch(() => {});
  startPaytableLoadOnce('HOST_INIT');

  addLog(`[CORE] HOST_INIT: balance=${hostBalance} USDT demo=${demoMode}`, 'info');
};

window._game_showAuthError = showAuthError;

// ===== Loading readiness gates =====
// Spin button stays disabled (set in HTML) until the paytable has loaded.
// The 3D model loads in the background and does not block gameplay.
let _modelReady    = true;  // not a gate — model loads in background
let _paytableReady = false;
let _paytableLoadStarted = false;

function _checkAndUnlockSpin() {
  if (window.__gameHost?.isRetired()) return;
  if (window.__gameHost?.isRecoveryBlocked?.()) return;
  if (!_modelReady || !_paytableReady) return;
  if (!_loaderHidden) hideLoader();
  spinBtn.disabled = false;
  addLog('遊戲就緒，可以開始旋轉', 'info');
}

// Auth timeout: if HOST_INIT hasn't arrived (and set a JWT) within the allowed
// window, treat the session as unauthenticated and show the error screen.
// Flutter self-host retries localStorage for up to 15 s on first launch, so
// use 18 s to give the adapter enough room before giving up.
setTimeout(function _authCheckTimeout() {
  if (window.__agoraAuth?.token || window.__agoraAuth?.hostAuthenticated) return;
  addLog('HOST_INIT 超時未到，判定為未登入', 'warn');
  showAuthError();
}, 18000);

// Safety valve: if the paytable never signals ready within 32 s (e.g. HOST_INIT
// was delayed or carried no JWT), unlock the game so it remains playable.
setTimeout(function _paytableReadyFallback() {
  if (_paytableReady) return;
  _paytableReady = true;
  addLog('賠率表加載超時，以默認賠率繼續', 'warn');
  _checkAndUnlockSpin();
}, 32000);
const jackpotMarqueeTextEl = document.getElementById('jackpot-marquee-text');

// Bet amount is shown directly as the cb-label under the + button.
function refreshSpinStatus() {
  if (betLabel) betLabel.textContent = (currentBet() / 100).toFixed(2);
}

let _statusToastTimer = null;
/** Briefly show a toast message as the bet label, then restore the amount. */
function showStatusToast(msg, colorHex, durationMs = 2200) {
  if (!betLabel) return;
  clearTimeout(_statusToastTimer);
  betLabel.textContent = msg;
  betLabel.style.color = colorHex;
  _statusToastTimer = setTimeout(() => {
    betLabel.style.color = '';
    refreshSpinStatus();
  }, durationMs);
}

function getDisplayUsername() {
  return (
    safeLocalStorageGet('first_name') ||
    window.__agoraAuth?.firstName ||
    '貴賓'
  );
}

function refreshJackpotBanner() {
  if (!jackpotMarqueeTextEl) return;
  // Show demo/trial mode banner when host flagged insufficient funds.
  if (window.__hostDemoMode) {
    const username = getDisplayUsername();
    jackpotMarqueeTextEl.textContent = `尊敬的 ${username} 當前為試玩模式　✦　充值後可以解鎖真實模式`;
    return;
  }
  jackpotMarqueeTextEl.textContent = '月光舞台大獎高達500倍！';
}

function updateBalanceDisplay() {
  balanceEl.textContent = 'USDT ' + (balance / 100).toFixed(2);
  walletUpdateBalance(balance / 100);
  refreshSpinStatus();
  refreshJackpotBanner();
}

// Fetch the user's current balance from the /auth/me endpoint and apply it.
// Called after HOST_INIT sets window.__agoraAuth.token so we always display
// the real server-side balance (HOST_INIT balance may be zero/stale if the
// Dart profile fetch failed).
//
// /auth/me response shapes supported:
//   { userInfo: { balance: 1.23 } }          ← standard server response
//   { data: { balance: 1.23 } }              ← legacy wrapper
//   { balance: 1.23 }                        ← flat (Telegram exchange-jwt compat)
async function fetchAndApplyBalance(_jwt) {
  const usdt = await window.__gameHost?.getBalance();
  if (window.__gameHost?.isRetired()) return;
  if (usdt === null || usdt === undefined) return;
  applyBalance(usdt);
  window.__hostDemoMode = usdt < 0.25;
  refreshJackpotBanner();
  addLog(`餘額已更新: USDT ${usdt.toFixed(2)}`, 'info');
}

// Apply balance received from the host (USDT float → units ×100).
function applyBalance(usdt) {
  if (!Number.isFinite(usdt) || usdt < 0) {
    addLog(`applyBalance: 無效值 ${usdt}，略過`, 'warn');
    return;
  }
  balance = Math.round(usdt * 100);
  updateBalanceDisplay();
  addLog(`餘額已更新: USDT ${(balance / 100).toFixed(2)}`, 'info');
}

const PAYTABLE_MAX_ATTEMPTS = 3;
const PAYTABLE_RETRY_DELAYS_MS = [1000, 2500];

function startPaytableLoadOnce(reason = 'startup') {
  if (_paytableLoadStarted) return;
  _paytableLoadStarted = true;
  addLog(`[RTP] start reason=${reason}`, 'info');
  loadAndApplyPaytable().catch((e) => {
    addLog(`賠率表啟動失敗: ${e}`, 'warn');
  });
}

// Load paytable multipliers from backend and apply to UI.
async function loadAndApplyPaytable(attempt = 1) {
  let shouldRetry = false;
  try {
    addLog(`[RTP→] attempt=${attempt}/${PAYTABLE_MAX_ATTEMPTS} jwt=${window.__agoraAuth?.token ? '✓' : '✗'} adapter=${window.__gameHost ? '✓' : '✗'}`, 'info');
    const rtpData = await window.__gameHost?.getRtp();
    if (window.__gameHost?.isRetired()) return;
    addLog(`[RTP←] data=${rtpData ? JSON.stringify(rtpData).slice(0, 80) : 'null'}`, 'info');

    if (!rtpData) {
      addLog('賠率表數據為空', 'warn');
      shouldRetry = true;
      return;
    }

    // Build entry rows from backend and keep original visual style.
    const rows = [];

    if (Array.isArray(rtpData.entries)) {
      rtpData.entries.forEach((entry) => {
        const parsed = _parseRtpEntry(entry);
        if (parsed) rows.push(parsed);
      });
    }

    // Fallback for legacy map/array paytable formats (no combo string available).
    if (rows.length === 0) {
      const paytable = rtpData.paytable ?? rtpData;
      if (Array.isArray(paytable)) {
        paytable.forEach((entry) => {
          const symbolId = Number(entry?.symbolId ?? entry?.symIdx ?? entry?.symbol);
          const count = Math.min(3, Math.floor(Number(entry?.count ?? entry?.matchCount)));
          const multiplier = Number(entry?.multiplier ?? entry?.payout);
          if (isNaN(symbolId) || isNaN(count) || isNaN(multiplier)) return;
          if (symbolId < 0 || symbolId >= spriteMap.length) return;
          rows.push({ symIds: Array(count).fill(symbolId), multiplier });
        });
      } else if (paytable && typeof paytable === 'object') {
        Object.keys(paytable).forEach((sid) => {
          const symbolId = Number(sid);
          if (isNaN(symbolId) || symbolId < 0 || symbolId >= spriteMap.length) return;
          Object.keys(paytable[sid] || {}).forEach((c) => {
            const count = Math.min(3, Math.floor(Number(c)));
            const multiplier = Number(paytable[sid][c]);
            if (isNaN(count) || isNaN(multiplier)) return;
            rows.push({ symIds: Array(count).fill(symbolId), multiplier });
          });
        });
      }
    }

    // Dedup by exact symbol sequence — keeps consolation prizes separate from WILD combos.
    const dedupMap = new Map();
    rows.forEach((row) => {
      const key = row.symIds.join(',');
      const prev = dedupMap.get(key);
      if (!prev || row.multiplier > prev.multiplier) {
        dedupMap.set(key, row);
      }
    });
    rows.length = 0;
    dedupMap.forEach((row) => rows.push(row));

    rows.sort((a, b) => b.multiplier - a.multiplier);
    const renderedCount = _renderPaytableRows(rows);

    if (renderedCount > 0) {
      addLog(`賠率表已更新 (${renderedCount} 項，首屏最多 8 項)`, 'info');
    } else {
      addLog('賠率表數據格式無法解析', 'warn');
      console.warn('[Paytable] Received data:', rtpData);
      shouldRetry = true;
    }
  } catch (e) {
    addLog(`賠率表加載失敗: ${e}`, 'warn');
    shouldRetry = true;
  } finally {
    if (shouldRetry && !window.__gameHost?.isRetired() && attempt < PAYTABLE_MAX_ATTEMPTS) {
      const delayMs = PAYTABLE_RETRY_DELAYS_MS[Math.min(
        attempt - 1,
        PAYTABLE_RETRY_DELAYS_MS.length - 1,
      )];
      addLog(`賠率表將於 ${(delayMs / 1000).toFixed(1)} 秒後重試`, 'warn');
      setTimeout(() => {
        loadAndApplyPaytable(attempt + 1).catch((e) => {
          addLog(`賠率表重試排程失敗: ${e}`, 'warn');
        });
      }, delayMs);
      return;
    }

    // Mark paytable ready regardless of success/error/early-return so the
    // spin button is never permanently blocked by a failed paytable fetch.
    _paytableReady = true;
    _checkAndUnlockSpin();
  }
}

updateBalanceDisplay();
setTimeout(() => startPaytableLoadOnce('startup'), 0);

// ===== Bet cycling =====
document.getElementById('btn-bet').addEventListener('click', () => {
  if (isSpinning) return;
  betIdx = (betIdx + 1) % BET_LEVELS.length;
  refreshSpinStatus();
  // Flash the row2 badge to signal the bet change
  if (betLabel) { betLabel.style.animation = 'none'; void betLabel.offsetWidth; betLabel.style.animation = 'betFlash .4s ease'; }
});

// ===== Function menu (≡ button) =====
createMenuManager({
  menuPopupEl: document.getElementById('menu-popup'),
  menuButtonEl: document.getElementById('btn-menu'),
  copyButtonEl: document.getElementById('menu-copy-log'),
  clearButtonEl: document.getElementById('menu-clear-log'),
  getLogsText: () => logManager.getLogsText(),
  onCopySuccess: () => addLog('日誌已複製到剪貼板', 'info'),
  onClear: () => logManager.clearLogs(),
  promptFn: typeof window.prompt === 'function' ? window.prompt.bind(window) : null,
});

// ===== Auto-spin state =====
let autoSpin      = false;
let autoTimer     = null;
let pressTimer    = null;
const _spinRing       = document.getElementById('spin-ring');
const _spinAutoBadge  = document.getElementById('spin-auto-badge');

function _setAutoSpinUI(active) {
  _spinRing.classList.toggle('auto-active', active);
  _spinAutoBadge.classList.toggle('hidden', !active);
}

window._game_onHostRetired = function () {
  autoSpin = false;
  isSpinning = false;
  clearTimeout(autoTimer);
  clearTimeout(pressTimer);
  _setAutoSpinUI(false);
  if (walletIsOpen()) closeWalletPanel();
  delete window.__agoraAuth;
  delete window.__hostDemoMode;
  applyBalance(0);
  spinBtn.disabled = true;
  showAuthError();
};
if (window.__gameHost?.isRetired()) window._game_onHostRetired();

window._game_onRecoveryBlocked = function () {
  cancelAutoSpin();
  clearTimeout(pressTimer);
  isSpinning = false;
  spinBtn.disabled = true;
};
window._game_onRecoveryReady = function () {
  if (!isSpinning) _checkAndUnlockSpin();
};
window._game_onRecoveryComplete = async function () {
  cancelAutoSpin();
  isSpinning = true;
  spinBtn.disabled = true;
  await fetchAndApplyBalance().catch(() => {});
  if (window.__gameHost?.isRetired()) return;
  isSpinning = false;
  spinBtn.disabled = false;
};
if (window.__gameHost?.isRecoveryBlocked?.()) window._game_onRecoveryBlocked();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAutoSpin(); clearTimeout(pressTimer); }
});

// Long-press spin button → toggle auto-spin
spinBtn.addEventListener('pointerdown', () => {
  if (window.__gameHost?.isRetired()) return;
  if (window.__gameHost?.isRecoveryBlocked?.()) return;
  pressTimer = setTimeout(() => {
    if (window.__gameHost?.isRetired()) return;
    if (window.__gameHost?.isRecoveryBlocked?.() || document.hidden) return;
    autoSpin = !autoSpin;
    if (!autoSpin) clearTimeout(autoTimer); // toggling off: cancel pending scheduled spin
    _setAutoSpinUI(autoSpin);
    if (autoSpin && !isSpinning) doSpin();
  }, AUTO_SPIN_PRESS_DELAY);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev =>
  spinBtn.addEventListener(ev, () => clearTimeout(pressTimer))
);

// ===== Spin button – normal tap =====
spinBtn.addEventListener('click', () => { if (!autoSpin) doSpin(); });

// ── Client seed generation (provably-fair) ────────────────────────────────────
function generateClientSeed() {
  if (typeof crypto !== 'undefined') {
    if (crypto.randomUUID) return crypto.randomUUID();
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

// ── Sound Manager ─────────────────────────────────────────────────────────────
const soundManager = (() => {
  // Respect the user's previous mute preference across sessions.
  let _muted = safeLocalStorageGet('_slot_muted') === '1';

  function _make(src, loop) {
    const a = new Audio(src);
    a.loop    = !!loop;
    a.preload = 'auto';
    return a;
  }

  const _spinSnd = _make('../_shared/sound/mixkit-arcade-slot-machine-wheel-1933.wav', true);
  const _winSnd  = _make('../_shared/sound/mixkit-slot-machine-win-1928.wav', false);
  _spinSnd.volume = 0.55;
  _winSnd.volume  = 0.85;

  return {
    isMuted: () => _muted,
    toggleMute() {
      _muted = !_muted;
      safeLocalStorageSet('_slot_muted', _muted ? '1' : '0');
      if (_muted) { _spinSnd.pause(); _winSnd.pause(); }
      return _muted;
    },
    playSpin() {
      if (_muted) return;
      _spinSnd.currentTime = 0;
      _spinSnd.play().catch(() => {});
    },
    stopSpin() {
      _spinSnd.pause();
      _spinSnd.currentTime = 0;
    },
    playWin() {
      if (_muted) return;
      _winSnd.currentTime = 0;
      _winSnd.play().catch(() => {});
    },
  };
})();

// Mute toggle — ctrl-bar btn-mute button (always visible).
const _muteBtn  = document.getElementById('btn-mute');
const _muteDisc = document.getElementById('mute-disc');
function _syncMuteUI(muted) {
  _muteDisc.textContent = muted ? '🔇' : '🔊';
  _muteBtn.classList.toggle('is-muted', muted);
  _muteBtn.querySelector('.cb-label').textContent = muted ? '取消靜音' : '靜音';
}
_syncMuteUI(soundManager.isMuted());
_muteBtn.addEventListener('click', () => _syncMuteUI(soundManager.toggleMute()));

// ===== Transaction history panel =====
const txnPanel    = document.getElementById('txn-panel');
const txnBackdrop = document.getElementById('txn-backdrop');
const txnList     = document.getElementById('txn-list');
const txnLoadMore = document.getElementById('txn-load-more');
let _txnPage      = 1;
let _txnHasMore   = false;
let _txnLoading   = false;

const TXN_TYPE_LABELS = {
  DEPOSIT:   '入款', WITHDRAW:  '出款', PAYMENT:   '支出',
  RECEIVE:   '收款', REFUND:    '退款', STAKING:   '質押',
  UNSTAKING: '解質押', INTEREST: '利息',
};

// If Flutter bridge hasn't rebuilt yet, type may still arrive as {value:'...'} object.
function _txnTypeStr(raw) {
  if (!raw) return '';
  if (typeof raw === 'string') return raw;
  // Dart enum serialized as object: {value: 'PAYMENT'} or has toString
  return raw.value || String(raw);
}

function _txnIsInflow(type, amount) {
  return amount > 0;
}

function _txnFormatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth()+1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Strip technical fields (gameId=, clientRoundId=) from backend description,
 *  and convert multiplier= to a readable × suffix. */
function _cleanTxnDesc(raw) {
  if (!raw) return '';
  const parts    = raw.split(' | ');
  let result     = parts[0].trim();
  const multPart = parts.find(p => p.startsWith('multiplier='));
  if (multPart) result += ' ×' + multPart.replace('multiplier=', '');
  return result;
}

function _renderTxnRows(rows) {
  rows.forEach(t => {
    const amount   = t.amount ?? 0;
    const typeKey  = _txnTypeStr(t.type);
    const dir      = _txnIsInflow(typeKey, amount) ? 'in' : 'out';
    const sign     = amount > 0 ? '+' : '';
    const typeText = TXN_TYPE_LABELS[typeKey] || typeKey || '其他';
    const desc     = _cleanTxnDesc(t.description || t.remark || '');
    const num      = new Intl.NumberFormat('en-US', {minimumFractionDigits:2, maximumFractionDigits:2}).format(Math.abs(amount));
    const currency = /^[A-Z]{2,10}$/.test(t.currency || '') ? t.currency : 'USDT';

    const row     = document.createElement('div');
    row.className = 'txn-row';

    const iconEl = document.createElement('div');
    iconEl.className = `txn-icon ${dir}`;
    iconEl.textContent = dir === 'in' ? '↑' : '↓';

    const bodyEl = document.createElement('div');
    bodyEl.className = 'txn-body';

    const typeEl = document.createElement('div');
    typeEl.className = 'txn-type';
    typeEl.textContent = typeText;
    bodyEl.appendChild(typeEl);

    if (desc) {
      const descEl = document.createElement('div');
      descEl.className = 'txn-desc';
      descEl.textContent = desc;
      bodyEl.appendChild(descEl);
    }

    const rightEl = document.createElement('div');
    rightEl.className = 'txn-right';

    const amtEl = document.createElement('div');
    amtEl.className = `txn-amt ${dir}`;
    amtEl.textContent = `${sign}${num} ${currency}`;

    const timeEl = document.createElement('div');
    timeEl.className = 'txn-time';
    timeEl.textContent = _txnFormatTime(t.createdAt);

    rightEl.appendChild(amtEl);
    rightEl.appendChild(timeEl);
    row.appendChild(iconEl);
    row.appendChild(bodyEl);
    row.appendChild(rightEl);
    txnList.appendChild(row);
  });
}

async function _fetchTransactions(page) {
  return window.__gameHost.getTransactions(page, 10);
}

async function _loadTxnPage(refresh) {
  if (_txnLoading) return;
  _txnLoading = true;
  txnLoadMore.disabled = true;

  if (refresh) {
    _txnPage = 1;
    txnList.innerHTML = '<div class="txn-spinner">&#9679;&#9679;&#9679;</div>';
  }

  try {
    const data = await _fetchTransactions(_txnPage);
    if (refresh) txnList.innerHTML = '';
    const rows = data?.content ?? [];
    if (rows.length === 0 && refresh) {
      txnList.innerHTML = '<div class="txn-empty">暫無紀錄</div>';
    } else {
      _renderTxnRows(rows);
      _txnPage++;
    }
    _txnHasMore = data?.hasMore ?? false;
  } catch (e) {
    if (refresh) txnList.innerHTML = `<div class="txn-empty">載入失敗: ${e.message}</div>`;
    addLog(`帳變紀錄載入失敗: ${e.message}`, 'warn');
  } finally {
    _txnLoading = false;
    txnLoadMore.disabled = !_txnHasMore;
    txnLoadMore.textContent = _txnHasMore ? '載入更多' : '已全部載入';
  }
}

function openTxnPanel() {
  if (walletIsOpen()) closeWalletPanel();
  txnPanel.style.display = 'flex';
  txnBackdrop.classList.add('open');
  // Force reflow so transition plays
  txnPanel.getBoundingClientRect();
  txnPanel.classList.add('open');
  _loadTxnPage(true);
}

function closeTxnPanel() {
  txnPanel.classList.remove('open');
  txnBackdrop.classList.remove('open');
  txnPanel.addEventListener('transitionend', () => {
    if (!txnPanel.classList.contains('open')) txnPanel.style.display = 'none';
  }, { once: true });
}

function _goPage(dest) {
  document.getElementById('menu-popup').classList.remove('open');
  if (
    (dest === 'deposit' || dest === 'withdraw') &&
    !usesHttpOnlySlotHost()
  ) {
    openWalletPanel(dest);
    return;
  }
  window.__gameHost?.navigate(dest);
}

document.getElementById('menu-deposit').addEventListener('click',  () => _goPage('deposit'));
document.getElementById('menu-withdraw').addEventListener('click', () => _goPage('withdraw'));

document.getElementById('menu-txn').addEventListener('click', () => {
  // Close menu popup first
  document.getElementById('menu-popup').classList.remove('open');
  if (usesHttpOnlySlotHost()) {
    window.__gameHost?.navigate('transactions');
    return;
  }
  openTxnPanel();
});
document.getElementById('txn-close').addEventListener('click', closeTxnPanel);
txnBackdrop.addEventListener('click', closeTxnPanel);
txnLoadMore.addEventListener('click', () => _loadTxnPage(false));

initWalletPanel({
  isActive:        () => !window.__gameHost?.isRetired(),
  getToken:        () => usesHttpOnlySlotHost()
    ? '' : window.__agoraAuth?.token || safeLocalStorageGet('_flutter_game_jwt') || '',
  getBalance:      () => window.__gameHost?.getBalance?.(),
  onBalanceChange: (usdt) => {
    if (window.__gameHost?.isRetired()) return;
    balance = Math.round(usdt * 100);
    window.__hostDemoMode = usdt < 0.25;
    updateBalanceDisplay();
  },
  onLog:        (msg, level) => addLog(msg, level),
  onBeforeOpen: () => closeTxnPanel(),
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (walletIsOpen()) closeWalletPanel();
  else if (txnPanel.classList.contains('open')) closeTxnPanel();
});

// ── Paytable evaluation ──────────────────────────────────────────────────────
// IMPORTANT: Runtime visuals come from symbols.png + spriteMap (not SVG labels)
// Symbol index mapping currently in use:
//   0=apple, 1=cherry, 2=seven, 3=lemon, 4=bar, 5=grapes
// Paytable (multiplier applied to current bet):

async function doSpin() {
  if (window.__gameHost?.isRetired()) { window._game_onHostRetired(); return; }
  if (window.__gameHost?.isRecoveryBlocked?.()) { await window.__gameHost.openRecovery(); return; }
  if (document.hidden) { cancelAutoSpin(); return; }
  if (isSpinning) return;

  // Demo mode: trust server-confirmed balance if available.
  // __hostDemoMode may be stale (set from HOST_INIT before /auth/me completes),
  // so override it when we already know balance > 0 from the server.
  const isDemoMode = balance > 0 ? false : window.__hostDemoMode;

  isSpinning = true;
  spinBtn.disabled = true;
  winEl.textContent = '—';

  const _spinMode = isDemoMode ? 'DEMO' : 'REAL';

  // Delegate transport to the loaded adapter (flutter_adapter.js / tg_adapter.js).
  const _hostSpinResult = await window.__gameHost?.spin({
    betIndex:     betIdx,
    // Backend expects USDT amount; BET_LEVELS is stored as display units ×100.
    betAmount:    currentBet() / 100,
    mode:         _spinMode,
    clientSeed:   generateClientSeed(),
    nonce:        Date.now().toString(),
    clientRoundId: generateClientSeed(),
  }).catch((error) => {
    if (error?.name !== 'LegacyAuthRetiredError') addLog(`旋轉請求失敗: ${error}`, 'error');
    return null;
  });
  if (window.__gameHost?.isRetired()) { window._game_onHostRetired(); return; }

  // Backend must return a valid SPIN_RESULT; no client-side fallback.
  if (!(_hostSpinResult?.symbolIds?.length || _hostSpinResult?.symbols?.length)) {
    addLog(
      `旋轉請求失敗：後端無回應或返回無效結果` +
      ` | mode=${_spinMode} demo=${isDemoMode}` +
      ` | jwt=${window.__agoraAuth?.token ? '✓' : '✗ 無JWT'}` +
      ` | origin=${window.__gameOrigin || '未設定'}`,
      'error'
    );
    winEl.textContent = '—';
    showStatusToast('⚠ 旋轉失敗，請重試', '#ff8866');
    isSpinning  = false;
    spinBtn.disabled = false;
    if (autoSpin) { autoSpin = false; _setAutoSpinUI(false); }
    return;
  }

  // Apply symbols and host-managed balance from backend result.
  const forcedSyms = Array.isArray(_hostSpinResult.symbols) ? _hostSpinResult.symbols : null;
  const forcedSymbolIds = Array.isArray(_hostSpinResult.symbolIds)
    ? _hostSpinResult.symbolIds.map(v => Number(v))
    : (forcedSyms ? forcedSyms.map(_resolveSymIdx) : null);
  if (forcedSymbolIds && forcedSymbolIds.some(id => id < 0 || id >= spriteMap.length)) {
    addLog(`後端返回了範圍外的 symbolId: [${forcedSymbolIds}]，將以 0 替代`, 'warn');
    // Clamp invalid indices to 0 (first symbol) so they never crash the renderer
    for (let i = 0; i < forcedSymbolIds.length; i++) {
      if (forcedSymbolIds[i] < 0 || forcedSymbolIds[i] >= spriteMap.length) forcedSymbolIds[i] = 0;
    }
  }
  if (typeof _hostSpinResult.newBalance === 'number') {
    // applyBalance() converts USDT float → internal ×100 units and updates the display.
    applyBalance(_hostSpinResult.newBalance);
  }

  // Launch all reels with gradual acceleration (start at 10% speed, ramp up over ~20 frames)
  reelGroups.forEach(g => { g.userData.spinning = true; g.userData.speed = MAX_SPIN_SPEED * 0.1; });
  document.getElementById('reel-canvas-wrap').classList.add('reel-spinning');
  soundManager.playSpin();

  // Stop reels staggered — timing defined by REEL_STOP_DELAYS_MS constant.
  const stopDelays = REEL_STOP_DELAYS_MS;
  stopDelays.forEach((delay, i) => {
    setTimeout(() => {
      const strip = reelGroups[i];
      strip.userData.spinning = false;
      // Snap: find the card to land on the payline (y=0).
      // Steer to the backend-determined symbol so the visual result matches the API outcome.
      let closest = null;
      if (forcedSymbolIds !== null) {
        const targetIdx = Number(forcedSymbolIds[i]);
        if (targetIdx >= 0) {
          let minDist = Infinity;
          strip.children.forEach(card => {
            if (card.userData.symIdx === targetIdx) {
              const d = Math.abs(card.position.y);
              if (d < minDist) { minDist = d; closest = card; }
            }
          });
        }
      }
      // Safety: if the target symbol isn't present on this reel, snap to the geometrically-closest card.
      if (closest === null) {
        let minDist = Infinity;
        strip.children.forEach(card => {
          const d = Math.abs(card.position.y);
          if (d < minDist) { minDist = d; closest = card; }
        });
      }
      const snapShift = -closest.position.y;
      strip.children.forEach(card => { card.position.y += snapShift; });
      strip.userData.speed = 0;
      // Invalidate the cached maxY so the animation loop re-scans on the next spin start.
      strip.userData.maxY = undefined;
      // Remove motion blur when the last reel stops
      if (i === stopDelays.length - 1) {
        document.getElementById('reel-canvas-wrap').classList.remove('reel-spinning');
        soundManager.stopSpin();
      }
    }, delay);
  });

  // Resolve spin — all 3 reel stop timeouts (600 / 1050 / 1500 ms) have fired by now.
  setTimeout(async () => {
    if (window.__gameHost?.isRetired()) { window._game_onHostRetired(); return; }

    const multiplier = _hostSpinResult.multiplier ?? 0;
    const displaySymbols = (forcedSymbolIds || []).map(idx => {
      const n = Number(idx);
      return Number.isFinite(n)
        ? (spriteMap[n]?.name?.toUpperCase() ?? `SYM${n}`)
        : 'SYM?';
    });
    addLog(`花色: ${displaySymbols.join(' ')} → ×${multiplier}`, multiplier > 0 ? 'info' : 'warn');

    if (multiplier > 0) {
      const prize = Number(_hostSpinResult.prize ?? 0);
      if (!prize) addLog(`後端 multiplier=${multiplier} 但 winAmount 未返回`, 'warn');
      // Balance is managed by the host via SPIN_RESULT.newBalance; no local update needed.
      winEl.textContent = '+USDT ' + prize.toFixed(2);
      winEl.style.color = '#3cc864';
      soundManager.playWin();

      // Flash reel section border — remove first to restart animation if already playing
      reelSection.classList.remove('reel-win');
      void reelSection.offsetHeight; // force reflow so the removal takes effect before re-adding
      reelSection.classList.add('reel-win');
      reelSection.addEventListener('animationend', () => reelSection.classList.remove('reel-win'), { once: true });

      // Play character animation based on win level
      //   multiplier >= 10 → Big Win  (frames 1–219)
      //   multiplier  < 10 → Small Win (frames 220–369)
      _consecutiveMisses = 0;
      _playCharAnim(multiplier >= 10 ? 'big' : 'small');

      // Mobile haptic
      if (navigator.vibrate) navigator.vibrate([80, 40, 160]);

      // Win announcement overlay + coin rain for all wins
      const winTitle = multiplier >= 20 ? '大獎！BIG WIN！' : multiplier >= 10 ? '好彩！NICE WIN！' : '中獎！WIN！';
      showBigWin(prize, winTitle);
    } else {
      winEl.textContent = '—';
      winEl.style.color = '';
      // Fall animation after 2 consecutive no-wins (frames 370–420)
      _consecutiveMisses++;
      if (_consecutiveMisses >= 2) {
        _consecutiveMisses = 0;
        _playCharAnim('fall');
      }
    }

    // Acknowledge only after this outcome was presented. Lost acknowledgements
    // keep the durable result available and stop automatic spins.
    const acknowledged = await acknowledgePresentedSpin(_hostSpinResult);
    if (window.__gameHost?.isRetired()) { window._game_onHostRetired(); return; }
    isSpinning = false;
    if (acknowledged === false) { spinBtn.disabled = true; cancelAutoSpin(); return; }
    spinBtn.disabled = false;
    // Continue auto-spin: wait for any win overlay to dismiss first
    const overlayMs = multiplier >= 20 ? BIG_WIN_DISPLAY_MS : multiplier >= 3 ? WIN_DISPLAY_MS : 0;
    if (autoSpin) autoTimer = setTimeout(doSpin, overlayMs > 0 ? overlayMs : AUTO_SPIN_INTERVAL);
  }, 2000);
}

// ===== Back button – cancel auto-spin =====
async function acknowledgePresentedSpin(result) {
  if (result.operationId && document.hidden) {
    // A hidden page cannot count as having presented the financial outcome.
    // Preserve the durable receipt and show it for explicit acknowledgement.
    cancelAutoSpin();
    await window.__gameHost?.openRecovery?.();
    return false;
  }
  return window.__gameHost?.acknowledgeSpin?.(result.operationId);
}

/** Cancels auto-spin if it is currently active.
 *  Returns true if auto-spin was running (and has now been cancelled),
 *  false if nothing needed to be done.
 */
function cancelAutoSpin() {
  if (!autoSpin) return false;
  autoSpin = false;
  _setAutoSpinUI(false);
  clearTimeout(autoTimer);
  addLog('自動旋轉已取消', 'info');
  return true;
}

document.getElementById('btn-back').addEventListener('click', () => {
  if (!cancelAutoSpin()) {
    // __gameHost.navigate handles all branches:
    //   Branch 1 — native Flutter bridge (goBack handler)
    //   Branch 2 — iframe postMessage (GO_BACK)
    //   Branch 3 — TG hosted / self-host (Telegram.WebApp.close or history.back)
    window.__gameHost?.navigate('back');
  }
});

// ===== Big Win display =====
function spawnCoinRain() {
  const coinSyms = ['sym-diamond', 'sym-star', 'sym-sparkle', 'sym-moon', 'sym-diamond'];
  for (let i = 0; i < 22; i++) {
    const c    = document.createElement('span');
    const size = Math.round(16 + Math.random() * 18);
    const id   = coinSyms[Math.floor(Math.random() * coinSyms.length)];
    c.innerHTML = `<svg viewBox="0 0 100 100" width="${size}" height="${size}" fill="rgba(200,190,255,0.85)" aria-hidden="true"><use href="#${id}"/></svg>`;
    c.style.cssText =
      `position:fixed;pointer-events:none;z-index:495;display:inline-block;` +
      `left:${Math.random() * 100}%;top:-32px;` +
      `animation:coinFall ${1.3 + Math.random() * 1.8}s ${Math.random() * 0.9}s ease-in forwards`;
    document.body.appendChild(c);
    c.addEventListener('animationend', () => c.remove(), { once: true });
  }
}

function showBigWin(amount, title = 'BIG WIN!') {
  const bw  = document.getElementById('big-win');
  // Guard against reentrancy: if overlay is already showing, skip to avoid
  // orphaned setTimeout closures from concurrent calls fighting over the same element.
  if (!bw.classList.contains('hidden')) return;
  const bwT = document.getElementById('bw-title');
  const bwA = document.getElementById('bw-amount');
  bwT.textContent = title;
  bwA.textContent = '+USDT ' + Number(amount).toFixed(2);
  bw.classList.remove('hidden');
  bwT.style.animation = bwA.style.animation = 'none';
  void bw.offsetHeight; // 強制 reflow 以重置 CSS animation 狀態，使動畫可以重新播放 (reading offsetHeight triggers synchronous layout)
  bwT.style.animation = bwA.style.animation = '';
  spawnCoinRain();
  // Big wins stay longer; regular wins use a shorter display time
  const stayMs = title.includes('BIG WIN') ? 2300 : 1200;
  setTimeout(() => {
    bw.style.opacity = '0';
    bw.style.transition = 'opacity 0.9s';
    setTimeout(() => { bw.classList.add('hidden'); bw.style.opacity = ''; bw.style.transition = ''; }, 900);
  }, stayMs);
}

// ===== Resize handler =====
let _resizeDebounce;
window.addEventListener('resize', () => {
  clearTimeout(_resizeDebounce);
  _resizeDebounce = setTimeout(() => {
  const nW = reelSection.clientWidth;
  const nH = 340; // canvas render height is fixed; section is 198px with overflow:hidden
  camera.aspect = nW / nH;
  camera.updateProjectionMatrix();
  renderer.setSize(nW, nH);
  // Recompute pixel ratio: viewport scale may have changed on resize.
  renderer.setPixelRatio(calcDPR());
  // Recompute reel geometry so cards still fill the (re-sized) frustum exactly
  const geo = computeReelGeometry(nW, nH);
  // Guard: only rebuild card geometries when dimensions actually changed
  if (Math.abs(geo.CARD_W - CARD_W) < 1e-4) return;
  CARD_W = geo.CARD_W; CARD_H = geo.CARD_H; REEL_X = geo.REEL_X;
  STRIP_CLIP = (Math.floor(N_STRIP / 2) + 1) * CARD_H;
  reelGroups.forEach((strip, ri) => {
    strip.position.x = REEL_X[ri];
    strip.children.forEach((card, i) => {
      card.geometry.dispose();
      card.geometry = new THREE.PlaneGeometry(CARD_W, CARD_H);
      card.position.y = (i - Math.floor(N_STRIP / 2)) * CARD_H;
    });
    // Invalidate cached maxY — card positions were just reset above.
    strip.userData.maxY = undefined;
  });
  // Resize character renderer to match new center-stage dimensions
  const cW = charWrap.clientWidth  || nW;
  const cH = charWrap.clientHeight || nH;
  charCamera.aspect = cW / cH;
  charCamera.updateProjectionMatrix();
  charRenderer.setSize(cW, cH);
  charRenderer.setPixelRatio(calcDPR());
  }, 150);
});

// ===== Animation loop =====
const animationLoopManager = createAnimationLoopManager({
  renderer,
  scene,
  camera,
  reelGroups,
  fillLight,
  maxSpinSpeed: MAX_SPIN_SPEED,
  minSpinSpeed: MIN_SPIN_SPEED,
  getStripClip: () => STRIP_CLIP,
  getCardHeight: () => CARD_H,
  isMobile: IS_MOBILE,
  orbitLightA,
  orbitLightB,
  charRenderer,
  charScene,
  charCamera,
  charSpot,
  isCharAnimating: () => charAnimating,
  getCharMixer: () => charMixer,
});
animationLoopManager.start();

// ── Animation Debug Panel (only for usernames containing "redan") ─────────────
(function initAnimDebugPanel() {
  const panel    = document.getElementById('anim-debug-panel');
  const status   = document.getElementById('adb-status');

  function _isRedanUser() {
    return false;
  }

  function _showStatus(msg, ok = true) {
    status.textContent = msg;
    status.style.color = ok ? '#80ee80' : '#ff8866';
  }

  /** Rebuild a subclip from input fields and return the new action */
  function _rebuildAction(startInput, endInput, name) {
    if (!charMixer || !window.__anim_baseClip) return null;
    const s = Math.max(0, parseInt(startInput.value) || 0);
    const e = Math.max(s + 1, parseInt(endInput.value) || 1);
    startInput.value = s;
    endInput.value   = e;
    const clip   = THREE.AnimationUtils.subclip(window.__anim_baseClip, name, s, e, CHAR_FPS);
    const action = charMixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce);
    action.clampWhenFinished = false;
    return action;
  }

  /** Apply the current input values to the live actions */
  function applyFrames() {
    if (!charMixer || !window.__anim_baseClip) {
      _showStatus('模型尚未載入，無法套用', false); return;
    }
    [charActionBigWin, charActionSmallWin, charActionFall].forEach(a => { if (a) a.stop(); });

    charActionBigWin   = _rebuildAction(
      document.getElementById('adb-big-start'),
      document.getElementById('adb-big-end'), 'bigWin');
    charActionSmallWin = _rebuildAction(
      document.getElementById('adb-sm-start'),
      document.getElementById('adb-sm-end'), 'smallWin');
    charActionFall     = _rebuildAction(
      document.getElementById('adb-fall-start'),
      document.getElementById('adb-fall-end'), 'fall');

    _showStatus(`✅ 已套用：big=${document.getElementById('adb-big-start').value}-${document.getElementById('adb-big-end').value}  small=${document.getElementById('adb-sm-start').value}-${document.getElementById('adb-sm-end').value}  fall=${document.getElementById('adb-fall-start').value}-${document.getElementById('adb-fall-end').value}`);
    addLog(`[AnimDebug] 幀設定已套用`, 'info');
  }

  function resetDefaults() {
    document.getElementById('adb-big-start').value  = CHAR_FRAMES_BIG_WIN.start;
    document.getElementById('adb-big-end').value    = CHAR_FRAMES_BIG_WIN.end;
    document.getElementById('adb-sm-start').value   = CHAR_FRAMES_SMALL_WIN.start;
    document.getElementById('adb-sm-end').value     = CHAR_FRAMES_SMALL_WIN.end;
    document.getElementById('adb-fall-start').value = CHAR_FRAMES_FALL.start;
    document.getElementById('adb-fall-end').value   = CHAR_FRAMES_FALL.end;
    applyFrames();
  }

  // Play buttons
  document.querySelectorAll('.adb-play-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type;
      // Apply current inputs first so what you see is what plays
      applyFrames();
      _playCharAnim(type);
      _showStatus(`▶ 正在播放：${type}`);
      addLog(`[AnimDebug] 播放 ${type}`, 'info');
    });
  });

  document.getElementById('adb-apply-btn').addEventListener('click', applyFrames);
  document.getElementById('adb-reset-btn').addEventListener('click', resetDefaults);
  document.getElementById('anim-debug-close').addEventListener('click', () => {
    panel.style.display = 'none';
  });

  // Show panel only when user is authenticated as "redan"
  // Re-check every time HOST_INIT fires (username may arrive after init)
  const _origOnHostInit = window._game_onHostInit;
  window._game_onHostInit = function (data) {
    _origOnHostInit && _origOnHostInit(data);
    if (_isRedanUser()) panel.style.display = 'block';
  };
  // Also show if already authenticated (e.g. hot-reload)
  if (_isRedanUser()) panel.style.display = 'block';
})();

console.log('月光舞台 v3.0 已加載 – WebGL2 模式');
addLog('月光舞台 v3.0 已加載', 'info');
