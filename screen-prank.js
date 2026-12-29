"use strict";

(function () {
  const BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt"
  ];

  const PAINT_COLORS = [
    "#ef4444",
    "#3b82f6",
    "#f59e0b",
    "#10b981",
    "#a855f7",
    "#ec4899"
  ];

  const clientId = "qvf_" + Math.random().toString(36).slice(2, 10);

  // DOM references
  const triggerBtn = document.getElementById("prankTriggerBtn");
  const statusDot = document.getElementById("prankStatusDot");
  const triggerCode = document.getElementById("prankTriggerCode");
  const panel = document.getElementById("prankPanel");
  const closeBtn = document.getElementById("prankCloseBtn");
  const statusText = document.getElementById("prankStatusText");
  const myIdBadge = document.getElementById("prankMyIdBadge");
  const roomInput = document.getElementById("prankRoomInput");
  const randomBtn = document.getElementById("prankRandomBtn");
  const copyBtn = document.getElementById("prankCopyBtn");
  const connectBtn = document.getElementById("prankConnectBtn");
  const lobbyBtn = document.getElementById("prankLobbyBtn");
  const lobbyCountEl = document.getElementById("prankLobbyCount");
  const lobbyPanel = document.getElementById("prankLobbyPanel");
  const lobbyList = document.getElementById("prankLobbyList");
  const lobbyRefreshBtn = document.getElementById("prankLobbyRefreshBtn");
  const modePickerBtn = document.getElementById("prankModePickerBtn");
  const modeMenu = document.getElementById("prankModeMenu");
  const activeToolLabel = document.getElementById("prankActiveToolLabel");
  const activeToolCat = document.getElementById("prankActiveToolCat");
  const toolButtons = Array.from(document.querySelectorAll("[data-prank-tool]"));
  const colorRow = document.getElementById("prankColorRow");
  const colorDots = Array.from(document.querySelectorAll("[data-paint-color]"));
  const padCanvas = document.getElementById("prankPadCanvas");
  const padHint = document.getElementById("prankPadHint");
  const randomHitBtn = document.getElementById("prankRandomHitBtn");
  const clearBtn = document.getElementById("prankClearBtn");
  const soundToggleBtn = document.getElementById("prankSoundToggle");
  const overlayCanvas = document.getElementById("prankOverlayCanvas");
  const stickmanDock = document.getElementById("prankStickmanDock");
  const stickmanHandle = document.getElementById("prankStickmanHandle");
  const stickmanGhost = document.getElementById("prankStickmanGhost");
  const archeryBar = document.getElementById("prankArcheryBar");
  const myHpBadge = document.getElementById("prankMyHpBadge");
  const enemyHpBadge = document.getElementById("prankEnemyHpBadge");
  const archeryScoreEl = document.getElementById("prankArcheryScore");
  const moveLeftBtn = document.getElementById("prankMoveLeftBtn");
  const moveRightBtn = document.getElementById("prankMoveRightBtn");
  const archeryResetBtn = document.getElementById("prankArcheryResetBtn");
  const catcherBar = document.getElementById("prankCatcherBar");
  const catchCountBadge = document.getElementById("prankCatchCountBadge");
  const catchStreakBadge = document.getElementById("prankCatchStreakBadge");
  const catchDropBadge = document.getElementById("prankCatchDropBadge");
  const newBallBtn = document.getElementById("prankNewBallBtn");
  const kitchenBar = document.getElementById("prankKitchenBar");
  const kitchen3dCanvas = document.getElementById("prankKitchen3DCanvas");
  const kitchenOrderBadge = document.getElementById("prankKitchenOrderBadge");
  const kitchenServedBadge = document.getElementById("prankKitchenServedBadge");
  const kitchenCutBtn = document.getElementById("prankKitchenCutBtn");
  const kitchenTossBtn = document.getElementById("prankKitchenTossBtn");
  const kitchenResetBtn = document.getElementById("prankKitchenResetBtn");
  const stickerBar = document.getElementById("prankStickerBar");
  const stickerThumb = document.getElementById("prankStickerThumb");
  const stickerNameEl = document.getElementById("prankStickerName");
  const stickerUploadBtn = document.getElementById("prankStickerUploadBtn");
  const stickerFileInput = document.getElementById("prankStickerFile");
  const stickerResetBtn = document.getElementById("prankStickerResetBtn");
  const resultOverlay = document.getElementById("prankResultOverlay");
  const resultWordEl = document.getElementById("prankResultWord");
  const resultSubEl = document.getElementById("prankResultSub");
  const bloodDripsEl = document.getElementById("prankBloodDrips");

  if (!triggerBtn || !panel || !overlayCanvas) return;

  // Offscreen static decal canvas + active particle overlay
  const decalCanvas = document.createElement("canvas");
  const decalCtx = decalCanvas.getContext("2d");
  const overlayCtx = overlayCanvas.getContext("2d");
  const padCtx = padCanvas ? padCanvas.getContext("2d") : null;

  const state = {
    connected: false,
    connecting: false,
    homeCode: "",
    targetCode: "",
    tool: "smash",   // "smash" | "paint" | "scratch" | "stickman"
    paintColor: "random",
    soundEnabled: true,
    brokerIndex: 0,
    mqttClient: null,
    homeBc: null,
    targetBc: null,
    lobbyBc: null,
    peers: new Map(),
    onlineUsers: new Map(),
    knownHomeCodes: new Set(),
    lastLobbyReply: 0,
    heartbeatTimer: null,
    presenceTimer: null,
    fallbackTimer: null,
    rafId: null,
    particles: [],
    drips: [],
    flashes: [],
    stickmen: [],
    animating: false,
    draggingStickman: false,
    padDown: false,
    padLast: null,
    lastScratchSent: 0,
    lastPaintSent: 0,
    seenMsgIds: new Set(),
    archery: {
      active: false,
      myX: 0.18,
      myHp: 100,
      friendX: 0.8,
      friendHp: 100,
      friendActive: false,
      score: 0,
      aimAngle: -0.45,
      aimPower: 0.72,
      drawing: false,
      recoil: 0,
      hitFlash: 0,
      moveDir: 0,
      walkPhase: 0,
      dummyX: 0.8,
      dummyHp: 100,
      dummyHitFlash: 0,
      dummyDir: 1,
      arrows: [],
      stuckArrows: [],
      popups: [],
      banner: null
    },
    catcher: {
      active: false,
      role: "thrower", // "thrower" (creator) | "catcher" (other screen)
      catches: 0,
      rally: 0,
      misses: 0,
      ball: null,
      held: false,
      dragSource: null, // "pad" | "screen"
      dragSamples: [],
      cursorX: -100,
      cursorY: -100,
      cursorActive: false,
      net: {
        nodes: null,
        angle: 0,
        prevX: -100,
        prevY: -100,
        catchImpulse: 0
      }
    },
    gravity: {
      active: false,
      settling: false,
      bodies: []
    },
    sticker: {
      imgData: null,
      name: "Good Job!",
      chops: [],
      imgCache: new Map()
    },
    kitchen: {
      active: false,
      mode: "cut",
      served: 0,
      passed: 0,
      order: null,
      friendOrder: null,
      items: [],
      heldId: null,
      dragSource: null,
      dragSamples: [],
      cursorX: -200,
      cursorY: -200,
      prevCursorX: -200,
      prevCursorY: -200,
      cursorActive: false,
      mouseDown: false,
      knifeAngle: -0.65,
      knifeTrail: [],
      slashLines: [],
      lastSpawnTime: 0,
      nextItemId: 1,
      serveBanner: null
    }
  };

  // Seeded PRNG so cracks/splats stay consistent if needed
  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function generateFourDigits() {
    return String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  }

  function normalizeRoomCode(raw) {
    return String(raw || "").replace(/\D+/g, "").slice(0, 4);
  }

  function resizeOverlay() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (overlayCanvas.width !== Math.floor(w * dpr) || overlayCanvas.height !== Math.floor(h * dpr)) {
      // Preserve existing decals on resize
      const prev = document.createElement("canvas");
      prev.width = decalCanvas.width;
      prev.height = decalCanvas.height;
      if (prev.width > 0 && prev.height > 0) {
        prev.getContext("2d").drawImage(decalCanvas, 0, 0);
      }

      overlayCanvas.width = Math.floor(w * dpr);
      overlayCanvas.height = Math.floor(h * dpr);
      decalCanvas.width = overlayCanvas.width;
      decalCanvas.height = overlayCanvas.height;

      overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      decalCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prev.width > 0 && prev.height > 0) {
        decalCtx.drawImage(prev, 0, 0, w, h);
      }
      renderFrameOnce();
    }
  }

  function resizePad() {
    if (!padCanvas || !padCtx) return;
    const rect = padCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (padCanvas.width !== Math.floor(w * dpr) || padCanvas.height !== Math.floor(h * dpr)) {
      const prev = document.createElement("canvas");
      prev.width = padCanvas.width;
      prev.height = padCanvas.height;
      if (prev.width > 0 && prev.height > 0) {
        prev.getContext("2d").drawImage(padCanvas, 0, 0);
      }
      padCanvas.width = Math.floor(w * dpr);
      padCanvas.height = Math.floor(h * dpr);
      padCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (prev.width > 0 && prev.height > 0) {
        padCtx.drawImage(prev, 0, 0, w, h);
      }
    }
  }

  let resizeDebounceTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeDebounceTimer);
    resizeDebounceTimer = setTimeout(() => {
      resizeOverlay();
      resizePad();
    }, 120);
  }, { passive: true });
  resizeOverlay();

  // Procedural Web Audio SFX (zero external files)
  let audioCtx = null;
  function getAudio() {
    if (!state.soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => { });
    }
    return audioCtx;
  }

  function playSound(type) {
    try {
      const ctx = getAudio();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (type === "smash") {
        // Heavy punch impact thud
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
        g.gain.setValueAtTime(0.36, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);

        // Primary crystalline glass shatter burst
        const bufSize = Math.floor(ctx.sampleRate * 0.42);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          const env = Math.exp(-i / (ctx.sampleRate * 0.085));
          const crackle = Math.random() > 0.88 ? 1.5 : 0.75;
          data[i] = (Math.random() * 2 - 1) * env * crackle;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 2800;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.28, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        noise.connect(hp).connect(ng).connect(ctx.destination);
        noise.start(now);

        // High glass shard tinkle harmonics
        [3420, 4890, 6150].forEach((freq, idx) => {
          const tOsc = ctx.createOscillator();
          const tg = ctx.createGain();
          tOsc.type = "triangle";
          tOsc.frequency.setValueAtTime(freq + Math.random() * 320, now + idx * 0.025);
          tg.gain.setValueAtTime(0.045, now + idx * 0.025);
          tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.18 + idx * 0.05);
          tOsc.connect(tg).connect(ctx.destination);
          tOsc.start(now + idx * 0.025);
          tOsc.stop(now + 0.24 + idx * 0.05);
        });
      } else if (type === "paint") {
        // Liquid splosh impact thump
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);

        // Wet splatter burst
        const bufSize = Math.floor(ctx.sampleRate * 0.14);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.035));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1100, now);
        bp.frequency.exponentialRampToValueAtTime(520, now + 0.12);
        bp.Q.value = 1.4;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.16, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        noise.connect(bp).connect(ng).connect(ctx.destination);
        noise.start(now);
      } else if (type === "scratch") {
        const dur = 0.085;
        const bufSize = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let grain = 1;
        for (let i = 0; i < bufSize; i++) {
          if (i % 110 === 0) grain = 0.55 + Math.random() * 0.75;
          const env = Math.sin((Math.PI * i) / bufSize) * Math.exp(-i / (ctx.sampleRate * 0.042));
          data[i] = (Math.random() * 2 - 1) * env * grain;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        // Dry papery fiber rasp
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1950 + Math.random() * 550, now);
        bp.frequency.exponentialRampToValueAtTime(2800, now + dur);
        bp.Q.value = 1.15;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(bp).connect(g).connect(ctx.destination);
        noise.start(now);
      } else if (type === "bow") {
        // Bowstring twang
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);

        // Airy arrow whoosh
        const bufSize = Math.floor(ctx.sampleRate * 0.12);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.04));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1800, now);
        bp.frequency.exponentialRampToValueAtTime(750, now + 0.11);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.14, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        noise.connect(bp).connect(ng).connect(ctx.destination);
        noise.start(now);
      } else if (type === "arrow_hit") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === "win") {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          g.gain.setValueAtTime(0.14, now + idx * 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
          osc.connect(g).connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.36);
        });
      } else if (type === "lose") {
        [240, 190, 145].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(freq, now + idx * 0.13);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + idx * 0.13 + 0.22);
          g.gain.setValueAtTime(0.11, now + idx * 0.13);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.24);
          osc.connect(g).connect(ctx.destination);
          osc.start(now + idx * 0.13);
          osc.stop(now + idx * 0.13 + 0.25);
        });
      } else if (type === "bounce") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.06);
        g.gain.setValueAtTime(0.1, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === "throw") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === "catch") {
        [440, 660].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.04);
          g.gain.setValueAtTime(0.13, now + idx * 0.04);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.12);
          osc.connect(g).connect(ctx.destination);
          osc.start(now + idx * 0.04);
          osc.stop(now + idx * 0.04 + 0.13);
        });
      } else if (type === "cut") {
        // Sharp knife slice + crisp veggie crunch
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(760, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);

        const bufSize = Math.floor(ctx.sampleRate * 0.055);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 2600;
        bp.Q.value = 1.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.16, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        noise.connect(bp).connect(ng).connect(ctx.destination);
        noise.start(now);
      } else if (type === "serve") {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.055);
          g.gain.setValueAtTime(0.15, now + idx * 0.055);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.28);
          osc.connect(g).connect(ctx.destination);
          osc.start(now + idx * 0.055);
          osc.stop(now + idx * 0.055 + 0.3);
        });
      } else if (type === "miss") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.18);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
      } else if (type === "pan") {
        // Metallic skillet tap + warm oil sizzle burst
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);

        const bufSize = Math.floor(ctx.sampleRate * 0.28);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.11));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 3200;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.15, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        noise.connect(hp).connect(ng).connect(ctx.destination);
        noise.start(now);
      } else if (type === "oil") {
        // Pouring oil + loud flaring sizzle roar
        const bufSize = Math.floor(ctx.sampleRate * 0.42);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.18));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1400, now);
        bp.frequency.exponentialRampToValueAtTime(4200, now + 0.18);
        bp.Q.value = 0.85;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.24, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        noise.connect(bp).connect(ng).connect(ctx.destination);
        noise.start(now);
      } else if (type === "fall") {
        // Low rumble crash as page elements collapse
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.28);
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.31);
      } else if (type === "chop") {
        // Punchy rubber-stamp chop thump + crisp slap
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);

        const bufSize = Math.floor(ctx.sampleRate * 0.06);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1800;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.22, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        noise.connect(bp).connect(ng).connect(ctx.destination);
        noise.start(now);
      }
    } catch (_) {
      // Ignore audio restrictions
    }
  }

  // Drawing helpers (work on any ctx: full-screen decalCtx or mini padCtx)
  function drawSmashOn(ctx, x, y, scale, seed) {
    const rand = makeRng(seed);
    ctx.save();

    // 1) Irregular radial fracture rays (mix of short dense cracks & long stress lines)
    const rays = 16 + Math.floor(rand() * 7);
    const angles = [];
    for (let i = 0; i < rays; i++) {
      angles.push((i / rays) * Math.PI * 2 + (rand() - 0.5) * 0.26);
    }
    angles.sort((a, b) => a - b);

    const ringRadii = [18 * scale, 42 * scale, 78 * scale, 128 * scale];
    const ringNodes = ringRadii.map(() => []);
    const crackPaths = [];

    angles.forEach((baseAngle, rayIdx) => {
      const isLongStress = rayIdx % 3 === 0 || rand() > 0.65;
      const totalLen = (isLongStress ? 220 + rand() * 190 : 85 + rand() * 95) * scale;
      const segs = isLongStress ? 8 : 5;
      let cx = x;
      let cy = y;
      let ang = baseAngle;
      const pts = [{ x: cx, y: cy }];

      for (let s = 0; s < segs; s++) {
        const progress = (s + 1) / segs;
        ang += (rand() - 0.5) * (s < 2 ? 0.22 : 0.42);
        const segLen = (totalLen / segs) * (0.75 + rand() * 0.5);
        cx += Math.cos(ang) * segLen;
        cy += Math.sin(ang) * segLen;
        pts.push({ x: cx, y: cy });

        // Sample nodes near concentric fracture ring zones
        const dist = Math.hypot(cx - x, cy - y);
        ringRadii.forEach((targetR, rIdx) => {
          if (Math.abs(dist - targetR) < 22 * scale && ringNodes[rIdx].length <= rayIdx) {
            ringNodes[rIdx].push({ x: cx, y: cy, a: Math.atan2(cy - y, cx - x) });
          }
        });

        // Secondary & tertiary splinter branches
        if (s >= 1 && s <= segs - 2 && rand() > 0.45) {
          const branchPts = [{ x: cx, y: cy }];
          let bx = cx;
          let by = cy;
          let ba = ang + (rand() > 0.5 ? 0.42 : -0.42) + (rand() - 0.5) * 0.25;
          const bSegs = 2 + Math.floor(rand() * 2);
          for (let bs = 0; bs < bSegs; bs++) {
            ba += (rand() - 0.5) * 0.35;
            const bl = (22 + rand() * 34) * scale * (1 - progress * 0.35);
            bx += Math.cos(ba) * bl;
            by += Math.sin(ba) * bl;
            branchPts.push({ x: bx, y: by });
          }
          crackPaths.push({ pts: branchPts, width: Math.max(0.55, (1.25 - progress * 0.55) * scale), faint: true });
        }
      }

      crackPaths.push({ pts, width: (isLongStress ? 2.1 : 1.55) * scale, faint: false });
    });

    // 2) Tilted shattered-glass pane facets between inner rings (refraction & reflection)
    for (let r = 0; r < ringNodes.length - 1; r++) {
      const inner = ringNodes[r];
      const outer = ringNodes[r + 1];
      if (inner.length < 4 || outer.length < 4) continue;
      const count = Math.min(inner.length, outer.length);
      for (let i = 0; i < count; i++) {
        if (rand() > 0.58) continue;
        const a1 = inner[i];
        const a2 = inner[(i + 1) % inner.length];
        const b2 = outer[(i + 1) % outer.length];
        const b1 = outer[i];

        ctx.beginPath();
        ctx.moveTo(a1.x, a1.y);
        ctx.lineTo(a2.x, a2.y);
        ctx.lineTo(b2.x, b2.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.closePath();

        const tone = rand();
        if (tone < 0.45) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.12 + rand() * 0.22).toFixed(2)})`;
        } else if (tone < 0.8) {
          ctx.fillStyle = `rgba(186, 230, 253, ${(0.1 + rand() * 0.16).toFixed(2)})`;
        } else {
          ctx.fillStyle = `rgba(15, 23, 42, ${(0.05 + rand() * 0.08).toFixed(2)})`;
        }
        ctx.fill();
      }
    }

    // 3) Jagged concentric spiderweb cross-fractures
    ringNodes.forEach((pts, rIdx) => {
      if (pts.length < 3) return;
      pts.sort((a, b) => a.a - b.a);
      for (let i = 0; i < pts.length; i++) {
        if (rand() > 0.78) continue;
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        const w = Math.max(0.6, (1.5 - rIdx * 0.25) * scale);

        ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = Math.max(0.45, w * 0.52);
        ctx.beginPath();
        ctx.moveTo(p1.x + 0.9 * scale, p1.y + 0.9 * scale);
        ctx.lineTo(p2.x + 0.9 * scale, p2.y + 0.9 * scale);
        ctx.stroke();
      }
    });

    // 4) Double-edge refracted crack lines (shadow groove + bright specular highlight)
    crackPaths.forEach(({ pts, width, faint }) => {
      // Dark crack shadow
      ctx.strokeStyle = faint ? "rgba(15, 23, 42, 0.58)" : "rgba(15, 23, 42, 0.84)";
      ctx.lineWidth = width;
      ctx.lineJoin = "miter";
      ctx.lineCap = "round";
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // White/ice-blue glass edge highlight
      ctx.strokeStyle = faint ? "rgba(255, 255, 255, 0.72)" : "rgba(248, 250, 252, 0.95)";
      ctx.lineWidth = Math.max(0.45, width * 0.48);
      ctx.beginPath();
      pts.forEach((p, idx) =>
        idx === 0
          ? ctx.moveTo(p.x + 1.0 * scale, p.y + 0.8 * scale)
          : ctx.lineTo(p.x + 1.0 * scale, p.y + 0.8 * scale)
      );
      ctx.stroke();
    });

    // 5) Subtle LCD dead-pixel ink core & RGB hairline glitch near impact
    const glitchLines = 4;
    for (let g = 0; g < glitchLines; g++) {
      const gy = y + (rand() - 0.5) * 32 * scale;
      const gw = (34 + rand() * 75) * scale;
      const gx = x - gw * (0.25 + rand() * 0.5);
      const colors = ["rgba(0, 255, 255, 0.55)", "rgba(255, 0, 128, 0.5)", "rgba(15, 23, 42, 0.75)"];
      ctx.fillStyle = colors[g % colors.length];
      ctx.fillRect(gx, gy, gw, Math.max(0.9, 1.4 * scale));
    }

    // Pulverized white-frost impact ring + dark damaged LCD pit
    const frostGrad = ctx.createRadialGradient(x, y, 2 * scale, x, y, 26 * scale);
    frostGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    frostGrad.addColorStop(0.35, "rgba(241, 245, 249, 0.82)");
    frostGrad.addColorStop(0.7, "rgba(203, 213, 225, 0.35)");
    frostGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = frostGrad;
    ctx.beginPath();
    ctx.arc(x, y, 26 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Small jagged black LCD bruise at impact center
    ctx.fillStyle = "rgba(10, 14, 23, 0.85)";
    ctx.beginPath();
    const pitPts = 9;
    for (let i = 0; i < pitPts; i++) {
      const pa = (i / pitPts) * Math.PI * 2;
      const pr = (3.5 + rand() * 5.2) * scale;
      const px = x + Math.cos(pa) * pr;
      const py = y + Math.sin(pa) * pr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Tiny bright micro-splinters clustered around crater
    for (let m = 0; m < 18; m++) {
      const ma = rand() * Math.PI * 2;
      const md = (5 + rand() * 24) * scale;
      const mx = x + Math.cos(ma) * md;
      const my = y + Math.sin(ma) * md;
      ctx.fillStyle = m % 2 === 0 ? "rgba(255, 255, 255, 0.92)" : "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(mx, my, Math.max(1, 2.2 * scale), Math.max(1, 1.4 * scale));
    }

    ctx.restore();
  }

  function drawPaintOn(ctx, x, y, color, radius, seed) {
    const rand = makeRng(seed);
    ctx.save();

    // Smooth organic splash contour using quadratic curves
    const ptsCount = 26;
    const pts = [];
    for (let i = 0; i < ptsCount; i++) {
      const a = (i / ptsCount) * Math.PI * 2;
      const wave = 0.72 + rand() * 0.56 + (i % 3 === 0 ? rand() * 0.35 : 0);
      const r = radius * wave;
      pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
    }

    ctx.shadowColor = "rgba(15, 23, 42, 0.24)";
    ctx.shadowBlur = Math.max(4, radius * 0.22);
    ctx.shadowOffsetY = Math.max(1, radius * 0.06);
    ctx.fillStyle = color;

    ctx.beginPath();
    const firstMidX = (pts[ptsCount - 1].x + pts[0].x) * 0.5;
    const firstMidY = (pts[ptsCount - 1].y + pts[0].y) * 0.5;
    ctx.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < ptsCount; i++) {
      const next = pts[(i + 1) % ptsCount];
      const mx = (pts[i].x + next.x) * 0.5;
      const my = (pts[i].y + next.y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.closePath();
    ctx.fill();

    // Radial high-velocity splash arms & teardrop satellites
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const arms = 10 + Math.floor(rand() * 7);
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const armLen = radius * (1.25 + rand() * 1.45);
      const baseW = radius * (0.1 + rand() * 0.14);
      const tipR = radius * (0.07 + rand() * 0.11);

      const perpX = -Math.sin(a);
      const perpY = Math.cos(a);
      const sx = x + Math.cos(a) * (radius * 0.55);
      const sy = y + Math.sin(a) * (radius * 0.55);
      const ex = x + Math.cos(a) * armLen;
      const ey = y + Math.sin(a) * armLen;
      const ctrlDist = radius * (0.85 + rand() * 0.45);
      const cx = x + Math.cos(a + (rand() - 0.5) * 0.12) * ctrlDist;
      const cy = y + Math.sin(a + (rand() - 0.5) * 0.12) * ctrlDist;

      ctx.beginPath();
      ctx.moveTo(sx + perpX * baseW, sy + perpY * baseW);
      ctx.quadraticCurveTo(cx + perpX * (baseW * 0.25), cy + perpY * (baseW * 0.25), ex, ey);
      ctx.quadraticCurveTo(cx - perpX * (baseW * 0.25), cy - perpY * (baseW * 0.25), sx - perpX * baseW, sy - perpY * baseW);
      ctx.closePath();
      ctx.fill();

      // Bulbous tip & detached micro-droplets flying along the splash ray
      ctx.beginPath();
      ctx.arc(ex, ey, tipR, 0, Math.PI * 2);
      ctx.fill();

      const extraDrops = 1 + Math.floor(rand() * 3);
      for (let d = 0; d < extraDrops; d++) {
        const dd = armLen + radius * (0.18 + d * 0.28 + rand() * 0.35);
        const da = a + (rand() - 0.5) * 0.14;
        const dr = radius * (0.04 + rand() * 0.09);
        ctx.beginPath();
        ctx.arc(x + Math.cos(da) * dd, y + Math.sin(da) * dd, dr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle 3D wet paint depth gradient (thick glossy center, slightly deeper edge)
    const depthGrad = ctx.createRadialGradient(
      x - radius * 0.2,
      y - radius * 0.2,
      radius * 0.1,
      x,
      y,
      radius * 1.15
    );
    depthGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    depthGrad.addColorStop(0.65, "rgba(255, 255, 255, 0)");
    depthGrad.addColorStop(1, "rgba(15, 23, 42, 0.16)");
    ctx.fillStyle = depthGrad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Crisp wet-gloss specular ridges
    ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
    ctx.beginPath();
    ctx.ellipse(
      x - radius * 0.28,
      y - radius * 0.3,
      radius * 0.26,
      radius * 0.1,
      -Math.PI / 4,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
    ctx.beginPath();
    ctx.arc(x - radius * 0.45, y - radius * 0.05, Math.max(1.2, radius * 0.065), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawScratchOn(ctx, x1, y1, x2, y2, scale, seed) {
    const rand = makeRng(seed);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    const steps = Math.max(5, Math.min(44, Math.ceil(len / (6.5 * scale))));
    const baseHalfW = Math.min(7.5, Math.max(2.6, 2.5 + len * 0.015)) * scale;

    const spine = [];
    const outerLeft = [];
    const outerRight = [];
    const innerLeft = [];
    const innerRight = [];

    let drift = 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const taper = Math.sin(t * Math.PI);
      const endLock = t === 0 || t === 1 ? 0 : 1;
      drift = drift * 0.6 + (rand() - 0.5) * 3.8 * scale * endLock;
      const sx = x1 + dx * t + nx * drift;
      const sy = y1 + dy * t + ny * drift;
      spine.push({ x: sx, y: sy, t });

      const tearW = baseHalfW * (0.38 + 0.72 * taper) * (0.68 + rand() * 0.68);
      const outerJaggedL = tearW + (1.4 + rand() * 2.4) * scale * (0.35 + taper * 0.65);
      const outerJaggedR = tearW + (1.4 + rand() * 2.4) * scale * (0.35 + taper * 0.65);
      const innerJaggedL = tearW * (0.55 + rand() * 0.4);
      const innerJaggedR = tearW * (0.55 + rand() * 0.4);

      outerLeft.push({ x: sx + nx * outerJaggedL, y: sy + ny * outerJaggedL });
      outerRight.push({ x: sx - nx * outerJaggedR, y: sy - ny * outerJaggedR });
      innerLeft.push({ x: sx + nx * innerJaggedL, y: sy + ny * innerJaggedL });
      innerRight.push({ x: sx - nx * innerJaggedR, y: sy - ny * innerJaggedR });
    }

    const traceRibbon = (leftPts, rightPts) => {
      ctx.beginPath();
      ctx.moveTo(leftPts[0].x, leftPts[0].y);
      for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
      for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
      ctx.closePath();
    };

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Soft paper crease / indentation shadow around the tear
    ctx.strokeStyle = "rgba(71, 85, 105, 0.16)";
    ctx.lineWidth = baseHalfW * 3.1;
    ctx.beginPath();
    ctx.moveTo(spine[0].x, spine[0].y);
    for (let i = 1; i < spine.length; i++) ctx.lineTo(spine[i].x, spine[i].y);
    ctx.stroke();

    // 2. Jagged torn white/cream outer paper margin
    traceRibbon(outerLeft, outerRight);
    ctx.fillStyle = "rgba(250, 246, 238, 0.94)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.62)";
    ctx.lineWidth = Math.max(0.6, 0.85 * scale);
    ctx.stroke();

    // 3. Recessed fibrous kraft/cardstock inner groove
    traceRibbon(innerLeft, innerRight);
    const grooveGrad = ctx.createLinearGradient(
      spine[0].x + nx * baseHalfW,
      spine[0].y + ny * baseHalfW,
      spine[0].x - nx * baseHalfW,
      spine[0].y - ny * baseHalfW
    );
    grooveGrad.addColorStop(0, "rgba(138, 121, 100, 0.86)");
    grooveGrad.addColorStop(0.5, "rgba(78, 67, 56, 0.92)");
    grooveGrad.addColorStop(1, "rgba(122, 107, 89, 0.86)");
    ctx.fillStyle = grooveGrad;
    ctx.fill();

    // Dark recessed tear core line
    ctx.strokeStyle = "rgba(38, 31, 25, 0.58)";
    ctx.lineWidth = Math.max(0.8, 1.35 * scale);
    ctx.beginPath();
    ctx.moveTo(spine[0].x, spine[0].y);
    for (let i = 1; i < spine.length; i++) ctx.lineTo(spine[i].x, spine[i].y);
    ctx.stroke();

    // 4. Fine exposed paper fiber cross-strands inside & fuzzy whiskers along torn edges
    for (let i = 1; i < spine.length - 1; i++) {
      const p = spine[i];
      if (rand() < 0.72) {
        const side = rand() > 0.5 ? 1 : -1;
        const edgePt = side > 0 ? outerLeft[i] : outerRight[i];
        const fLen = (2.5 + rand() * 5.8) * scale;
        const ang = Math.atan2(ny * side, nx * side) + (rand() - 0.5) * 0.95;
        ctx.strokeStyle = rand() > 0.35 ? "rgba(255, 253, 248, 0.92)" : "rgba(226, 214, 195, 0.85)";
        ctx.lineWidth = Math.max(0.5, (0.55 + rand() * 0.65) * scale);
        ctx.beginPath();
        ctx.moveTo(edgePt.x - nx * side * scale, edgePt.y - ny * side * scale);
        ctx.lineTo(edgePt.x + Math.cos(ang) * fLen, edgePt.y + Math.sin(ang) * fLen);
        ctx.stroke();
      }
      if (rand() < 0.55) {
        const fl = (2 + rand() * 4.5) * scale;
        const fang = Math.atan2(dy, dx) + (rand() - 0.5) * 1.4;
        ctx.strokeStyle = rand() > 0.45 ? "rgba(245, 238, 222, 0.52)" : "rgba(48, 40, 32, 0.42)";
        ctx.lineWidth = Math.max(0.45, 0.65 * scale);
        ctx.beginPath();
        ctx.moveTo(p.x - Math.cos(fang) * fl * 0.5, p.y - Math.sin(fang) * fl * 0.5);
        ctx.lineTo(p.x + Math.cos(fang) * fl, p.y + Math.sin(fang) * fl);
        ctx.stroke();
      }
    }

    // 5. Curled torn paper flaps peeling along edges
    const flapCount = len > 32 * scale ? Math.min(4, 1 + Math.floor(len / (68 * scale))) : (rand() < 0.4 ? 1 : 0);
    for (let f = 0; f < flapCount; f++) {
      const idx = Math.max(1, Math.min(spine.length - 2, Math.floor((0.18 + rand() * 0.64) * spine.length)));
      const side = rand() > 0.5 ? 1 : -1;
      const baseA = side > 0 ? outerLeft[idx] : outerRight[idx];
      const baseB = side > 0 ? outerLeft[Math.min(outerLeft.length - 1, idx + 1)] : outerRight[Math.min(outerRight.length - 1, idx + 1)];
      const curlH = (5 + rand() * 8) * scale;
      const tilt = (rand() - 0.5) * 5 * scale;
      const tipX = (baseA.x + baseB.x) * 0.5 + nx * side * curlH + tx * tilt;
      const tipY = (baseA.y + baseB.y) * 0.5 + ny * side * curlH + ty * tilt;

      // Shadow cast beneath curled paper flap
      ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
      ctx.beginPath();
      ctx.moveTo(baseA.x, baseA.y);
      ctx.lineTo(tipX + 1.5 * scale, tipY + 2 * scale);
      ctx.lineTo(baseB.x, baseB.y);
      ctx.closePath();
      ctx.fill();

      // Curled paper flap face
      const flapGrad = ctx.createLinearGradient(baseA.x, baseA.y, tipX, tipY);
      flapGrad.addColorStop(0, "#ede5d6");
      flapGrad.addColorStop(1, "#ffffff");
      ctx.fillStyle = flapGrad;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.68)";
      ctx.lineWidth = Math.max(0.5, 0.7 * scale);
      ctx.beginPath();
      ctx.moveTo(baseA.x, baseA.y);
      ctx.quadraticCurveTo((baseA.x + tipX) * 0.5 + tx * scale, (baseA.y + tipY) * 0.5 + ty * scale, tipX, tipY);
      ctx.lineTo(baseB.x, baseB.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 6. Faint surface scuff / nail-skid crease beside main tear
    const scuffCount = rand() > 0.35 ? 2 : 1;
    for (let s = 0; s < scuffCount; s++) {
      const side = s === 0 ? 1 : -1;
      const off = side * (baseHalfW * 1.85 + rand() * 5.5 * scale);
      const tStart = 0.08 + rand() * 0.25;
      const tEnd = Math.min(0.96, tStart + 0.35 + rand() * 0.45);
      const ax = x1 + dx * tStart + nx * off;
      const ay = y1 + dy * tStart + ny * off;
      const bx = x1 + dx * tEnd + nx * (off + (rand() - 0.5) * 3 * scale);
      const by = y1 + dy * tEnd + ny * (off + (rand() - 0.5) * 3 * scale);
      const mx = (ax + bx) * 0.5 + nx * (rand() - 0.5) * 2.5 * scale;
      const my = (ay + by) * 0.5 + ny * (rand() - 0.5) * 2.5 * scale;

      ctx.strokeStyle = "rgba(120, 106, 90, 0.34)";
      ctx.lineWidth = Math.max(0.6, 1.15 * scale);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(mx, my, bx, by);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 252, 246, 0.72)";
      ctx.lineWidth = Math.max(0.45, 0.7 * scale);
      ctx.beginPath();
      ctx.moveTo(ax + nx * 0.8 * scale, ay + ny * 0.8 * scale);
      ctx.quadraticCurveTo(mx + nx * 0.8 * scale, my + ny * 0.8 * scale, bx + nx * 0.8 * scale, by + ny * 0.8 * scale);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Trigger incoming attack on this screen
  function applySmashEffect(nx, ny, seed) {
    resizeOverlay();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const x = nx * w;
    const y = ny * h;
    const rand = makeRng(seed);

    drawSmashOn(decalCtx, x, y, 1, seed);

    // Impact flash + 3D flying glass shards
    state.flashes.push({ x, y, r: 8, maxR: 185, alpha: 0.95 });
    for (let i = 0; i < 28; i++) {
      const ang = rand() * Math.PI * 2;
      const spd = 2.8 + rand() * 11;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 4.2,
        size: 5 + rand() * 13,
        skew: 0.4 + rand() * 0.7,
        rot: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 0.34,
        alpha: 0.98,
        kind: "shard"
      });
    }

    document.body.classList.remove("prank-shake");
    void document.body.offsetWidth;
    document.body.classList.add("prank-shake");
    setTimeout(() => document.body.classList.remove("prank-shake"), 280);

    playSound("smash");
    startAnimLoop();
  }

  function applyPaintEffect(nx, ny, color, size, seed) {
    resizeOverlay();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const x = nx * w;
    const y = ny * h;
    const rand = makeRng(seed);
    const radius = size || (30 + rand() * 26);

    drawPaintOn(decalCtx, x, y, color, radius, seed);

    // High-velocity flying paint droplets that splat onto the glass
    const flyCount = 20;
    for (let i = 0; i < flyCount; i++) {
      const ang = rand() * Math.PI * 2;
      const spd = 4 + rand() * 11.5;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.2,
        size: 2.5 + rand() * 5.5,
        color,
        alpha: 0.96,
        life: 10 + Math.floor(rand() * 14),
        kind: "paint"
      });
    }

    // Spawn 4-6 glossy gravity paint drips
    const dripCount = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < dripCount; i++) {
      state.drips.push({
        x: x + (rand() - 0.5) * radius * 1.15,
        y: y + radius * (0.25 + rand() * 0.45),
        color,
        width: 3.5 + rand() * 5,
        vy: 0.55 + rand() * 1.1,
        life: 75 + rand() * 135
      });
    }

    playSound("paint");
    startAnimLoop();
  }

  function applyScratchEffect(nx1, ny1, nx2, ny2, seed) {
    resizeOverlay();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const x1 = nx1 * w;
    const y1 = ny1 * h;
    const x2 = nx2 * w;
    const y2 = ny2 * h;
    const rand = makeRng(seed);

    drawScratchOn(decalCtx, x1, y1, x2, y2, 1, seed);

    const paperPalette = ["#ffffff", "#faf6ee", "#efe6d5", "#e2d4bc"];
    const shredCount = 6 + Math.floor(rand() * 5);
    for (let i = 0; i < shredCount; i++) {
      const t = rand();
      state.particles.push({
        x: x1 + (x2 - x1) * t + (rand() - 0.5) * 10,
        y: y1 + (y2 - y1) * t + (rand() - 0.5) * 10,
        vx: (rand() - 0.5) * 3.6,
        vy: -0.8 - rand() * 2.4,
        size: 3 + rand() * 5.5,
        aspect: 0.45 + rand() * 0.6,
        rot: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 0.24,
        flutterPhase: rand() * Math.PI * 2,
        flutterAmp: 0.5 + rand() * 0.9,
        color: paperPalette[Math.floor(rand() * paperPalette.length)],
        alpha: 0.95,
        kind: "paperShred"
      });
    }

    playSound("scratch");
    startAnimLoop();
  }

  function spawnStickman(nx, ny, seed) {
    resizeOverlay();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const rand = makeRng(seed || Math.floor(Math.random() * 1e9));
    const accent = PAINT_COLORS[Math.floor(rand() * PAINT_COLORS.length)];
    const x = Math.max(26, Math.min(w - 26, nx * w));
    const y = Math.max(40, Math.min(h - 14, ny * h));
    const dir = rand() > 0.5 ? 1 : -1;

    state.stickmen.push({
      x,
      y,
      vx: dir * (1.2 + rand() * 1.4),
      vy: 0,
      dir,
      action: y < h - 22 ? "fall" : "walk",
      timer: 70 + Math.floor(rand() * 90),
      phase: rand() * Math.PI * 2,
      rot: 0,
      squash: 1,
      accent
    });

    if (state.stickmen.length > 8) {
      state.stickmen.shift();
    }

    playSound("paint");
    startAnimLoop();
  }

  function updateStickman(sm, w, h) {
    const floorY = h - 14;
    sm.squash += (1 - sm.squash) * 0.22;

    if (sm.action === "fall" || sm.action === "jump" || sm.action === "flip" || sm.y < floorY - 0.5) {
      sm.vy += 0.52;
      sm.x += sm.vx;
      sm.y += sm.vy;
      sm.phase += 0.24;
      if (sm.action === "flip") {
        sm.rot += sm.dir * 0.24;
      }
      if (sm.x < 24) {
        sm.x = 24;
        sm.dir = 1;
        sm.vx = Math.abs(sm.vx);
      } else if (sm.x > w - 24) {
        sm.x = w - 24;
        sm.dir = -1;
        sm.vx = -Math.abs(sm.vx);
      }
      if (sm.y >= floorY) {
        sm.y = floorY;
        sm.vy = 0;
        sm.rot = 0;
        sm.squash = 0.72;
        sm.action = Math.random() > 0.35 ? "walk" : "run";
        sm.vx = sm.dir * (sm.action === "run" ? 4.2 : 1.9);
        sm.timer = 90 + Math.floor(Math.random() * 120);
      }
      return;
    }

    sm.timer -= 1;
    if (sm.action === "walk") {
      sm.x += sm.vx;
      sm.phase += 0.2;
    } else if (sm.action === "run") {
      sm.x += sm.vx;
      sm.phase += 0.38;
    } else if (sm.action === "wave") {
      sm.phase += 0.24;
    } else if (sm.action === "sit") {
      sm.phase += 0.1;
    }

    if (sm.x < 24) {
      sm.x = 24;
      sm.dir = 1;
      sm.vx = Math.abs(sm.vx || 1.9);
    } else if (sm.x > w - 24) {
      sm.x = w - 24;
      sm.dir = -1;
      sm.vx = -Math.abs(sm.vx || 1.9);
    }

    if (sm.timer <= 0) {
      const r = Math.random();
      if (r < 0.32) {
        sm.action = "walk";
        if (Math.random() > 0.5) sm.dir *= -1;
        sm.vx = sm.dir * 1.9;
        sm.timer = 110 + Math.floor(Math.random() * 130);
      } else if (r < 0.56) {
        sm.action = "run";
        if (Math.random() > 0.6) sm.dir *= -1;
        sm.vx = sm.dir * 4.3;
        sm.timer = 75 + Math.floor(Math.random() * 85);
      } else if (r < 0.72) {
        sm.action = "jump";
        sm.vy = -9.5;
        sm.vx = sm.dir * 2.5;
      } else if (r < 0.84) {
        sm.action = "flip";
        sm.vy = -11.5;
        sm.vx = sm.dir * 2.8;
        sm.rot = 0;
      } else if (r < 0.93) {
        sm.action = "wave";
        sm.vx = 0;
        sm.timer = 75 + Math.floor(Math.random() * 55);
      } else {
        sm.action = "sit";
        sm.vx = 0;
        sm.timer = 90 + Math.floor(Math.random() * 70);
      }
    }
  }

  function drawStickman(ctx, sm) {
    ctx.save();
    ctx.translate(sm.x, sm.y);

    // Ground shadow
    const hDiff = Math.max(0, (window.innerHeight - 14) - sm.y);
    const shadowAlpha = Math.max(0.05, 0.22 - hDiff * 0.0012);
    const shadowW = Math.max(6, 14 - hDiff * 0.04);
    ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(0, Math.min(2, hDiff), shadowW, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(2 - sm.squash, sm.squash);
    if (sm.rot) {
      ctx.translate(0, -24);
      ctx.rotate(sm.rot);
      ctx.translate(0, 24);
    }

    const lean = sm.action === "run" ? sm.dir * 0.24 : sm.action === "walk" ? sm.dir * 0.07 : 0;
    ctx.rotate(lean);

    const bob =
      sm.action === "walk" ? Math.abs(Math.sin(sm.phase)) * 2.5 :
        sm.action === "run" ? Math.abs(Math.sin(sm.phase)) * 4 :
          sm.action === "sit" ? -9 : 0;

    const hipY = -20 - bob;
    const shoulderY = -36 - bob;
    const headY = -44 - bob;

    ctx.strokeStyle = "#172033";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Legs
    if (sm.action === "sit") {
      const swing = Math.sin(sm.phase) * 3;
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(sm.dir * 9, hipY + 3);
      ctx.lineTo(sm.dir * 10 + swing, hipY + 11);
      ctx.moveTo(0, hipY);
      ctx.lineTo(sm.dir * 7, hipY + 4);
      ctx.lineTo(sm.dir * 8 - swing, hipY + 11);
      ctx.stroke();
    } else if (sm.action === "fall") {
      const kick = Math.sin(sm.phase * 1.4) * 6;
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(-7 + kick, hipY + 10);
      ctx.lineTo(-5 + kick * 1.2, hipY + 19);
      ctx.moveTo(0, hipY);
      ctx.lineTo(7 - kick, hipY + 10);
      ctx.lineTo(5 - kick * 1.2, hipY + 19);
      ctx.stroke();
    } else if (sm.action === "flip") {
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(sm.dir * 8, hipY + 6);
      ctx.lineTo(sm.dir * 2, hipY + 13);
      ctx.moveTo(0, hipY);
      ctx.lineTo(sm.dir * 6, hipY + 8);
      ctx.lineTo(0, hipY + 14);
      ctx.stroke();
    } else if (sm.action === "wave") {
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(-6, 0);
      ctx.moveTo(0, hipY);
      ctx.lineTo(6, 0);
      ctx.stroke();
    } else {
      const stride = sm.action === "run" ? 11 : 7.5;
      const l1 = Math.sin(sm.phase) * stride;
      const l2 = Math.sin(sm.phase + Math.PI) * stride;
      const k1 = Math.max(0, -Math.cos(sm.phase)) * 5;
      const k2 = Math.max(0, -Math.cos(sm.phase + Math.PI)) * 5;
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(l1 * 0.65, hipY + 10 - k1 * 0.4);
      ctx.lineTo(l1, -k1);
      ctx.moveTo(0, hipY);
      ctx.lineTo(l2 * 0.65, hipY + 10 - k2 * 0.4);
      ctx.lineTo(l2, -k2);
      ctx.stroke();
    }

    // Torso
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(0, shoulderY);
    ctx.stroke();

    // Arms
    if (sm.action === "wave") {
      const wv = Math.sin(sm.phase * 1.4) * 5;
      ctx.beginPath();
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(-9, shoulderY - 6);
      ctx.lineTo(-13, shoulderY - 14 + wv);
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(9, shoulderY - 6);
      ctx.lineTo(13, shoulderY - 14 - wv);
      ctx.stroke();
    } else if (sm.action === "fall") {
      const flail = Math.sin(sm.phase * 1.5) * 4;
      ctx.beginPath();
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(-11, shoulderY - 10 + flail);
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(11, shoulderY - 10 - flail);
      ctx.stroke();
    } else if (sm.action === "sit") {
      ctx.beginPath();
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(-7, shoulderY + 11);
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(7, shoulderY + 11);
      ctx.stroke();
    } else {
      const armAmp = sm.action === "run" ? 10 : 6.5;
      const a1 = Math.sin(sm.phase + Math.PI) * armAmp;
      const a2 = Math.sin(sm.phase) * armAmp;
      ctx.beginPath();
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(a1, shoulderY + 11);
      ctx.moveTo(0, shoulderY);
      ctx.lineTo(a2, shoulderY + 11);
      ctx.stroke();
    }

    // Head + colorful headband + eyes
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, headY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Accent headband
    ctx.strokeStyle = sm.accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-6.5, headY - 2.5);
    ctx.lineTo(6.5, headY - 2.5);
    ctx.stroke();

    // Eyes facing direction
    const eyeOff = sm.action === "wave" || sm.action === "fall" ? 0 : sm.dir * 2.2;
    ctx.fillStyle = "#172033";
    ctx.beginPath();
    ctx.arc(eyeOff - 2, headY + 0.5, 1.1, 0, Math.PI * 2);
    ctx.arc(eyeOff + 2, headY + 0.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // =========================================================
  // CROSS-SCREEN ARCHERY ENGINE
  // =========================================================
  const ARCHERY_GRAVITY_NORM = 0.00046; // normalized screen-heights / frame^2

  function getDefaultArcherX() {
    if (state.targetCode && state.homeCode > state.targetCode) return 0.8;
    return 0.18;
  }

  function updateArcheryUI() {
    if (!archeryBar) return;
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
    if (myHpBadge) myHpBadge.textContent = `You ${state.archery.myHp}`;
    if (enemyHpBadge) {
      const targetHp = isPaired ? state.archery.friendHp : state.archery.dummyHp;
      enemyHpBadge.textContent = `${isPaired ? "Friend" : "Dummy"} ${targetHp}`;
    }
    if (archeryScoreEl) archeryScoreEl.textContent = `Hits ${state.archery.score}`;
  }

  function syncArcherState() {
    if (state.connected && state.targetCode.length === 4) {
      publishMessage({
        t: "archer_state",
        active: state.archery.active,
        xNorm: Number(state.archery.myX.toFixed(4)),
        hp: state.archery.myHp
      }, state.targetCode);
    }
  }

  function spawnBloodSpread(x, y, dirVx, dirVy, isKO) {
    const seed = Math.floor(Math.random() * 1e9);
    const radius = isKO ? 32 : 20;
    drawPaintOn(decalCtx, x, y, "#b91c1c", radius, seed);
    if (isKO) {
      drawPaintOn(decalCtx, x + (Math.random() - 0.5) * 18, y + 6, "#7f1d1d", 24, seed + 7);
    }

    // Directional arterial spray along the arrow's impact vector
    const baseAng = Math.atan2(dirVy, dirVx);
    const dropCount = isKO ? 36 : 22;
    for (let i = 0; i < dropCount; i++) {
      const spread = (Math.random() - 0.5) * 1.45;
      const ang = i < dropCount * 0.7 ? baseAng + spread : Math.random() * Math.PI * 2;
      const spd = (isKO ? 4.5 : 3) + Math.random() * (isKO ? 12 : 8.5);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.5,
        size: 1.8 + Math.random() * (isKO ? 5 : 3.8),
        color: Math.random() > 0.35 ? "#dc2626" : "#7f1d1d",
        alpha: 0.96,
        life: 10 + Math.floor(Math.random() * 16),
        kind: "paint"
      });
    }

    // Gravity blood drips running down the screen
    const dripCount = isKO ? 5 : 3;
    for (let d = 0; d < dripCount; d++) {
      state.drips.push({
        x: x + (Math.random() - 0.5) * radius * 1.1,
        y: y + Math.random() * 10,
        color: d % 2 === 0 ? "#b91c1c" : "#991b1b",
        width: 2.5 + Math.random() * 3.5,
        vy: 0.65 + Math.random() * 1.1,
        life: 55 + Math.random() * 95
      });
    }

    if (isKO) {
      document.body.classList.remove("prank-shake");
      void document.body.offsetWidth;
      document.body.classList.add("prank-shake");
      setTimeout(() => document.body.classList.remove("prank-shake"), 280);
    }
  }

  let resultHideTimer = null;
  let resultFadeTimer = null;

  function showResultDOMBanner(kind) {
    if (!resultOverlay || !resultWordEl || !resultSubEl) return;
    clearTimeout(resultHideTimer);
    clearTimeout(resultFadeTimer);

    resultOverlay.classList.remove("is-loser", "is-winner", "show");
    resultOverlay.classList.add(kind === "lose" ? "is-loser" : "is-winner");
    resultWordEl.textContent = kind === "lose" ? "LOSER!!" : "WINNER!!";
    resultSubEl.textContent =
      kind === "lose" ? "You got knocked out! Respawning..." : "Direct KO! Victory!";

    if (bloodDripsEl) {
      bloodDripsEl.innerHTML = "";
      if (kind === "lose") {
        bloodDripsEl.hidden = false;
        const positions = [8, 18, 28, 41, 53, 64, 76, 88];
        positions.forEach((pct, i) => {
          const drip = document.createElement("span");
          drip.className = "prank-blood-drip";
          drip.style.left = pct + "%";
          drip.style.width = (5 + (i % 3) * 2) + "px";
          drip.style.setProperty("--drip-h", (34 + ((i * 23) % 52)) + "px");
          drip.style.animationDelay = ((i % 4) * 0.08) + "s";
          bloodDripsEl.appendChild(drip);
        });
      } else {
        bloodDripsEl.hidden = true;
      }
    }

    resultOverlay.hidden = false;
    void resultOverlay.offsetWidth;
    resultOverlay.classList.add("show");

    resultFadeTimer = setTimeout(() => {
      resultOverlay.classList.remove("show");
    }, 2200);
    resultHideTimer = setTimeout(() => {
      resultOverlay.hidden = true;
    }, 2500);
  }

  function triggerArcheryResult(kind) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const a = state.archery;

    showResultDOMBanner(kind);

    if (kind === "lose") {
      a.banner = { kind: "lose", timer: 150, maxTimer: 150, drips: [] };
      // Extra blood splats around screen on KO
      spawnBloodSpread(w * 0.5, h * 0.44, 0, 1, true);
      spawnBloodSpread(w * 0.24, h * 0.34, -1, 0.5, false);
      spawnBloodSpread(w * 0.76, h * 0.36, 1, 0.5, false);
      playSound("lose");
    } else {
      a.banner = { kind: "win", timer: 150, maxTimer: 150, drips: [] };
      const confettiCols = ["#f59e0b", "#ef4444", "#3b82f6", "#10b981", "#a855f7", "#fde047"];
      for (let i = 0; i < 60; i++) {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.8;
        const spd = 4 + Math.random() * 11;
        state.particles.push({
          x: w * (0.25 + Math.random() * 0.5),
          y: h * 0.48,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2,
          size: 6 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.28,
          color: confettiCols[i % confettiCols.length],
          alpha: 1,
          kind: "confetti"
        });
      }
      playSound("win");
    }
    startAnimLoop();
  }

  function addArcheryPopup(x, y, text, color) {
    state.archery.popups.push({ x, y, text, color, alpha: 1, vy: -1.1 });
  }

  function shootMyArrow() {
    const a = state.archery;
    if (!a.active) a.active = true;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const shoulderX = a.myX * w;
    const shoulderY = h - 50;

    // Speed scales with screen width/height so arrows arc smoothly across screens
    const speedNorm = 0.011 + a.aimPower * 0.015;
    const vxNorm = Math.cos(a.aimAngle) * speedNorm;
    const vyNorm = Math.sin(a.aimAngle) * speedNorm * (w / Math.max(h, 400)) * 0.92;

    a.arrows.push({
      xNorm: (shoulderX + Math.cos(a.aimAngle) * 20) / w,
      yNorm: (shoulderY + Math.sin(a.aimAngle) * 20) / h,
      vxNorm,
      vyNorm,
      owner: "me",
      color: "#2563eb",
      trail: []
    });

    a.recoil = 1;
    playSound("bow");
    syncArcherState();
    startAnimLoop();
  }

  function spawnIncomingArrow(msg) {
    const a = state.archery;
    if (!a.active) {
      a.active = true;
      a.myX = getDefaultArcherX();
    }
    const enterX = msg.side === "right" ? 0.995 : 0.005;
    a.arrows.push({
      xNorm: enterX,
      yNorm: Math.max(0.03, Math.min(0.94, msg.yNorm)),
      vxNorm: msg.vxNorm,
      vyNorm: msg.vyNorm,
      owner: "friend",
      color: "#ef4444",
      trail: []
    });
    const w = window.innerWidth;
    const h = window.innerHeight;
    addArcheryPopup(enterX * w + (enterX < 0.5 ? 58 : -58), Math.max(50, msg.yNorm * h), "Incoming!", "#ef4444");
    playSound("bow");
    startAnimLoop();
  }

  function drawArcherChar(ctx, x, floorY, opts) {
    const {
      dir,
      aimAngle,
      drawPower,
      drawing,
      recoil,
      hitFlash,
      walkPhase,
      moving,
      color,
      label,
      hp
    } = opts;

    ctx.save();
    ctx.translate(x, floorY);

    // Shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // HP bar + label above archer
    const barW = 42;
    const barY = -72;
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 7);
    ctx.fillStyle = hp > 40 ? color : "#ef4444";
    ctx.fillRect(-barW / 2, barY, barW * (Math.max(0, hp) / 100), 5);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-barW / 2 - 1, barY - 1, barW + 2, 7);

    ctx.font = "700 10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#172033";
    ctx.fillText(label, 0, barY - 5);

    const strokeCol = hitFlash > 0.2 ? "#ef4444" : "#172033";
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const bob = moving ? Math.abs(Math.sin(walkPhase)) * 2.5 : Math.sin(performance.now() * 0.004) * 0.8;
    const hipY = -22 - bob;
    const shoulderY = -40 - bob;
    const headY = -49 - bob;

    // Legs
    if (moving) {
      const stride = Math.sin(walkPhase) * 9;
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(stride, 0);
      ctx.moveTo(0, hipY);
      ctx.lineTo(-stride, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(-7, 0);
      ctx.moveTo(0, hipY);
      ctx.lineTo(7, 0);
      ctx.stroke();
    }

    // Quiver on back
    ctx.save();
    ctx.translate(-dir * 4, shoulderY + 6);
    ctx.rotate(-dir * 0.35);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-3, -10, 6, 16);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1, -10);
    ctx.lineTo(-2, -15);
    ctx.moveTo(2, -10);
    ctx.lineTo(3, -15);
    ctx.stroke();
    ctx.restore();

    // Torso
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(0, shoulderY);
    ctx.stroke();

    // Head + Archer Bandana
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, headY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, headY - 3);
    ctx.lineTo(7, headY - 3);
    ctx.stroke();
    // Bandana tail
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-dir * 7, headY - 3);
    ctx.lineTo(-dir * 13, headY);
    ctx.stroke();

    // Eyes
    ctx.fillStyle = "#172033";
    ctx.beginPath();
    ctx.arc(dir * 2.5 - 1.5, headY + 0.5, 1.1, 0, Math.PI * 2);
    ctx.arc(dir * 2.5 + 1.5, headY + 0.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Bow arm & Bow oriented along aimAngle
    ctx.save();
    ctx.translate(0, shoulderY);
    ctx.rotate(aimAngle);

    const pull = drawing ? drawPower * 10 : recoil > 0 ? -recoil * 3 : 2;
    const bowX = 16;

    // Front arm holding bow
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bowX, 0);
    ctx.stroke();

    // Pulling arm
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bowX - 6 - pull, 4);
    ctx.stroke();

    // Curved Bow limbs
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bowX - 4, -15);
    ctx.quadraticCurveTo(bowX + 6, 0, bowX - 4, 15);
    ctx.stroke();

    // Bowstring
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bowX - 4, -15);
    ctx.lineTo(bowX - 4 - pull, 0);
    ctx.lineTo(bowX - 4, 15);
    ctx.stroke();

    // Nocked arrow when aiming
    if (drawing || recoil <= 0.1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bowX - 4 - pull, 0);
      ctx.lineTo(bowX + 13 - pull * 0.4, 0);
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.moveTo(bowX + 16 - pull * 0.4, 0);
      ctx.lineTo(bowX + 11 - pull * 0.4, -3);
      ctx.lineTo(bowX + 11 - pull * 0.4, 3);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawFlyingArrow(ctx, x, y, angle, color, trail, w, h) {
    // Motion trail
    if (trail && trail.length > 1) {
      ctx.save();
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        const alpha = (i / trail.length) * 0.45;
        ctx.strokeStyle = color === "#2563eb"
          ? `rgba(37, 99, 235, ${alpha})`
          : `rgba(239, 68, 68, ${alpha})`;
        ctx.lineWidth = 2 * (i / trail.length);
        ctx.beginPath();
        ctx.moveTo(p0.xNorm * w, p0.yNorm * h);
        ctx.lineTo(p1.xNorm * w, p1.yNorm * h);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Shaft
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    // Fletching feathers
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(-18, -4);
    ctx.moveTo(-13, 0);
    ctx.lineTo(-18, 4);
    ctx.stroke();

    // Sharp metallic arrowhead
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(8, -3.5);
    ctx.lineTo(8, 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function updateArchery(w, h) {
    const a = state.archery;
    if (!a.active && a.arrows.length === 0 && a.stuckArrows.length === 0 && a.popups.length === 0) {
      return;
    }

    const floorY = h - 14;
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;

    // Move my archer
    if (a.moveDir !== 0) {
      a.myX = Math.max(0.06, Math.min(0.94, a.myX + a.moveDir * 0.0055));
      a.walkPhase += 0.3;
      if (Math.random() < 0.15) syncArcherState();
    }
    if (a.recoil > 0) a.recoil = Math.max(0, a.recoil - 0.1);
    if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - 0.08);
    if (a.dummyHitFlash > 0) a.dummyHitFlash = Math.max(0, a.dummyHitFlash - 0.08);

    // Gentle target dummy patrol when solo
    if (a.active && !isPaired) {
      a.dummyX += a.dummyDir * 0.0012;
      if (a.dummyX > 0.88) a.dummyDir = -1;
      if (a.dummyX < 0.65) a.dummyDir = 1;
    }

    // Update flying arrows
    for (let i = a.arrows.length - 1; i >= 0; i--) {
      const arr = a.arrows[i];
      arr.trail.push({ xNorm: arr.xNorm, yNorm: arr.yNorm });
      if (arr.trail.length > 10) arr.trail.shift();

      arr.xNorm += arr.vxNorm;
      arr.yNorm += arr.vyNorm;
      arr.vyNorm += ARCHERY_GRAVITY_NORM;

      const ax = arr.xNorm * w;
      const ay = arr.yNorm * h;
      const ang = Math.atan2(arr.vyNorm * h, arr.vxNorm * w);

      // Cross-screen handoff when my arrow exits left or right edge while paired!
      if (arr.owner === "me" && isPaired && (arr.xNorm >= 1.0 || arr.xNorm <= 0.0)) {
        const enterSide = arr.xNorm >= 1.0 ? "left" : "right";
        publishMessage({
          t: "arrow",
          side: enterSide,
          yNorm: Number(arr.yNorm.toFixed(4)),
          vxNorm: Number(arr.vxNorm.toFixed(5)),
          vyNorm: Number(arr.vyNorm.toFixed(5))
        }, state.targetCode);
        addArcheryPopup(enterSide === "left" ? w - 48 : 48, Math.max(40, Math.min(h - 40, ay)), "→ Sent!", "#2563eb");
        a.arrows.splice(i, 1);
        continue;
      }

      // Remove out-of-bounds arrows when solo
      if (arr.xNorm > 1.08 || arr.xNorm < -0.08) {
        a.arrows.splice(i, 1);
        continue;
      }

      // Hit check: incoming friend arrow hitting MY archer
      if (arr.owner === "friend" && a.myHp > 0) {
        const myAx = a.myX * w;
        if (Math.abs(ax - myAx) < 26 && ay >= floorY - 62 && ay <= floorY + 4) {
          a.myHp = Math.max(0, a.myHp - 25);
          a.hitFlash = 1;
          playSound("arrow_hit");
          spawnBloodSpread(ax, ay, arr.vxNorm * w, arr.vyNorm * h, a.myHp === 0);
          addArcheryPopup(myAx, floorY - 76, a.myHp === 0 ? "💀 KO!" : "-25 HP!", "#ef4444");

          if (isPaired) {
            publishMessage({ t: "archer_hit", hp: a.myHp, ko: a.myHp === 0 }, state.targetCode);
          }

          if (a.myHp === 0) {
            triggerArcheryResult("lose");
            setTimeout(() => {
              a.myHp = 100;
              updateArcheryUI();
              syncArcherState();
            }, 2500);
          }
          updateArcheryUI();
          a.arrows.splice(i, 1);
          continue;
        }
      }

      // Hit check: solo dummy target when unpaired
      if (arr.owner === "me" && !isPaired && a.dummyHp > 0) {
        const dx = a.dummyX * w;
        if (Math.abs(ax - dx) < 26 && ay >= floorY - 62 && ay <= floorY + 4) {
          a.dummyHp = Math.max(0, a.dummyHp - 25);
          a.score += 1;
          a.dummyHitFlash = 1;
          playSound("arrow_hit");
          spawnBloodSpread(ax, ay, arr.vxNorm * w, arr.vyNorm * h, a.dummyHp === 0);
          addArcheryPopup(dx, floorY - 76, a.dummyHp === 0 ? "🎯 KO!" : "🎯 HIT!", "#16a34a");
          if (a.dummyHp === 0) {
            triggerArcheryResult("win");
            setTimeout(() => {
              a.dummyHp = 100;
              updateArcheryUI();
            }, 2000);
          }
          updateArcheryUI();
          a.arrows.splice(i, 1);
          continue;
        }
      }

      // Ground impact -> stick arrow quivering in floor
      if (ay >= floorY) {
        a.stuckArrows.push({
          x: ax,
          y: floorY,
          angle: ang,
          color: arr.color,
          wobble: 1,
          life: 240
        });
        if (a.stuckArrows.length > 18) a.stuckArrows.shift();
        a.arrows.splice(i, 1);
      }
    }

    // Update stuck arrows
    for (let i = a.stuckArrows.length - 1; i >= 0; i--) {
      const sa = a.stuckArrows[i];
      sa.wobble *= 0.92;
      sa.life -= 1;
      if (sa.life <= 0) a.stuckArrows.splice(i, 1);
    }

    // Update popups
    for (let i = a.popups.length - 1; i >= 0; i--) {
      const p = a.popups[i];
      p.y += p.vy;
      p.alpha -= 0.018;
      if (p.alpha <= 0.02) a.popups.splice(i, 1);
    }

    // Update WIN / LOSE banner
    if (a.banner) {
      a.banner.timer -= 1;
      if (a.banner.kind === "lose" && a.banner.drips) {
        a.banner.drips.forEach((d) => {
          if (d.len < d.maxLen) d.len += d.speed;
        });
      }
      if (a.banner.timer <= 0) {
        a.banner = null;
      }
    }
  }

  function renderArchery(ctx, w, h) {
    const a = state.archery;
    const floorY = h - 14;
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;

    // Draw stuck arrows
    a.stuckArrows.forEach((sa) => {
      const alpha = Math.min(1, sa.life / 45);
      ctx.save();
      ctx.globalAlpha = alpha;
      const vib = Math.sin(sa.life * 0.6) * sa.wobble * 0.14;
      drawFlyingArrow(ctx, sa.x, sa.y - 3, sa.angle + vib, sa.color, null, w, h);
      ctx.restore();
    });

    // Draw target dummy when solo & active
    if (a.active && !isPaired) {
      drawArcherChar(ctx, a.dummyX * w, floorY, {
        dir: -1,
        aimAngle: Math.PI - 0.35,
        drawPower: 0.4,
        drawing: false,
        recoil: 0,
        hitFlash: a.dummyHitFlash,
        walkPhase: 0,
        moving: false,
        color: "#ef4444",
        label: "Target",
        hp: a.dummyHp
      });
    }

    // Draw my archer when active
    if (a.active) {
      const myDir = Math.cos(a.aimAngle) >= 0 ? 1 : -1;
      drawArcherChar(ctx, a.myX * w, floorY, {
        dir: myDir,
        aimAngle: a.aimAngle,
        drawPower: a.aimPower,
        drawing: a.drawing,
        recoil: a.recoil,
        hitFlash: a.hitFlash,
        walkPhase: a.walkPhase,
        moving: a.moveDir !== 0,
        color: "#2563eb",
        label: "You",
        hp: a.myHp
      });
    }

    // Draw flying arrows
    a.arrows.forEach((arr) => {
      const ang = Math.atan2(arr.vyNorm * h, arr.vxNorm * w);
      drawFlyingArrow(ctx, arr.xNorm * w, arr.yNorm * h, ang, arr.color, arr.trail, w, h);
    });

    // Draw floating hit/sent popups
    a.popups.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.font = "800 13px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });
  }

  function drawArcheryPadPreview() {
    if (!padCtx || !padCanvas || state.tool !== "archery") return;
    resizePad();
    const rect = padCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const w = rect.width;
    const h = rect.height;
    const a = state.archery;

    padCtx.clearRect(0, 0, w, h);

    // Subtle divider indicating screen boundary -> friend's screen (anchored by archer's side)
    const isRightSide = a.myX <= 0.5;
    const splitX = isRightSide ? w * 0.52 : w * 0.48;
    padCtx.save();
    padCtx.strokeStyle = "rgba(100, 116, 139, 0.25)";
    padCtx.setLineDash([4, 4]);
    padCtx.beginPath();
    padCtx.moveTo(splitX, 6);
    padCtx.lineTo(splitX, h - 6);
    padCtx.stroke();
    padCtx.setLineDash([]);

    padCtx.font = "700 9px Inter, sans-serif";
    padCtx.fillStyle = "#64748b";
    padCtx.textAlign = "center";
    padCtx.fillText(isRightSide ? "Your Screen" : "Friend Screen", splitX * 0.5, 13);
    padCtx.fillText(isRightSide ? "Friend Screen →" : "← Your Screen", splitX + (w - splitX) * 0.5, 13);

    // Archer marker on your half of the pad
    const floorY = h - 14;
    const archerPadX = isRightSide ? a.myX * splitX : splitX + a.myX * (w - splitX);
    const archerPadY = floorY - 12;

    // Rival marker on friend's half of the pad
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
    const enemyXNorm = isPaired ? a.friendX : a.dummyX;
    const enemyPadX = isRightSide ? splitX + enemyXNorm * (w - splitX) : enemyXNorm * splitX;
    padCtx.fillStyle = "#ef4444";
    padCtx.beginPath();
    padCtx.arc(enemyPadX, floorY - 8, 4.5, 0, Math.PI * 2);
    padCtx.fill();

    // Your archer dot
    padCtx.fillStyle = "#2563eb";
    padCtx.beginPath();
    padCtx.arc(archerPadX, archerPadY, 5, 0, Math.PI * 2);
    padCtx.fill();

    // Dotted trajectory preview extending from your screen across the boundary into friend's screen!
    const speedNorm = 0.011 + a.aimPower * 0.015;
    let px = a.myX;
    let py = (window.innerHeight - 50) / Math.max(1, window.innerHeight);
    let vx = Math.cos(a.aimAngle) * speedNorm;
    let vy = Math.sin(a.aimAngle) * speedNorm * (window.innerWidth / Math.max(window.innerHeight, 400)) * 0.92;

    padCtx.fillStyle = "rgba(37, 99, 235, 0.72)";
    let crossed = false;
    for (let step = 0; step < 95; step++) {
      px += vx;
      py += vy;
      vy += ARCHERY_GRAVITY_NORM;
      if (py > 0.98) break;

      let screenHalf = 0;
      let localX = px;
      if (isRightSide && px >= 1.0) {
        crossed = true;
        screenHalf = 1;
        localX = px - 1.0;
      } else if (!isRightSide && px <= 0.0) {
        crossed = true;
        screenHalf = -1;
        localX = 1.0 + px;
      }

      if (step % 3 === 0) {
        let drawX;
        if (isRightSide) {
          drawX = screenHalf === 1 ? splitX + localX * (w - splitX) : localX * splitX;
        } else {
          drawX = screenHalf === -1 ? localX * splitX : splitX + localX * (w - splitX);
        }
        if (drawX >= 4 && drawX <= w - 4) {
          const drawY = Math.max(16, Math.min(floorY, py * h));
          padCtx.fillStyle = crossed ? "rgba(239, 68, 68, 0.78)" : "rgba(37, 99, 235, 0.72)";
          padCtx.beginPath();
          padCtx.arc(drawX, drawY, crossed ? 2.1 : 1.8, 0, Math.PI * 2);
          padCtx.fill();
        }
      }
      if (localX > 1.05 || localX < -0.05) {
        if (crossed) break;
      }
    }

    // Power pill
    padCtx.fillStyle = "rgba(23, 32, 51, 0.82)";
    padCtx.font = "700 10px ui-monospace, monospace";
    padCtx.textAlign = "right";
    padCtx.fillText(`${Math.round(a.aimPower * 100)}%`, w - 8, 13);

    padCtx.restore();
  }

  // =========================================================

  // CROSS-SCREEN BALL CATCHER MINI-GAME
  // =========================================================
  const CATCHER_GRAVITY = 0.00052;
  const CATCHER_COLORS = ["#f97316", "#3b82f6", "#10b981", "#ec4899", "#8b5cf6"];

  function updateCatcherUI() {
    const c = state.catcher;
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
    const isCatcherOnly = isPaired && c.role === "catcher";
    if (catchCountBadge) catchCountBadge.textContent = isCatcherOnly ? `Catch ${c.catches}` : `Throws ${c.rally}`;
    if (catchStreakBadge) catchStreakBadge.textContent = `Rally ${c.rally}`;
    if (catchDropBadge) catchDropBadge.textContent = `Miss ${c.misses}`;
    if (newBallBtn) {
      newBallBtn.hidden = isCatcherOnly;
    }
    if (padHint && state.tool === "catcher") {
      padHint.textContent = isCatcherOnly
        ? "Catcher screen: move your red net on screen to catch!"
        : "Creator: drag & fling ball toward edge for friend to catch!";
    }
  }

  function spawnReadyBall(xNorm, yNorm, color) {
    const c = state.catcher;
    c.active = true;
    c.held = false;
    c.ball = {
      xNorm: xNorm !== undefined ? xNorm : 0.25,
      yNorm: yNorm !== undefined ? yNorm : 0.55,
      vxNorm: 0,
      vyNorm: -0.006,
      rot: 0,
      vrot: 0.05,
      squashX: 1,
      squashY: 1,
      color: color || CATCHER_COLORS[Math.floor(Math.random() * CATCHER_COLORS.length)],
      owner: "me",
      bounces: 0,
      resting: true,
      trail: []
    };
    startAnimLoop();
    if (state.tool === "catcher") drawCatcherPadPreview();
  }

  function spawnIncomingBall(msg) {
    const c = state.catcher;
    c.active = true;
    c.role = "catcher";
    c.held = false;
    const enterX = msg.side === "right" ? 0.99 : 0.01;
    c.ball = {
      xNorm: enterX,
      yNorm: Math.max(0.05, Math.min(0.92, msg.yNorm)),
      vxNorm: msg.vxNorm,
      vyNorm: msg.vyNorm,
      rot: 0,
      vrot: msg.vrot || (msg.vxNorm * 14),
      squashX: 1,
      squashY: 1,
      color: msg.color || "#f97316",
      owner: "friend",
      bounces: 0,
      resting: false,
      trail: []
    };
    c.rally = msg.rally || c.rally;
    updateCatcherUI();
    addArcheryPopup(
      enterX * window.innerWidth + (enterX < 0.5 ? 74 : -74),
      Math.max(55, msg.yNorm * window.innerHeight),
      "⚾ Catch it!",
      c.ball.color
    );
    playSound("throw");
    startAnimLoop();
    if (state.tool === "catcher") drawCatcherPadPreview();
  }

  function releaseBallThrow(samples) {
    const c = state.catcher;
    const b = c.ball;
    if (!b) return;
    c.held = false;
    c.dragSource = null;
    b.resting = false;
    b.owner = "me";
    b.bounces = 0;

    let vxNorm = 0.015;
    let vyNorm = -0.012;
    if (samples && samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = Math.max(12, last.t - first.t);
      const scale = 16 / dt; // normalize to ~60fps frame step
      vxNorm = (last.xNorm - first.xNorm) * scale;
      vyNorm = (last.yNorm - first.yNorm) * scale;
      // Clamp comfortable throw speeds
      const spd = Math.hypot(vxNorm, vyNorm);
      if (spd < 0.004) {
        vxNorm = 0.014;
        vyNorm = -0.012;
      } else if (spd > 0.045) {
        const k = 0.045 / spd;
        vxNorm *= k;
        vyNorm *= k;
      }
    }

    b.vxNorm = vxNorm;
    b.vyNorm = vyNorm;
    b.vrot = vxNorm * 16;
    playSound("throw");
    startAnimLoop();
  }

  // =========================================================
  // PHYSICS CATCHING NET (matches red-rimmed mesh net)
  // =========================================================
  const NET_ROWS = 7;
  const NET_COLS = 4;
  const NET_RX = 23;
  const NET_RY = 33;

  function getNetRimPoint(cx, cy, tilt, rowIdx) {
    const t = -Math.PI * 0.48 + (rowIdx / (NET_ROWS - 1)) * (Math.PI * 0.96);
    const lx = Math.cos(t) * NET_RX;
    const ly = Math.sin(t) * NET_RY;
    const cosA = Math.cos(tilt);
    const sinA = Math.sin(tilt);
    return {
      x: cx + lx * cosA - ly * sinA,
      y: cy + lx * sinA + ly * cosA
    };
  }

  function initCatcherNet(cx, cy) {
    const c = state.catcher;
    const tilt = -0.35;
    const nodes = [];
    for (let col = 0; col < NET_COLS; col++) {
      const rowArr = [];
      for (let row = 0; row < NET_ROWS; row++) {
        const rim = getNetRimPoint(cx, cy, tilt, row);
        const depth = col * 14;
        const taper = 1 - col * 0.19;
        rowArr.push({
          x: cx + (rim.x - cx) * taper + depth * 0.85,
          y: cy + (rim.y - cy) * taper + depth * 0.45,
          vx: 0,
          vy: 0
        });
      }
      nodes.push(rowArr);
    }
    c.net.nodes = nodes;
    c.net.prevX = cx;
    c.net.prevY = cy;
  }

  function impulseCatcherNet(vxPx, vyPx) {
    const net = state.catcher.net;
    if (!net.nodes) return;
    net.catchImpulse = 1;
    for (let col = 1; col < NET_COLS; col++) {
      const factor = col / (NET_COLS - 1);
      for (let row = 0; row < NET_ROWS; row++) {
        const n = net.nodes[col][row];
        n.vx += vxPx * factor * 0.85;
        n.vy += vyPx * factor * 0.85;
      }
    }
  }

  function shouldShowCatcherNet() {
    const c = state.catcher;
    if (!c.active || !c.cursorActive) return false;
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
    return !isPaired || c.role === "catcher";
  }

  function updateCatcherNet() {
    if (!shouldShowCatcherNet()) return;
    const c = state.catcher;

    const cx = c.cursorX;
    const cy = c.cursorY;
    const net = c.net;

    if (!net.nodes) {
      initCatcherNet(cx, cy);
      return;
    }

    const moveVx = cx - net.prevX;
    const moveVy = cy - net.prevY;
    net.prevX = cx;
    net.prevY = cy;

    // Swing tilt driven by pointer horizontal speed
    const targetAngle = Math.max(-0.42, Math.min(0.42, moveVx * 0.014));
    net.angle += (targetAngle - net.angle) * 0.22;
    if (net.catchImpulse > 0) net.catchImpulse = Math.max(0, net.catchImpulse - 0.06);

    const tilt = -0.35 + net.angle;
    const nodes = net.nodes;

    // Pin col 0 onto the red hoop rim
    for (let row = 0; row < NET_ROWS; row++) {
      const rim = getNetRimPoint(cx, cy, tilt, row);
      nodes[0][row].x = rim.x;
      nodes[0][row].y = rim.y;
      nodes[0][row].vx = moveVx;
      nodes[0][row].vy = moveVy;
    }

    // Integrate free mesh cloth nodes (gravity + air drag + trailing inertia)
    for (let col = 1; col < NET_COLS; col++) {
      for (let row = 0; row < NET_ROWS; row++) {
        const n = nodes[col][row];
        n.vy += 0.44;
        n.vx = (n.vx - moveVx * 0.06) * 0.84;
        n.vy = (n.vy - moveVy * 0.06) * 0.84;
        n.x += n.vx;
        n.y += n.vy;

        // Gentle back-pull so the net keeps its bag silhouette even when resting
        const rim = nodes[0][row];
        const restTaper = 1 - col * 0.18;
        const restX = cx + (rim.x - cx) * restTaper + col * 13 * Math.cos(tilt + 0.15);
        const restY = cy + (rim.y - cy) * restTaper + col * 11;
        n.x += (restX - n.x) * 0.09;
        n.y += (restY - n.y) * 0.09;
      }
    }

    // Spring distance constraints (3 iterations for crisp non-stretchy mesh)
    for (let iter = 0; iter < 3; iter++) {
      for (let col = 0; col < NET_COLS; col++) {
        for (let row = 0; row < NET_ROWS; row++) {
          const a = nodes[col][row];
          // Rib link (col -> col+1)
          if (col < NET_COLS - 1) {
            const b = nodes[col + 1][row];
            const restLen = 14;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.001;
            const diff = (d - restLen) / d;
            if (col === 0) {
              b.x -= dx * diff * 0.85;
              b.y -= dy * diff * 0.85;
            } else {
              a.x += dx * diff * 0.42;
              a.y += dy * diff * 0.42;
              b.x -= dx * diff * 0.42;
              b.y -= dy * diff * 0.42;
            }
          }
          // Cross-ring link (row -> row+1)
          if (col > 0 && row < NET_ROWS - 1) {
            const b = nodes[col][row + 1];
            const restRing = (NET_RY * 2 / (NET_ROWS - 1)) * (1 - col * 0.22);
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.001;
            const diff = (d - restRing) / d;
            a.x += dx * diff * 0.35;
            a.y += dy * diff * 0.35;
            b.x -= dx * diff * 0.35;
            b.y -= dy * diff * 0.35;
          }
        }
      }
    }
  }

  function drawCatcherNetBack(ctx) {
    if (!shouldShowCatcherNet() || !state.catcher.net.nodes) return;
    const c = state.catcher;

    const cx = c.cursorX;
    const cy = c.cursorY;
    const tilt = -0.35 + c.net.angle;
    const nodes = c.net.nodes;

    ctx.save();

    // 1) Handle (metallic shaft + red grip extending down-left like reference image)
    const handleAng = tilt + 2.28; // down-left angle
    const attachX = cx + Math.cos(tilt + 2.25) * NET_RX * 0.9;
    const attachY = cy + Math.sin(tilt + 2.25) * NET_RY * 0.85;
    const shaftEndX = attachX + Math.cos(handleAng) * 30;
    const shaftEndY = attachY + Math.sin(handleAng) * 30;
    const gripEndX = shaftEndX + Math.cos(handleAng) * 34;
    const gripEndY = shaftEndY + Math.sin(handleAng) * 34;

    // Metal shaft
    ctx.lineCap = "round";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(attachX, attachY);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(attachX, attachY);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(attachX - 1, attachY - 1);
    ctx.lineTo(shaftEndX - 1, shaftEndY - 1);
    ctx.stroke();

    // Red handle grip
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = 11.5;
    ctx.beginPath();
    ctx.moveTo(shaftEndX, shaftEndY);
    ctx.lineTo(gripEndX, gripEndY);
    ctx.stroke();
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 8.2;
    ctx.beginPath();
    ctx.moveTo(shaftEndX, shaftEndY);
    ctx.lineTo(gripEndX, gripEndY);
    ctx.stroke();
    ctx.strokeStyle = "#fca5a5";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(shaftEndX - 1.5, shaftEndY - 1.5);
    ctx.lineTo(gripEndX - 1.5, gripEndY - 1.5);
    ctx.stroke();

    // 2) Mesh bag translucent fill
    ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
    ctx.beginPath();
    ctx.moveTo(nodes[0][0].x, nodes[0][0].y);
    for (let col = 1; col < NET_COLS; col++) {
      ctx.lineTo(nodes[col][0].x, nodes[col][0].y);
    }
    for (let row = 1; row < NET_ROWS; row++) {
      ctx.lineTo(nodes[NET_COLS - 1][row].x, nodes[NET_COLS - 1][row].y);
    }
    for (let col = NET_COLS - 2; col >= 0; col--) {
      ctx.lineTo(nodes[col][NET_ROWS - 1].x, nodes[col][NET_ROWS - 1].y);
    }
    ctx.closePath();
    ctx.fill();

    // 3) Criss-cross mesh strings (ribs + rings + diagonal weave)
    ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let row = 0; row < NET_ROWS; row++) {
      ctx.moveTo(nodes[0][row].x, nodes[0][row].y);
      for (let col = 1; col < NET_COLS; col++) {
        ctx.lineTo(nodes[col][row].x, nodes[col][row].y);
      }
    }
    for (let col = 1; col < NET_COLS; col++) {
      ctx.moveTo(nodes[col][0].x, nodes[col][0].y);
      for (let row = 1; row < NET_ROWS; row++) {
        ctx.lineTo(nodes[col][row].x, nodes[col][row].y);
      }
    }
    // Diagonal weave lines for authentic net diamond pattern
    for (let col = 0; col < NET_COLS - 1; col++) {
      for (let row = 0; row < NET_ROWS - 1; row++) {
        ctx.moveTo(nodes[col][row].x, nodes[col][row].y);
        ctx.lineTo(nodes[col + 1][row + 1].x, nodes[col + 1][row + 1].y);
        ctx.moveTo(nodes[col + 1][row].x, nodes[col + 1][row].y);
        ctx.lineTo(nodes[col][row + 1].x, nodes[col][row + 1].y);
      }
    }
    ctx.stroke();

    // 4) Back half of the red hoop rim
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, NET_RX, NET_RY, 0, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.strokeStyle = "#b91c1c";
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, NET_RX, NET_RY, 0, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    ctx.restore();
  }

  function drawCatcherNetFront(ctx) {
    if (!shouldShowCatcherNet() || !state.catcher.net.nodes) return;
    const c = state.catcher;

    const cx = c.cursorX;
    const cy = c.cursorY;
    const tilt = -0.35 + c.net.angle;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    // Front half of red hoop rim (sits in front of caught ball!)
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, 0, NET_RX, NET_RY, 0, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, NET_RX, NET_RY, 0, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    // Specular highlight along outer front rim
    ctx.strokeStyle = "rgba(254, 202, 202, 0.85)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-1, -1, NET_RX - 1, NET_RY - 1, 0, Math.PI * 0.68, Math.PI * 1.32);
    ctx.stroke();

    ctx.restore();
  }

  function updateCatcher(w, h) {
    const c = state.catcher;
    updateCatcherNet();
    const b = c.ball;
    if (!b) return;

    b.squashX += (1 - b.squashX) * 0.22;
    b.squashY += (1 - b.squashY) * 0.22;

    if (c.held) return;

    if (b.resting) {
      b.rot += 0.025;
      return;
    }

    const r = 20;
    const minY = (r + 4) / h;
    const maxY = (h - r - 6) / h;
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;

    b.trail.push({ xNorm: b.xNorm, yNorm: b.yNorm });
    if (b.trail.length > 10) b.trail.shift();

    b.xNorm += b.vxNorm;
    b.yNorm += b.vyNorm;
    b.vyNorm += CATCHER_GRAVITY;
    b.vxNorm *= 0.996;
    b.rot += b.vrot;

    // Floor & ceiling physics bounce
    if (b.yNorm >= maxY) {
      b.yNorm = maxY;
      b.vyNorm = -Math.abs(b.vyNorm) * 0.78;
      b.vxNorm *= 0.94;
      b.vrot = b.vxNorm * 14;
      b.squashX = 1.24;
      b.squashY = 0.76;
      b.bounces += 1;
      if (Math.abs(b.vyNorm) > 0.0025) playSound("bounce");
    } else if (b.yNorm <= minY) {
      b.yNorm = minY;
      b.vyNorm = Math.abs(b.vyNorm) * 0.78;
      b.squashX = 1.2;
      b.squashY = 0.8;
      playSound("bounce");
    }

    const bx = b.xNorm * w;
    const by = b.yNorm * h;

    // Catch check: if incoming friend ball touches your Catching Net!
    if (b.owner === "friend" && c.cursorActive) {
      const dist = Math.hypot(bx - c.cursorX, by - c.cursorY);
      if (dist <= 54) {
        c.catches += 1;
        c.rally += 1;
        impulseCatcherNet(b.vxNorm * w, b.vyNorm * h);
        playSound("catch");
        addArcheryPopup(bx, Math.max(40, by - 42), `🥅 Caught! Rally x${c.rally}`, "#16a34a");
        if (isPaired) {
          c.ball = null;
          publishMessage({ t: "catcher_caught", rally: c.rally }, state.targetCode);
        } else {
          b.owner = "me";
          b.resting = true;
          b.vxNorm = 0;
          b.vyNorm = 0;
          b.trail = [];
          b.squashX = 1.28;
          b.squashY = 0.74;
        }
        updateCatcherUI();
        if (state.tool === "catcher") drawCatcherPadPreview();
        return;
      }
    }

    // Cross-screen handoff when MY thrown ball exits left or right edge
    if (b.owner === "me" && (b.xNorm >= 1.0 || b.xNorm <= 0.0)) {
      if (isPaired) {
        const enterSide = b.xNorm >= 1.0 ? "left" : "right";
        publishMessage({
          t: "catcher_ball",
          side: enterSide,
          yNorm: Number(b.yNorm.toFixed(4)),
          vxNorm: Number(b.vxNorm.toFixed(5)),
          vyNorm: Number(b.vyNorm.toFixed(5)),
          vrot: Number(b.vrot.toFixed(4)),
          color: b.color,
          rally: c.rally
        }, state.targetCode);
        addArcheryPopup(enterSide === "left" ? w - 62 : 62, Math.max(45, by), "→ Thrown!", b.color);
        c.ball = null;
        if (state.tool === "catcher") drawCatcherPadPreview();
        return;
      } else {
        // Solo mode: bounce back off the far wall as an incoming catchable ball!
        b.xNorm = b.xNorm >= 1.0 ? 0.985 : 0.015;
        b.vxNorm = -b.vxNorm * 0.9;
        b.vrot = b.vxNorm * 14;
        b.owner = "friend";
        b.squashX = 0.76;
        b.squashY = 1.24;
        playSound("bounce");
      }
    }

    // Miss check for incoming friend ball (escaped off opposite edge or settled dead)
    if (b.owner === "friend" && (b.xNorm > 1.04 || b.xNorm < -0.04 || (b.bounces >= 5 && Math.abs(b.vyNorm) < 0.0022))) {
      c.misses += 1;
      c.rally = 0;
      playSound("miss");
      addArcheryPopup(Math.max(70, Math.min(w - 70, bx)), Math.min(h - 60, by), "💨 Missed!", "#ef4444");
      updateCatcherUI();
      if (isPaired) {
        c.ball = null;
        publishMessage({ t: "catcher_miss" }, state.targetCode);
      } else {
        spawnReadyBall(0.25, 0.55, b.color);
      }
      return;
    }

    // Settle my own gentle toss if it didn't leave the screen
    if (b.owner === "me" && b.bounces >= 5 && Math.abs(b.vyNorm) < 0.0022 && Math.abs(b.vxNorm) < 0.002) {
      b.resting = true;
      b.vxNorm = 0;
      b.vyNorm = 0;
    }
  }

  function drawCatcher(ctx, w, h) {
    const c = state.catcher;
    const b = c.ball;

    // Draw back of physics net (handle + mesh pouch + back rim)
    drawCatcherNetBack(ctx);

    if (!b) {
      drawCatcherNetFront(ctx);
      return;
    }

    const bx = b.xNorm * w;
    const by = b.yNorm * h;
    const r = 20;

    // Trail
    if (b.trail && b.trail.length > 1) {
      ctx.save();
      for (let i = 1; i < b.trail.length; i++) {
        const p0 = b.trail[i - 1];
        const p1 = b.trail[i];
        ctx.globalAlpha = (i / b.trail.length) * (c.rally >= 3 ? 0.55 : 0.3);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = r * 1.1 * (i / b.trail.length);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p0.xNorm * w, p0.yNorm * h);
        ctx.lineTo(p1.xNorm * w, p1.yNorm * h);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Floor shadow
    const hDiff = Math.max(0, h - 18 - by);
    ctx.save();
    ctx.fillStyle = `rgba(15, 23, 42, ${Math.max(0.05, 0.22 - hDiff * 0.0005)})`;
    ctx.beginPath();
    ctx.ellipse(bx, h - 8, Math.max(7, r * 1.05 - hDiff * 0.025), 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3D Glossy Spinning Ball
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(b.squashX, b.squashY);

    ctx.shadowColor = "rgba(15, 23, 42, 0.22)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Rotating seam bands
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(b.rot);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-r * 0.55, 0, r * 0.85, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.55, 0, r * 0.85, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
    ctx.restore();

    // Depth shading + specular gloss
    const shade = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    shade.addColorStop(0, "rgba(255, 255, 255, 0.5)");
    shade.addColorStop(0.55, "rgba(255, 255, 255, 0)");
    shade.addColorStop(1, "rgba(15, 23, 42, 0.28)");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.75, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();

    // Draw front red rim over the ball so ball sits inside the hoop
    drawCatcherNetFront(ctx);
  }

  function drawCatcherPadPreview() {
    if (!padCtx || !padCanvas || state.tool !== "catcher") return;
    resizePad();
    const rect = padCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const w = rect.width;
    const h = rect.height;
    const c = state.catcher;

    padCtx.clearRect(0, 0, w, h);

    // Subtle edge indicator showing throw zone -> friend screen
    padCtx.save();
    padCtx.strokeStyle = "rgba(100, 116, 139, 0.25)";
    padCtx.setLineDash([4, 4]);
    padCtx.beginPath();
    padCtx.moveTo(w - 14, 6);
    padCtx.lineTo(w - 14, h - 6);
    padCtx.stroke();
    padCtx.setLineDash([]);

    padCtx.font = "700 9px Inter, sans-serif";
    padCtx.fillStyle = "#64748b";
    padCtx.textAlign = "right";
    padCtx.fillText("Friend Screen →", w - 18, 13);

    if (c.ball) {
      const bx = Math.max(10, Math.min(w - 10, c.ball.xNorm * w));
      const by = Math.max(10, Math.min(h - 10, c.ball.yNorm * h));
      padCtx.fillStyle = c.ball.color;
      padCtx.beginPath();
      padCtx.arc(bx, by, 9, 0, Math.PI * 2);
      padCtx.fill();
      padCtx.fillStyle = "rgba(255, 255, 255, 0.5)";
      padCtx.beginPath();
      padCtx.arc(bx - 3, by - 3, 2.8, 0, Math.PI * 2);
      padCtx.fill();
    } else {
      const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
      padCtx.textAlign = "center";
      padCtx.fillStyle = "#64748b";
      padCtx.font = "700 11px Inter, sans-serif";
      padCtx.fillText(
        isPaired && c.role === "catcher"
          ? "🥅 Catcher Mode: Move your net on screen to catch!"
          : "Ball flying to Friend! Waiting for catch or click ⚾ New",
        w * 0.5,
        h * 0.5
      );
    }
    padCtx.restore();
  }

  // =========================================================
  // CHAOTIC KITCHEN MINI-GAME (3D Models, Knife Physics, Cut Pieces & Toss Across Screens)
  // =========================================================
  const THREE_CDN_URL = "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js";
  const KITCHEN_3D_URL = "./kitchen-3d.js?v=20261229a";
  const MQTT_CDN_URL = "https://cdn.jsdelivr.net/npm/mqtt@5/dist/mqtt.min.js";

  function loadExtScript(src) {
    if (typeof window.loadScriptOnce === "function") return window.loadScriptOnce(src);
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Failed to load " + src));
      document.head.appendChild(s);
    });
  }

  let kitchen3D = null;
  let kitchen3DLoading = null;
  function ensureKitchen3D() {
    if (kitchen3D && kitchen3D.initialized) return kitchen3D;
    if (kitchen3dCanvas && typeof window.QVFKitchen3D === "function" && typeof THREE !== "undefined") {
      kitchen3D = new window.QVFKitchen3D(kitchen3dCanvas);
      if (!kitchen3D.init()) {
        kitchen3D = null;
      }
    }
    return kitchen3D;
  }

  function ensureKitchen3DAsync() {
    const existing = ensureKitchen3D();
    if (existing) return Promise.resolve(existing);
    if (kitchen3DLoading) return kitchen3DLoading;
    kitchen3DLoading = (typeof THREE !== "undefined" ? Promise.resolve() : loadExtScript(THREE_CDN_URL))
      .then(() => (typeof window.QVFKitchen3D === "function" ? Promise.resolve() : loadExtScript(KITCHEN_3D_URL)))
      .then(() => {
        const eng = ensureKitchen3D();
        if (eng && state.kitchen.active) {
          eng.setActive(true);
          if (typeof window.setFluidPausedForGame === "function") window.setFluidPausedForGame(true);
          startAnimLoop();
        }
        return eng;
      })
      .catch(() => null)
      .finally(() => {
        kitchen3DLoading = null;
      });
    return kitchen3DLoading;
  }

  function setKitchen3DActive(flag) {
    document.body.classList.toggle("prank-kitchen-active", !!flag);
    if (typeof window.setFluidPausedForGame === "function") {
      window.setFluidPausedForGame(!!(flag && kitchen3D && kitchen3D.initialized));
    }
    if (flag) {
      const engine = ensureKitchen3D();
      if (engine) {
        engine.setActive(true);
        if (typeof window.setFluidPausedForGame === "function") window.setFluidPausedForGame(true);
      } else {
        ensureKitchen3DAsync();
      }
    } else if (kitchen3D) {
      kitchen3D.setActive(false);
    }
  }

  window.addEventListener("resize", () => {
    if (kitchen3D && kitchen3D.active) kitchen3D.resize();
  });

  const KITCHEN_GRAVITY = 0.00018;
  const KITCHEN_ING_INFO = {
    cucumber: { name: "Cucumber", emoji: "🥒", color: "#16a34a", accent: "#bbf7d0" },
    tomato: { name: "Tomato", emoji: "🍅", color: "#ef4444", accent: "#fca5a5" },
    carrot: { name: "Carrot", emoji: "🥕", color: "#f97316", accent: "#fed7aa" },
    lettuce: { name: "Lettuce", emoji: "🥬", color: "#22c55e", accent: "#bbf7d0" },
    onion: { name: "Onion", emoji: "🧅", color: "#a855f7", accent: "#e9d5ff" },
    cheese: { name: "Cheese", emoji: "🧀", color: "#facc15", accent: "#fef08a" },
    mushroom: { name: "Mushroom", emoji: "🍄", color: "#b45309", accent: "#fde68a" },
    pepper: { name: "Pepper", emoji: "🫑", color: "#10b981", accent: "#a7f3d0" },
    broccoli: { name: "Broccoli", emoji: "🥦", color: "#15803d", accent: "#bbf7d0" },
    corn: { name: "Corn", emoji: "🌽", color: "#eab308", accent: "#fef08a" },
    eggplant: { name: "Eggplant", emoji: "🍆", color: "#7e22ce", accent: "#e9d5ff" },
    avocado: { name: "Avocado", emoji: "🥑", color: "#65a30d", accent: "#ecfccb" },
    potato: { name: "Potato", emoji: "🥔", color: "#a16207", accent: "#fef3c7" },
    meat: { name: "Meat", emoji: "🥩", color: "#dc2626", accent: "#fecaca" },
    chicken: { name: "Chicken", emoji: "🍗", color: "#d97706", accent: "#fde68a" }
  };
  const KITCHEN_ING_KEYS = Object.keys(KITCHEN_ING_INFO);
  const KITCHEN_RECIPES = [
    { name: "Garden Salad", icon: "🥗", reqs: ["cucumber", "tomato", "lettuce"] },
    { name: "Crunchy Roll", icon: "🥙", reqs: ["cucumber", "carrot", "cheese"] },
    { name: "Classic Burger", icon: "🍔", reqs: ["meat", "tomato", "cheese"] },
    { name: "Veggie Pizza", icon: "🍕", reqs: ["tomato", "mushroom", "pepper"] },
    { name: "Hot Soup", icon: "🍲", reqs: ["carrot", "onion", "mushroom"] },
    { name: "Cheese Melt", icon: "🥪", reqs: ["cheese", "tomato"] },
    { name: "Cucumber Salad", icon: "🥒", reqs: ["cucumber", "onion"] },
    { name: "Avocado Toast", icon: "🥑", reqs: ["avocado", "tomato", "cheese"] },
    { name: "Loaded Potato", icon: "🥔", reqs: ["potato", "cheese", "broccoli"] },
    { name: "Corn & Broccoli", icon: "🥦", reqs: ["corn", "broccoli", "carrot"] },
    { name: "Eggplant Roast", icon: "🍆", reqs: ["eggplant", "tomato", "onion"] },
    { name: "Harvest Bowl", icon: "🥘", reqs: ["potato", "avocado", "corn"] },
    { name: "Steak & Potatoes", icon: "🥩", reqs: ["meat", "potato", "broccoli"] },
    { name: "Roast Chicken", icon: "🍗", reqs: ["chicken", "carrot", "corn"] },
    { name: "Chicken Salad", icon: "🥗", reqs: ["chicken", "lettuce", "avocado"] },
    { name: "Meat Pizza", icon: "🍕", reqs: ["meat", "cheese", "mushroom"] }
  ];

  function updateKitchenUI() {
    const k = state.kitchen;
    if (kitchenOrderBadge) {
      if (k.order) {
        const doneCount = k.order.done.filter(Boolean).length;
        kitchenOrderBadge.textContent = `${k.order.icon} ${doneCount}/${k.order.reqs.length}`;
      } else {
        kitchenOrderBadge.textContent = "🍳 0/3";
      }
    }
    if (kitchenServedBadge) {
      kitchenServedBadge.textContent = `Served ${k.served}`;
    }
    if (kitchenCutBtn) {
      const cutActive = k.mode === "cut";
      kitchenCutBtn.style.background = cutActive ? "#172033" : "#ffffff";
      kitchenCutBtn.style.color = cutActive ? "#ffffff" : "#334155";
      kitchenCutBtn.style.borderColor = cutActive ? "#172033" : "#e2e8f0";
    }
    if (kitchenTossBtn) {
      const tossActive = k.mode === "toss";
      kitchenTossBtn.style.background = tossActive ? "#ea580c" : "#ffffff";
      kitchenTossBtn.style.color = tossActive ? "#ffffff" : "#334155";
      kitchenTossBtn.style.borderColor = tossActive ? "#ea580c" : "#e2e8f0";
    }
  }

  function syncKitchenOrder() {
    const k = state.kitchen;
    if (!k.order || !state.connected || state.targetCode.length !== 4) return;
    const needed = k.order.reqs.filter((req, i) => !k.order.done[i]);
    const onMyScreen = k.items.filter((it) => !it.plating).map((it) => it.kind);
    const missingFromFriend = needed.filter((req) => {
      const idx = onMyScreen.indexOf(req);
      if (idx !== -1) {
        onMyScreen.splice(idx, 1);
        return false;
      }
      return true;
    });
    publishMessage({
      t: "kitchen_order",
      name: k.order.name,
      icon: k.order.icon,
      needed,
      missingFromFriend,
      total: k.order.reqs.length,
      doneCount: k.order.done.filter(Boolean).length,
      served: k.served
    }, state.targetCode);
  }

  function pickNextKitchenOrder() {
    const k = state.kitchen;
    const isFirstOrder = !k.order;
    const prevName = k.order ? k.order.name : "";
    let choices = KITCHEN_RECIPES.filter((r) => r.name !== prevName);
    if (isFirstOrder) {
      const proteinDishes = choices.filter((r) => r.reqs.indexOf("meat") !== -1 || r.reqs.indexOf("chicken") !== -1);
      if (proteinDishes.length) choices = proteinDishes;
    }
    const chosen = choices[Math.floor(Math.random() * choices.length)] || KITCHEN_RECIPES[0];
    k.order = {
      name: chosen.name,
      icon: chosen.icon,
      reqs: chosen.reqs.slice(),
      done: chosen.reqs.map(() => false)
    };
    spawnKitchenBatchForOrder(true, isFirstOrder);
    updateKitchenUI();
    syncKitchenOrder();
  }

  function getMissingKitchenReqs(orderObj) {
    if (!orderObj) return [];
    const list = [];
    for (let i = 0; i < orderObj.reqs.length; i++) {
      if (!orderObj.done[i]) list.push(orderObj.reqs[i]);
    }
    return list;
  }

  function isIngredientNeededForMe(kind) {
    const ord = state.kitchen.order;
    if (!ord) return false;
    for (let i = 0; i < ord.reqs.length; i++) {
      if (!ord.done[i] && ord.reqs[i] === kind) return true;
    }
    return false;
  }

  function doesFriendNeedIngredient(kind) {
    const fo = state.kitchen.friendOrder;
    if (!fo) return false;
    if (Array.isArray(fo.missingFromFriend) && fo.missingFromFriend.indexOf(kind) !== -1) return true;
    return !!(Array.isArray(fo.needed) && fo.needed.indexOf(kind) !== -1);
  }

  function spawnKitchenBatchForOrder(clearPrevious, featureNewProteins) {
    const k = state.kitchen;
    if (!k.order) return;
    if (clearPrevious) {
      k.items = k.items.filter((it) => it.plating);
    }

    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
    const missing = getMissingKitchenReqs(k.order);
    const batchKinds = [];

    if (isPaired) {
      // Paired: keep 1 or 2 of my needed items & put 2+ other/friend items so both screens trade!
      const keepCount = Math.max(1, missing.length - 1);
      for (let i = 0; i < keepCount && i < missing.length; i++) {
        batchKinds.push(missing[i]);
      }
      const friendWant = k.friendOrder && Array.isArray(k.friendOrder.missingFromFriend) && k.friendOrder.missingFromFriend.length
        ? k.friendOrder.missingFromFriend
        : (k.friendOrder && Array.isArray(k.friendOrder.needed) ? k.friendOrder.needed : []);
      const passForFriend = friendWant.filter((g) => !isIngredientNeededForMe(g));
      let fIdx = 0;
      while (batchKinds.length < 4 && fIdx < passForFriend.length) {
        batchKinds.push(passForFriend[fIdx++]);
      }
    } else {
      // Solo: include all needed items + unwanted filler up to 4 max
      for (let i = 0; i < missing.length && batchKinds.length < 4; i++) {
        batchKinds.push(missing[i]);
      }
    }

    const unwantedPool = KITCHEN_ING_KEYS.filter((g) => !isIngredientNeededForMe(g) && batchKinds.indexOf(g) === -1);
    for (let i = unwantedPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = unwantedPool[i];
      unwantedPool[i] = unwantedPool[j];
      unwantedPool[j] = tmp;
    }
    if (featureNewProteins) {
      ["chicken", "meat"].forEach((p) => {
        const idx = unwantedPool.indexOf(p);
        if (idx > 0) {
          unwantedPool.splice(idx, 1);
          unwantedPool.unshift(p);
        }
      });
    }
    const fallbackPool = unwantedPool.length ? unwantedPool : KITCHEN_ING_KEYS;
    let uIdx = 0;
    while (batchKinds.length < 4) {
      batchKinds.push(fallbackPool[uIdx % fallbackPool.length]);
      uIdx += 1;
    }

    // Shuffle 4 items
    for (let i = batchKinds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = batchKinds[i];
      batchKinds[i] = batchKinds[j];
      batchKinds[j] = tmp;
    }

    const slotsX = [0.14, 0.39, 0.61, 0.86];
    const currentLoose = k.items.filter((it) => !it.plating).length;
    const toSpawn = Math.max(0, 4 - currentLoose);
    for (let idx = 0; idx < toSpawn; idx++) {
      const slotIdx = (currentLoose + idx) % 4;
      const restY = 0.34 + (slotIdx % 2) * 0.14 + (Math.random() - 0.5) * 0.03;
      spawnKitchenIngredient({
        kind: batchKinds[idx],
        xNorm: slotsX[slotIdx] + (Math.random() - 0.5) * 0.02,
        yNorm: restY - 0.08,
        restY,
        vxNorm: 0,
        vyNorm: 0.0025
      });
    }
  }

  function spawnKitchenIngredient(opts) {
    const k = state.kitchen;
    if (!k.order) pickNextKitchenOrder();
    const o = opts || {};
    let kind = o.kind;
    if (!kind) {
      const missing = getMissingKitchenReqs(k.order);
      const unwanted = KITCHEN_ING_KEYS.filter((g) => !isIngredientNeededForMe(g));
      if (missing.length && Math.random() < 0.6) {
        kind = missing[Math.floor(Math.random() * missing.length)];
      } else {
        const pool = unwanted.length ? unwanted : KITCHEN_ING_KEYS;
        kind = pool[Math.floor(Math.random() * pool.length)];
      }
    }

    const fromSide = o.fromSide || null;
    const xNorm = typeof o.xNorm === "number" ? o.xNorm : 0.2 + Math.random() * 0.6;
    const restY = typeof o.restY === "number" ? o.restY : 0.34 + Math.random() * 0.18;
    const yNorm = typeof o.yNorm === "number" ? o.yNorm : restY - 0.08;
    k.items.push({
      id: k.nextItemId++,
      kind,
      xNorm,
      yNorm,
      restY,
      vxNorm: typeof o.vxNorm === "number" ? o.vxNorm : 0,
      vyNorm: typeof o.vyNorm === "number" ? o.vyNorm : 0.002,
      rot: typeof o.rot === "number" ? o.rot : (Math.random() - 0.5) * 0.4,
      vrot: typeof o.vrot === "number" ? o.vrot : 0,
      bobPhase: Math.random() * Math.PI * 2,
      cuts: 0,
      targetCuts: 3,
      maxCuts: 5,
      lastCutAt: 0,
      chopped: !!o.chopped,
      plating: false,
      thrownByMe: false,
      fromFriend: !!fromSide,
      held: false,
      bounced: 0
    });
  }

  function setKitchenMode(mode) {
    state.kitchen.mode = mode === "toss" ? "toss" : "cut";
    updateKitchenUI();
    if (padHint && state.tool === "kitchen") {
      padHint.textContent =
        state.kitchen.mode === "cut"
          ? "Point Knife blade & CLICK to cut! Drag ingredient to edge to toss to friend"
          : "Drag cut veggies onto Plate, or drag & throw past edge to pass to friend!";
    }
  }

  function checkKitchenOrderServed() {
    const k = state.kitchen;
    if (!k.order || k.serveBanner) return;
    if (k.order.done.every(Boolean)) {
      k.served += 1;
      playSound("serve");
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = 0; i < 28; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.6 + Math.random() * 7.2;
        state.particles.push({
          x: w * 0.5,
          y: h - 78,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 4.2,
          size: 4 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.28,
          color: PAINT_COLORS[Math.floor(Math.random() * PAINT_COLORS.length)],
          alpha: 1,
          kind: "confetti"
        });
      }
      k.serveBanner = {
        text: `🔔 ${k.order.icon} ${k.order.name} Served!`,
        timer: 72
      };
      addArcheryPopup(w * 0.5, Math.max(80, h - 145), `🍽️ ${k.order.name} Complete!`, "#16a34a");
      if (state.connected && state.targetCode.length === 4) {
        publishMessage({
          t: "kitchen_served",
          name: k.order.name,
          icon: k.order.icon,
          served: k.served
        }, state.targetCode);
      }
      updateKitchenUI();
      setTimeout(() => {
        if (state.kitchen.active) {
          state.kitchen.serveBanner = null;
          pickNextKitchenOrder();
        }
      }, 1050);
    }
  }

  function tryPlateChoppedItem(item) {
    const k = state.kitchen;
    if (!k.order || !item.chopped || item.plating) return false;
    for (let i = 0; i < k.order.reqs.length; i++) {
      if (!k.order.done[i] && k.order.reqs[i] === item.kind) {
        item.plating = true;
        item.thrownByMe = false;
        item.targetSlot = i;
        item.plateFrames = 0;
        return true;
      }
    }
    return false;
  }

  function chopKitchenItem(item, sx1, sy1, sx2, sy2, w, h, cutAngleOverride, cutForceOverride, hitPieceIndex, slashStart, slashEnd) {
    if (!item || item.plating) return false;
    const now = performance.now();
    if (now - (item.lastCutAt || 0) < 120) return false;

    const needed = isIngredientNeededForMe(item.kind);
    const reqCuts = item.targetCuts || 3;
    const maxCuts = item.maxCuts || 5;
    const curCuts = item.cuts || 0;
    if (curCuts >= maxCuts) return false;

    const k = state.kitchen;
    const info = KITCHEN_ING_INFO[item.kind] || KITCHEN_ING_INFO.tomato;
    item.cuts = curCuts + 1;
    item.lastCutAt = now;
    item.chopped = true;
    item.vyNorm = -0.0042;
    item.vxNorm = (Math.random() - 0.5) * 0.0025;
    item.vrot = (Math.random() - 0.5) * 0.14;

    const ix = typeof item.screenX === "number" ? item.screenX : item.xNorm * w;
    const iy = typeof item.screenY === "number" ? item.screenY : item.yNorm * h;
    const ang = typeof cutAngleOverride === "number" ? cutAngleOverride : (Math.atan2(sy2 - sy1, sx2 - sx1) || -0.6);
    item.cutAngle = ang;
    item.cutForce = typeof cutForceOverride === "number" ? cutForceOverride : 1.15;
    item.cutPieceIndex = typeof hitPieceIndex === "number" ? hitPieceIndex : -1;

    if (slashStart && slashEnd) {
      k.slashLines.push({
        x1: slashStart.x,
        y1: slashStart.y,
        x2: slashEnd.x,
        y2: slashEnd.y,
        alpha: 1
      });
    } else {
      k.slashLines.push({
        x1: ix - Math.cos(ang) * 44,
        y1: iy - Math.sin(ang) * 44,
        x2: ix + Math.cos(ang) * 44,
        y2: iy + Math.sin(ang) * 44,
        alpha: 1
      });
    }

    if (!kitchen3D || !kitchen3D.initialized) {
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 5.2;
        state.particles.push({
          x: ix,
          y: iy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 2,
          size: 2.5 + Math.random() * 3.8,
          color: i % 2 === 0 ? info.color : info.accent,
          alpha: 0.95,
          life: 16 + Math.floor(Math.random() * 10),
          kind: "kitchenSplash"
        });
      }
    }

    playSound("cut");
    if (needed) {
      if (item.cuts < reqCuts) {
        addArcheryPopup(ix, Math.max(48, iy - 38), `🔪 Slice ${item.cuts}/${reqCuts}!`, "#16a34a");
      } else if (item.cuts < maxCuts) {
        addArcheryPopup(ix, Math.max(48, iy - 38), `✨ Slice ${item.cuts}/${maxCuts}! Ready`, "#16a34a");
      } else {
        addArcheryPopup(ix, Math.max(48, iy - 38), `✨ 5/5 Slices! Ready`, "#16a34a");
      }
    } else {
      addArcheryPopup(ix, Math.max(48, iy - 38), `🔪 Cut ${info.emoji} x${item.cuts}`, "#f59e0b");
    }
    return true;
  }

  function releaseKitchenToss(samples) {
    const k = state.kitchen;
    const item = k.items.find((it) => it.id === k.heldId);
    k.heldId = null;
    k.dragSource = null;
    if (!item) return;

    let vx = 0;
    let vy = -0.008;
    if (samples && samples.length >= 2) {
      const last = samples[samples.length - 1];
      let first = samples[0];
      for (let i = samples.length - 2; i >= 0; i--) {
        first = samples[i];
        if (last.t - first.t >= 30) break;
      }
      const dt = Math.max(16, last.t - first.t);
      const frames = dt / 16.67;
      vx = ((last.xNorm - first.xNorm) / frames) * 1.15;
      vy = ((last.yNorm - first.yNorm) / frames) * 1.15;
    }

    if (Math.hypot(vx, vy) < 0.01) {
      vx = item.xNorm < 0.5 ? -0.036 : 0.036;
      vy = -0.012;
    }

    item.vxNorm = Math.max(-0.048, Math.min(0.048, vx * 1.15));
    item.vyNorm = Math.max(-0.024, Math.min(0.012, vy * 0.85));
    item.vx3d = item.vxNorm * 10.2;
    item.vz3d = 0;
    item.wvy = 0.14;
    item.thrownByMe = true;
    item.held = false;
    item.fromFriend = false;
    playSound("throw");
  }

  function instantTossKitchenItem(item) {
    if (!item || item.plating) return;
    item.held = false;
    item.thrownByMe = true;
    item.fromFriend = false;
    const dir = item.xNorm < 0.5 ? -1 : 1;
    item.vxNorm = dir * 0.038;
    item.vyNorm = -0.012;
    item.vx3d = dir * 0.36;
    item.vz3d = 0;
    item.wvy = 0.14;
    item.vrot = dir * 0.14;
    playSound("throw");
  }

  function spawnIncomingKitchenToss(msg) {
    const k = state.kitchen;
    if (!k.active) {
      k.active = true;
      setKitchen3DActive(true);
      if (!k.order) pickNextKitchenOrder();
      updateKitchenUI();
    }
    const enterLeft = msg.side === "left";
    const fastSpeed = Math.max(0.026, Math.min(0.042, Math.abs(msg.vxNorm || 0.034)));
    const item = {
      id: k.nextItemId++,
      kind: KITCHEN_ING_INFO[msg.kind] ? msg.kind : "tomato",
      xNorm: enterLeft ? 0.05 : 0.95,
      yNorm: Math.max(0.24, Math.min(0.56, msg.yNorm || 0.38)),
      restY: Math.max(0.28, Math.min(0.52, msg.yNorm || 0.42)),
      vxNorm: enterLeft ? fastSpeed : -fastSpeed,
      vyNorm: -0.012,
      rot: msg.rot || 0,
      vrot: msg.vrot || 0.12,
      bobPhase: Math.random() * Math.PI * 2,
      cuts: msg.chopped ? 3 : 0,
      targetCuts: 3,
      maxCuts: 5,
      lastCutAt: 0,
      chopped: !!msg.chopped,
      plating: false,
      thrownByMe: false,
      fromFriend: true,
      held: false,
      bounced: 0
    };
    k.items.push(item);
    playSound("throw");

    const info = KITCHEN_ING_INFO[item.kind];
    addArcheryPopup(
      enterLeft ? 95 : window.innerWidth - 95,
      Math.max(55, item.yNorm * window.innerHeight - 25),
      `📥 ${info.emoji} From Friend!`,
      "#3b82f6"
    );
    startAnimLoop();
  }

  function updateKitchen(w, h) {
    const k = state.kitchen;
    if (!k.active) return;

    if (k.serveBanner) {
      k.serveBanner.timer -= 1;
      if (k.serveBanner.timer <= 0) k.serveBanner = null;
    }

    for (let i = k.knifeTrail.length - 1; i >= 0; i--) {
      k.knifeTrail[i].alpha -= 0.14;
      if (k.knifeTrail[i].alpha <= 0) k.knifeTrail.splice(i, 1);
    }

    for (let i = k.slashLines.length - 1; i >= 0; i--) {
      k.slashLines[i].alpha -= 0.1;
      if (k.slashLines[i].alpha <= 0) k.slashLines.splice(i, 1);
    }

    const counterY = Math.max(0.55, (h - 128) / h);
    const plateX = 0.5;
    const plateY = Math.max(0.65, (h - 72) / h);
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;

    const using3D = !!(kitchen3D && kitchen3D.initialized && kitchen3D.active);
    for (let i = k.items.length - 1; i >= 0; i--) {
      const it = k.items[i];
      if (it.held) continue;

      if (it.plating) {
        it.plateFrames = (it.plateFrames || 0) + 1;
        let arrived = false;
        if (using3D) {
          arrived = it.plateFrames >= 14;
        } else {
          it.xNorm += (plateX - it.xNorm) * 0.18;
          it.yNorm += (plateY - it.yNorm) * 0.18;
          it.rot *= 0.85;
          arrived = Math.hypot((plateX - it.xNorm) * w, (plateY - it.yNorm) * h) < 16;
        }
        if (arrived) {
          if (using3D) kitchen3D.lockPlatedItem(it.id);
          if (k.order && typeof it.targetSlot === "number" && !k.order.done[it.targetSlot]) {
            k.order.done[it.targetSlot] = true;
            playSound("catch");
            updateKitchenUI();
            syncKitchenOrder();
            checkKitchenOrderServed();
          }
          k.items.splice(i, 1);
        }
        continue;
      }

      if (using3D) {
        // 3D engine drives ballistic trajectories directly; check clean edge handoff here
        if (it.thrownByMe && (it.xNorm <= 0.0 || it.xNorm >= 1.0)) {
          const enterSide = it.xNorm >= 1.0 ? "left" : "right";
          const info = KITCHEN_ING_INFO[it.kind] || KITCHEN_ING_INFO.tomato;
          if (isPaired) {
            publishMessage({
              t: "kitchen_toss",
              kind: it.kind,
              chopped: it.chopped,
              side: enterSide,
              yNorm: Number(Math.max(0.18, Math.min(0.68, it.yNorm || 0.4)).toFixed(4)),
              vxNorm: Number((it.vxNorm || 0.036).toFixed(5)),
              vyNorm: Number((it.vyNorm || -0.012).toFixed(5)),
              rot: Number((it.rot || 0).toFixed(3)),
              vrot: Number((it.vrot || 0.12).toFixed(4))
            }, state.targetCode);
            addArcheryPopup(enterSide === "left" ? w - 85 : 85, Math.max(55, (it.yNorm || 0.42) * h), `→ Sent ${info.emoji}!`, info.color);
          } else {
            k.passed += 1;
            addArcheryPopup(enterSide === "left" ? w - 85 : 85, Math.max(55, (it.yNorm || 0.42) * h), `📤 Passed ${info.emoji}!`, "#f59e0b");
          }
          k.items.splice(i, 1);
        }
        continue;
      }

      if (it.thrownByMe || it.fromFriend) {
        it.vxNorm *= it.fromFriend ? 0.96 : 0.988;
        it.xNorm += it.vxNorm;
        it.yNorm += it.vyNorm;
        it.vyNorm += KITCHEN_GRAVITY * 6.5;
        it.rot += it.vrot;
      } else {
        // Hover smoothly in place inside the 4-ingredient prep zone (no endless falling)
        it.bobPhase = (it.bobPhase || 0) + 0.045;
        const targetY = (it.restY || 0.4) + Math.sin(it.bobPhase) * 0.008;
        it.yNorm += (targetY - it.yNorm) * 0.14 + it.vyNorm;
        it.vyNorm *= 0.78;
        it.vxNorm *= 0.85;
        it.xNorm += it.vxNorm;
        it.rot *= 0.94;
      }

      // Cross-screen throw handoff at left / right edges
      if (it.thrownByMe && (it.xNorm <= 0.0 || it.xNorm >= 1.0)) {
        const enterSide = it.xNorm >= 1.0 ? "left" : "right";
        const info = KITCHEN_ING_INFO[it.kind] || KITCHEN_ING_INFO.tomato;
        if (isPaired) {
          publishMessage({
            t: "kitchen_toss",
            kind: it.kind,
            chopped: it.chopped,
            side: enterSide,
            yNorm: Number(Math.max(0.12, Math.min(0.76, it.yNorm)).toFixed(4)),
            vxNorm: Number(it.vxNorm.toFixed(5)),
            vyNorm: Number(it.vyNorm.toFixed(5)),
            rot: Number(it.rot.toFixed(3)),
            vrot: Number(it.vrot.toFixed(4))
          }, state.targetCode);
          addArcheryPopup(enterSide === "left" ? w - 85 : 85, Math.max(55, it.yNorm * h), `→ Sent ${info.emoji}!`, info.color);
        } else {
          k.passed += 1;
          addArcheryPopup(enterSide === "left" ? w - 85 : 85, Math.max(55, it.yNorm * h), `📤 Passed ${info.emoji}!`, "#f59e0b");
        }
        k.items.splice(i, 1);
        continue;
      }

      // Wall bounce when incoming from friend
      if (it.fromFriend) {
        if (it.xNorm < 0.06) {
          it.xNorm = 0.06;
          it.vxNorm = Math.abs(it.vxNorm) * 0.7;
        } else if (it.xNorm > 0.94) {
          it.xNorm = 0.94;
          it.vxNorm = -Math.abs(it.vxNorm) * 0.7;
        }
      }

      // Settle thrown/incoming item onto prep zone quickly
      if ((it.thrownByMe || it.fromFriend) && it.yNorm >= counterY) {
        it.yNorm = counterY;
        it.vyNorm = -Math.abs(it.vyNorm) * 0.35;
        it.vxNorm *= 0.7;
        it.vrot *= 0.6;
        it.bounced += 1;
        if (it.bounced >= 1 && Math.abs(it.vyNorm) < 0.006) {
          it.fromFriend = false;
          it.thrownByMe = false;
          it.restY = Math.min(counterY - 0.04, 0.48);
          it.vyNorm = 0;
          it.vxNorm = 0;
        }
      } else if (it.yNorm > 1.06 || it.xNorm < -0.08 || it.xNorm > 1.08) {
        k.items.splice(i, 1);
      }
    }
  }

  function drawKitchenIngredient(ctx, kind, x, y, r, rot, chopped) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);

    if (chopped) {
      // 3D thick extruded sliced halves with inner cross-sections & bevel thickness
      const drawHalf = (ox, oy, ang) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(ang);
        const depth = Math.max(2, r * 0.22);

        if (kind === "tomato") {
          ctx.fillStyle = "#991b1b";
          ctx.beginPath();
          ctx.ellipse(0, depth, r * 0.68, r * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
          const tg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.08, 0, 0, r * 0.68);
          tg.addColorStop(0, "#ff8787");
          tg.addColorStop(0.55, "#ef4444");
          tg.addColorStop(1, "#b91c1c");
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.68, r * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(254, 202, 202, 0.72)";
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.48, r * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fef08a";
          for (let s = 0; s < 5; s++) {
            const a = (s * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 0.27, Math.sin(a) * r * 0.21, r * 0.075, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.beginPath();
          ctx.ellipse(-r * 0.22, -r * 0.22, r * 0.16, r * 0.07, -0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === "carrot") {
          ctx.fillStyle = "#9a3412";
          ctx.beginPath();
          ctx.ellipse(0, depth, r * 0.54, r * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          const cg = ctx.createRadialGradient(-r * 0.15, -r * 0.15, 1, 0, 0, r * 0.55);
          cg.addColorStop(0, "#fdba74");
          cg.addColorStop(0.5, "#f97316");
          cg.addColorStop(1, "#c2410c");
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.54, r * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffedd5";
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.21, r * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === "lettuce") {
          ctx.fillStyle = "#14532d";
          ctx.beginPath();
          ctx.ellipse(0, depth * 0.8, r * 0.72, r * 0.36, 0.15, 0, Math.PI * 2);
          ctx.fill();
          const lg = ctx.createLinearGradient(-r * 0.5, -r * 0.3, r * 0.5, r * 0.3);
          lg.addColorStop(0, "#86efac");
          lg.addColorStop(0.5, "#22c55e");
          lg.addColorStop(1, "#15803d");
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.72, r * 0.36, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#dcfce7";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-r * 0.48, -r * 0.04);
          ctx.quadraticCurveTo(0, r * 0.05, r * 0.48, r * 0.04);
          ctx.stroke();
        } else if (kind === "onion") {
          ctx.strokeStyle = "#581c87";
          ctx.lineWidth = Math.max(2.4, r * 0.2);
          ctx.beginPath();
          ctx.ellipse(0, depth * 0.8, r * 0.54, r * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "#a855f7";
          ctx.lineWidth = Math.max(2.4, r * 0.2);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.54, r * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "#faf5ff";
          ctx.lineWidth = Math.max(1.5, r * 0.13);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.35, r * 0.26, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (kind === "cheese") {
          // Thick 3D cheese triangle cube
          ctx.fillStyle = "#ca8a04";
          ctx.beginPath();
          ctx.moveTo(-r * 0.5, r * 0.3);
          ctx.lineTo(r * 0.54, r * 0.3);
          ctx.lineTo(r * 0.54, r * 0.3 + depth);
          ctx.lineTo(-r * 0.5, r * 0.3 + depth);
          ctx.closePath();
          ctx.fill();
          const chg = ctx.createLinearGradient(-r * 0.4, -r * 0.5, r * 0.4, r * 0.4);
          chg.addColorStop(0, "#fef9c3");
          chg.addColorStop(0.55, "#facc15");
          chg.addColorStop(1, "#eab308");
          ctx.fillStyle = chg;
          ctx.strokeStyle = "#a16207";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-r * 0.5, r * 0.3);
          ctx.lineTo(r * 0.54, r * 0.3);
          ctx.lineTo(0.05 * r, -r * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (kind === "mushroom") {
          ctx.fillStyle = "#78350f";
          ctx.beginPath();
          ctx.arc(0, depth * 0.5, r * 0.52, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = "#fef3c7";
          ctx.strokeStyle = "#92400e";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(0, -r * 0.06, r * 0.5, Math.PI, 0);
          ctx.lineTo(r * 0.16, r * 0.52);
          ctx.lineTo(-r * 0.16, r * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = "#065f46";
          ctx.lineWidth = Math.max(2.6, r * 0.24);
          ctx.beginPath();
          ctx.ellipse(0, depth * 0.7, r * 0.5, r * 0.38, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "#10b981";
          ctx.lineWidth = Math.max(2.6, r * 0.24);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.5, r * 0.38, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawHalf(-r * 0.4, -r * 0.14, -0.22);
      drawHalf(r * 0.4, r * 0.16, 0.24);
      ctx.restore();
      return;
    }

    // Whole realistic 3D shaded & specular-lit ingredients
    if (kind === "tomato") {
      // 3D sphere shading + warm underside bounce
      const g = ctx.createRadialGradient(-r * 0.34, -r * 0.32, r * 0.1, 0, 0, r * 1.05);
      g.addColorStop(0, "#ff9b9b");
      g.addColorStop(0.28, "#ef4444");
      g.addColorStop(0.78, "#b91c1c");
      g.addColorStop(1, "#7f1d1d");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.04, r * 0.94, r * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glossy skin specular highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, -r * 0.28, r * 0.24, r * 0.12, -0.58, 0, Math.PI * 2);
      ctx.fill();

      // 3D dark calyx shadow + crisp green stem star
      ctx.fillStyle = "rgba(69, 10, 10, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.54, r * 0.32, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#15803d";
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.56);
      ctx.lineTo(-r * 0.08, -r * 0.68);
      ctx.lineTo(0, -r * 0.98);
      ctx.lineTo(r * 0.1, -r * 0.68);
      ctx.lineTo(r * 0.36, -r * 0.56);
      ctx.lineTo(r * 0.12, -r * 0.44);
      ctx.lineTo(-r * 0.1, -r * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === "carrot") {
      // Lush 3D leafy green stems
      const lg = ctx.createLinearGradient(-r * 0.2, -r * 1.1, r * 0.2, -r * 0.5);
      lg.addColorStop(0, "#4ade80");
      lg.addColorStop(1, "#15803d");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.52);
      ctx.quadraticCurveTo(-r * 0.4, -r * 0.9, -r * 0.28, -r * 1.08);
      ctx.lineTo(-r * 0.06, -r * 0.84);
      ctx.lineTo(0, -r * 1.12);
      ctx.lineTo(r * 0.08, -r * 0.84);
      ctx.lineTo(r * 0.3, -r * 1.06);
      ctx.quadraticCurveTo(r * 0.36, -r * 0.82, 0, -r * 0.52);
      ctx.closePath();
      ctx.fill();

      // Tapered 3D cylindrical carrot cone
      const cg = ctx.createLinearGradient(-r * 0.46, 0, r * 0.46, 0);
      cg.addColorStop(0, "#ea580c");
      cg.addColorStop(0.28, "#fdba74");
      cg.addColorStop(0.62, "#f97316");
      cg.addColorStop(1, "#9a3412");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.56);
      ctx.quadraticCurveTo(0, -r * 0.72, r * 0.44, -r * 0.56);
      ctx.quadraticCurveTo(r * 0.26, r * 0.35, 0, r * 1.02);
      ctx.quadraticCurveTo(-r * 0.26, r * 0.35, -r * 0.44, -r * 0.56);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(124, 45, 18, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, -r * 0.26);
      ctx.quadraticCurveTo(0, -r * 0.2, r * 0.2, -r * 0.28);
      ctx.moveTo(-r * 0.16, r * 0.16);
      ctx.quadraticCurveTo(0, r * 0.22, r * 0.15, r * 0.15);
      ctx.stroke();
    } else if (kind === "lettuce") {
      // Multi-layered 3D leafy sphere
      const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r * 1.05);
      bg.addColorStop(0, "#86efac");
      bg.addColorStop(0.5, "#22c55e");
      bg.addColorStop(1, "#14532d");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();

      // Overlapping 3D ruffled leaf cups
      [
        { ox: -0.24, oy: -0.2, rad: 0.56, c0: "#bbf7d0", c1: "#16a34a" },
        { ox: 0.26, oy: -0.1, rad: 0.52, c0: "#86efac", c1: "#15803d" },
        { ox: 0.0, oy: 0.26, rad: 0.54, c0: "#4ade80", c1: "#14532d" }
      ].forEach((lf) => {
        const lg = ctx.createRadialGradient(lf.ox * r - r * 0.12, lf.oy * r - r * 0.12, 1, lf.ox * r, lf.oy * r, lf.rad * r);
        lg.addColorStop(0, lf.c0);
        lg.addColorStop(1, lf.c1);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lf.ox * r, lf.oy * r, lf.rad * r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(220, 252, 231, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(lf.ox * r, lf.oy * r, lf.rad * r * 0.72, -0.4, 1.8);
        ctx.stroke();
      });
    } else if (kind === "onion") {
      const og = ctx.createRadialGradient(-r * 0.3, -r * 0.18, r * 0.1, 0, r * 0.1, r * 1.05);
      og.addColorStop(0, "#f5d0fe");
      og.addColorStop(0.32, "#a855f7");
      og.addColorStop(0.75, "#7e22ce");
      og.addColorStop(1, "#3b0764");
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.98);
      ctx.quadraticCurveTo(r * 0.98, -r * 0.08, r * 0.7, r * 0.62);
      ctx.quadraticCurveTo(0, r * 1.04, -r * 0.7, r * 0.62);
      ctx.quadraticCurveTo(-r * 0.98, -r * 0.08, 0, -r * 0.98);
      ctx.fill();

      ctx.strokeStyle = "rgba(250, 245, 255, 0.38)";
      ctx.lineWidth = 1.3;
      for (let rib = -1; rib <= 1; rib++) {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.85);
        ctx.quadraticCurveTo(rib * r * 0.52, r * 0.1, rib * r * 0.28, r * 0.85);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.26, -r * 0.1, r * 0.14, r * 0.28, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "cheese") {
      // True 3D triangular perspective cheese wedge
      // Right/front shaded cut face
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.moveTo(-r * 0.84, r * 0.22);
      ctx.lineTo(r * 0.84, r * 0.48);
      ctx.lineTo(r * 0.84, r * 0.8);
      ctx.lineTo(-r * 0.84, r * 0.56);
      ctx.closePath();
      ctx.fill();

      // Side crust face
      ctx.fillStyle = "#ca8a04";
      ctx.beginPath();
      ctx.moveTo(r * 0.84, r * 0.48);
      ctx.lineTo(r * 0.55, -r * 0.72);
      ctx.lineTo(r * 0.55, -r * 0.42);
      ctx.lineTo(r * 0.84, r * 0.8);
      ctx.closePath();
      ctx.fill();

      // Bright top face
      const tg = ctx.createLinearGradient(-r * 0.8, -r * 0.6, r * 0.8, r * 0.5);
      tg.addColorStop(0, "#fef9c3");
      tg.addColorStop(0.5, "#fde047");
      tg.addColorStop(1, "#facc15");
      ctx.fillStyle = tg;
      ctx.strokeStyle = "#a16207";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.84, r * 0.22);
      ctx.lineTo(r * 0.84, r * 0.48);
      ctx.lineTo(r * 0.55, -r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3D recessed Swiss holes (inner shadow + lower rim light)
      [
        { hx: -0.1, hy: 0.08, hr: 0.17 },
        { hx: 0.36, hy: -0.14, hr: 0.13 },
        { hx: 0.22, hy: 0.56, hr: 0.11 }
      ].forEach((h) => {
        ctx.fillStyle = "#a16207";
        ctx.beginPath();
        ctx.ellipse(h.hx * r, h.hy * r, h.hr * r, h.hr * r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.ellipse(h.hx * r + 1, h.hy * r + 1.4, h.hr * r * 0.75, h.hr * r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (kind === "mushroom") {
      // 3D cylindrical cream stalk
      const sg = ctx.createLinearGradient(-r * 0.32, 0, r * 0.32, 0);
      sg.addColorStop(0, "#d6c5a9");
      sg.addColorStop(0.35, "#fefce8");
      sg.addColorStop(1, "#a89272");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.roundRect(-r * 0.3, -r * 0.08, r * 0.6, r * 0.96, r * 0.22);
      ctx.fill();

      // Dark underside gills
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.04, r * 0.9, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3D domed chestnut cap
      const mg = ctx.createRadialGradient(-r * 0.32, -r * 0.45, r * 0.08, 0, -r * 0.1, r * 1.0);
      mg.addColorStop(0, "#f59e0b");
      mg.addColorStop(0.35, "#b45309");
      mg.addColorStop(1, "#78350f");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 0.94, Math.PI, 0);
      ctx.quadraticCurveTo(0, r * 0.1, -r * 0.94, -r * 0.06);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.5, r * 0.2, r * 0.1, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "broccoli" || kind === "corn" || kind === "eggplant" || kind === "avocado" || kind === "potato" || kind === "meat" || kind === "chicken") {
      const info = KITCHEN_ING_INFO[kind];
      ctx.fillStyle = info.accent || "#f1f5f9";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.round(r * 1.45)}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(info.emoji, 0, 2);
    } else {
      // 3D 3-lobed bell pepper
      const lobeColors = [
        { ox: -0.36, c0: "#6ee7b7", c1: "#047857" },
        { ox: 0.36, c0: "#34d399", c1: "#065f46" },
        { ox: 0, c0: "#a7f3d0", c1: "#059669" }
      ];
      lobeColors.forEach((lb) => {
        const pg = ctx.createRadialGradient(lb.ox * r - r * 0.14, -r * 0.2, r * 0.08, lb.ox * r, r * 0.1, r * 0.72);
        pg.addColorStop(0, lb.c0);
        pg.addColorStop(1, lb.c1);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.roundRect((lb.ox - 0.38) * r, -r * 0.62, r * 0.76, r * 1.46, r * 0.36);
        ctx.fill();
      });
      ctx.fillStyle = "rgba(255, 255, 255, 0.44)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.22, r * 0.13, r * 0.28, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = Math.max(2.5, r * 0.16);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.58);
      ctx.quadraticCurveTo(r * 0.16, -r * 0.92, r * 0.3, -r * 0.96);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawKitchenKnife(ctx, x, y, angle, isGhost, mode, label) {
    ctx.save();
    ctx.translate(x, y);
    if (isGhost) ctx.globalAlpha = 0.45;
    ctx.rotate(angle || -0.65);

    if (mode === "toss") {
      // 3D padded chef grab mitt
      ctx.shadowColor = "rgba(15, 23, 42, 0.34)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#fed7aa");
      ctx.fillStyle = g;
      ctx.strokeStyle = "#ea580c";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowColor = "transparent";
      ctx.font = "700 15px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✋", 0, 1);
    } else {
      // 3D Forged Stainless-Steel Chef's Knife + Brass Bolster + Walnut Handle
      // Contact/hover shadow beneath blade
      ctx.fillStyle = "rgba(15, 23, 42, 0.24)";
      ctx.beginPath();
      ctx.moveTo(-22, 8);
      ctx.lineTo(42, 5);
      ctx.quadraticCurveTo(46, 13, 35, 16);
      ctx.lineTo(-22, 16);
      ctx.closePath();
      ctx.fill();

      // Brushed 3D steel blade
      const bladeGrad = ctx.createLinearGradient(0, -11, 42, 8);
      bladeGrad.addColorStop(0, "#f8fafc");
      bladeGrad.addColorStop(0.42, "#cbd5e1");
      bladeGrad.addColorStop(0.75, "#ffffff");
      bladeGrad.addColorStop(1, "#64748b");
      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(42, -9.5);
      ctx.quadraticCurveTo(48, -1, 36, 8);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Razor bevel glint edge
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(3, 6.2);
      ctx.quadraticCurveTo(25, 6.5, 37, 5);
      ctx.stroke();

      // Brass bolster guard
      const bolGrad = ctx.createLinearGradient(-3, -5, 3, 9);
      bolGrad.addColorStop(0, "#fef08a");
      bolGrad.addColorStop(0.5, "#d97706");
      bolGrad.addColorStop(1, "#78350f");
      ctx.fillStyle = bolGrad;
      ctx.fillRect(-3, -4.5, 5, 12.5);

      // Sculpted 3D walnut handle + specular top edge + brass rivets
      const hGrad = ctx.createLinearGradient(0, -5, 0, 8);
      hGrad.addColorStop(0, "#b45309");
      hGrad.addColorStop(0.45, "#78350f");
      hGrad.addColorStop(1, "#271003");
      ctx.fillStyle = hGrad;
      ctx.strokeStyle = "#271003";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-26, -4, 24, 10.5, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      [-19, -13, -7].forEach((rx) => {
        ctx.beginPath();
        ctx.arc(rx, 1.3, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (label) {
      ctx.rotate(-(angle || -0.65));
      ctx.font = "800 10px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = isGhost ? "#475569" : "#172033";
      ctx.fillText(label, 0, 25);
    }
    ctx.restore();
  }

  function drawKitchen(ctx, w, h) {
    const k = state.kitchen;
    if (!k.active) return;

    const using3D = !!(kitchen3D && kitchen3D.initialized && kitchen3D.active);
    const botY = h - 24;

    if (using3D) {
      kitchen3D.updateAndRender(k.items, k.order, k.mode);

      // Edge Pass-to-Other-Kitchen indicators when dragging an ingredient
      if (k.heldId !== null) {
        ctx.save();
        ctx.fillStyle = "rgba(234, 88, 12, 0.14)";
        ctx.strokeStyle = "rgba(234, 88, 12, 0.65)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.fillRect(0, h * 0.2, 74, h * 0.55);
        ctx.strokeRect(2, h * 0.2, 72, h * 0.55);
        ctx.fillRect(w - 74, h * 0.2, 74, h * 0.55);
        ctx.strokeRect(w - 74, h * 0.2, 72, h * 0.55);
        ctx.setLineDash([]);
        ctx.font = "800 10px Inter, sans-serif";
        ctx.fillStyle = "#ea580c";
        ctx.textAlign = "center";
        ctx.fillText("← PASS", 38, h * 0.46);
        ctx.fillText("FRIEND", 38, h * 0.46 + 13);
        ctx.fillText("PASS →", w - 38, h * 0.46);
        ctx.fillText("FRIEND", w - 38, h * 0.46 + 13);
        ctx.restore();
      }

      // Project crisp HUD tags beneath each 3D ingredient mesh
      for (let i = 0; i < k.items.length; i++) {
        const it = k.items[i];
        if (it.plating || typeof it.screenX !== "number" || typeof it.screenY !== "number") continue;
        const ix = it.screenX;
        const iy = it.screenY;
        const neededMe = isIngredientNeededForMe(it.kind);
        const onBoard = it.onBoard !== false;
        const reqCuts = it.targetCuts || 3;
        const curCuts = it.cuts || 0;
        let tagText = "";
        let tagBg = "rgba(15, 23, 42, 0.82)";
        if (it.fromFriend) {
          tagText = neededMe
            ? (curCuts >= reqCuts ? "" : (onBoard ? (curCuts > 0 ? `🔪 SLICE ${curCuts}/${reqCuts}` : "🔪 SLICE ME!") : "📥 DRAG TO BOARD"))
            : "📥 FROM FRIEND";
          tagBg = neededMe ? "#16a34a" : "#2563eb";
        } else if (neededMe && curCuts < reqCuts) {
          tagText = onBoard ? (curCuts > 0 ? `🔪 SLICE ${curCuts}/${reqCuts}` : "🔪 SLICE ME!") : "✋ DRAG TO BOARD";
          tagBg = onBoard ? "#16a34a" : "#0284c7";
        }

        if (tagText) {
          ctx.save();
          ctx.font = "800 9.5px Inter, sans-serif";
          const tw = ctx.measureText(tagText).width + 12;
          ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
          ctx.shadowBlur = 4;
          ctx.shadowOffsetY = 2;
          ctx.fillStyle = tagBg;
          ctx.beginPath();
          ctx.roundRect(ix - tw * 0.5, iy + 28, tw, 17, 8.5);
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(tagText, ix, iy + 36.5);
          ctx.restore();
        }
      }
    } else {
      // 2D Fallback Stage if WebGL/Three.js is unavailable (cutting board only, no tabletop)
      const topY = Math.round(h * 0.22);
      const topHalf = Math.min(w * 0.4, 440);
      const botHalf = Math.min(w * 0.48, 560);
      const cx = w * 0.5;

      ctx.save();
      const cbTopY = Math.round(topY + (botY - topY) * 0.08);
      const cbBotY = Math.round(topY + (botY - topY) * 0.66);
      const cbTopW = topHalf * 0.84;
      const cbBotW = botHalf * 0.78;
      ctx.fillStyle = "#e2c396";
      ctx.strokeStyle = "#b88a58";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - cbTopW, cbTopY);
      ctx.lineTo(cx + cbTopW, cbTopY);
      ctx.lineTo(cx + cbBotW, cbBotY);
      ctx.lineTo(cx - cbBotW, cbBotY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < k.items.length; i++) {
        const it = k.items[i];
        const ix = it.xNorm * w;
        const iy = it.yNorm * h;
        const r = 24;
        drawKitchenIngredient(ctx, it.kind, ix, iy, r, it.rot, it.chopped);
      }
    }

    // 2. Crisp blade slash flashes
    for (let i = 0; i < k.slashLines.length; i++) {
      const s = k.slashLines[i];
      ctx.save();
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = `rgba(255, 255, 255, ${s.alpha})`;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Bottom Crumpled Paper Customer Order Note
    const reqs = (k.order && k.order.reqs) ? k.order.reqs : [];
    const noteW = 228;
    const rowH = 22;
    const noteH = Math.max(92, 44 + reqs.length * rowH + 22);
    const nx = (w - noteW) * 0.5;
    const ny = h - noteH - 12;

    if (!using3D) {
      ctx.save();
      const plateCx = nx + noteW + 52;
      const plateCy = ny + noteH * 0.56;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(plateCx, plateCy, 35, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (k.order) {
      ctx.save();
      const cx = nx + noteW * 0.5;
      const cy = ny + noteH * 0.5;
      ctx.translate(cx, cy);
      ctx.rotate(-0.024);

      const hw = noteW * 0.5;
      const hh = noteH * 0.5;
      // Uneven crinkled polygon vertices (left, top, right, bottom)
      const poly = [
        [-hw + 2, -hh + 3],
        [-hw * 0.58, -hh - 2],
        [-hw * 0.16, -hh + 2],
        [hw * 0.28, -hh - 2.5],
        [hw * 0.72, -hh + 1.5],
        [hw - 2, -hh + 3],
        [hw + 2.5, -hh * 0.42],
        [hw - 2, hh * 0.08],
        [hw + 2, hh * 0.55],
        [hw - 3, hh - 2],
        [hw * 0.62, hh + 2.5],
        [hw * 0.18, hh - 2],
        [-hw * 0.32, hh + 2],
        [-hw * 0.74, hh - 1.5],
        [-hw + 1, hh - 3],
        [-hw - 2.5, hh * 0.45],
        [-hw + 1.5, -hh * 0.12]
      ];

      const traceCrinkledPaper = () => {
        ctx.beginPath();
        poly.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        });
        ctx.closePath();
      };

      // Paper drop shadow
      ctx.shadowColor = "rgba(15, 23, 42, 0.34)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 6;
      const paperGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      paperGrad.addColorStop(0, "#fffdf6");
      paperGrad.addColorStop(0.45, "#f7eed8");
      paperGrad.addColorStop(1, "#ebe0c4");
      ctx.fillStyle = paperGrad;
      traceCrinkledPaper();
      ctx.fill();
      ctx.shadowColor = "transparent";

      // Inner crumple creases & ruled notepad lines clipped to paper
      ctx.save();
      traceCrinkledPaper();
      ctx.clip();

      // Crumple shade facets
      const facets = [
        [[-hw, -hh], [-hw * 0.16, -hh + 2], [-hw * 0.34, -hh * 0.05], "rgba(140, 108, 62, 0.075)"],
        [[hw * 0.28, -hh - 2.5], [hw, -hh], [hw * 0.36, hh * 0.1], "rgba(140, 108, 62, 0.09)"],
        [[-hw * 0.34, -hh * 0.05], [hw * 0.36, hh * 0.1], [-hw * 0.12, hh], "rgba(255, 255, 255, 0.45)"],
        [[hw * 0.36, hh * 0.1], [hw, hh], [hw * 0.18, hh - 2], "rgba(120, 88, 46, 0.11)"],
        [[-hw, hh], [-hw * 0.34, -hh * 0.05], [-hw * 0.32, hh + 2], "rgba(130, 96, 52, 0.06)"]
      ];
      facets.forEach((f) => {
        ctx.fillStyle = f[3];
        ctx.beginPath();
        ctx.moveTo(f[0][0], f[0][1]);
        ctx.lineTo(f[1][0], f[1][1]);
        ctx.lineTo(f[2][0], f[2][1]);
        ctx.closePath();
        ctx.fill();
      });

      // Sharp fold crease lines
      const creases = [
        [[-hw * 0.58, -hh], [-hw * 0.28, hh]],
        [[hw * 0.34, -hh], [hw * 0.18, hh]],
        [[-hw, -hh * 0.18], [hw, hh * 0.22]],
        [[-hw, hh * 0.44], [hw * 0.6, -hh * 0.35]]
      ];
      creases.forEach((cr) => {
        ctx.strokeStyle = "rgba(138, 106, 62, 0.15)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cr[0][0], cr[0][1]);
        ctx.lineTo(cr[1][0], cr[1][1]);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(cr[0][0] + 1, cr[0][1] + 1);
        ctx.lineTo(cr[1][0] + 1, cr[1][1] + 1);
        ctx.stroke();
      });

      // Faint ruled notepad lines
      ctx.strokeStyle = "rgba(100, 116, 139, 0.16)";
      ctx.lineWidth = 1;
      for (let ry = -hh + 36; ry < hh - 14; ry += rowH) {
        ctx.beginPath();
        ctx.moveTo(-hw + 8, ry);
        ctx.lineTo(hw - 8, ry);
        ctx.stroke();
      }
      // Faint red margin line
      ctx.strokeStyle = "rgba(239, 68, 68, 0.22)";
      ctx.beginPath();
      ctx.moveTo(-hw + 22, -hh + 6);
      ctx.lineTo(-hw + 22, hh - 6);
      ctx.stroke();
      ctx.restore();

      // Crinkled edge outline
      ctx.strokeStyle = "#b8a37e";
      ctx.lineWidth = 1.5;
      traceCrinkledPaper();
      ctx.stroke();

      // Small masking tape piece on top edge
      ctx.save();
      ctx.translate(0, -hh + 1);
      ctx.rotate(0.05);
      ctx.fillStyle = "rgba(253, 224, 130, 0.72)";
      ctx.strokeStyle = "rgba(180, 130, 50, 0.28)";
      ctx.lineWidth = 0.8;
      ctx.fillRect(-20, -6, 40, 11);
      ctx.strokeRect(-20, -6, 40, 11);
      ctx.restore();

      // Order header
      ctx.textAlign = "left";
      ctx.font = "800 8.5px Inter, sans-serif";
      ctx.fillStyle = "#b45309";
      ctx.fillText("CUSTOMER ORDER", -hw + 28, -hh + 17);

      ctx.font = "900 13px Inter, sans-serif";
      ctx.fillStyle = "#1e293b";
      ctx.fillText(`${k.order.icon} ${k.order.name}`, -hw + 28, -hh + 31);

      // Ingredient checklist with square boxes beside each item
      reqs.forEach((req, idx) => {
        const info = KITCHEN_ING_INFO[req] || KITCHEN_ING_INFO.tomato;
        const done = !!k.order.done[idx];
        const rowY = -hh + 40 + idx * rowH;

        ctx.textAlign = "left";
        ctx.font = done ? "700 12px Inter, sans-serif" : "800 12px Inter, sans-serif";
        ctx.fillStyle = done ? "#64748b" : "#1e293b";
        const label = `${info.emoji} ${info.name}`;
        ctx.fillText(label, -hw + 28, rowY + 13);

        if (done) {
          const textW = ctx.measureText(label).width;
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-hw + 28, rowY + 9);
          ctx.lineTo(-hw + 30 + textW, rowY + 9);
          ctx.stroke();
        }

        // Square checkbox on the right side
        const boxSize = 14;
        const bx = hw - 30;
        const by = rowY + 2;
        ctx.fillStyle = done ? "#dcfce7" : "rgba(255, 255, 255, 0.78)";
        ctx.strokeStyle = done ? "#16a34a" : "#475569";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxSize, boxSize, 2.5);
        ctx.fill();
        ctx.stroke();

        if (done) {
          ctx.strokeStyle = "#15803d";
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(bx + 3, by + 7.5);
          ctx.lineTo(bx + 6, by + 11);
          ctx.lineTo(bx + 12.5, by + 2.5);
          ctx.stroke();
        }
      });

      // Compact bottom note footer
      ctx.textAlign = "left";
      ctx.font = "700 9.5px Inter, sans-serif";
      ctx.fillStyle = "#78716c";
      const footerText = k.friendOrder
        ? `Friend: ${k.friendOrder.icon} ${k.friendOrder.doneCount || 0}/${k.friendOrder.total || 3}`
        : `Served: ${k.served} • ${k.mode === "cut" ? "Click Knife to Cut" : "Drag to Plate / Toss"}`;
      ctx.fillText(footerText, -hw + 28, hh - 9);

      ctx.restore();
    }

    // 4. Served celebration banner
    if (k.serveBanner) {
      ctx.save();
      ctx.font = "900 22px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#16a34a";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.strokeText(k.serveBanner.text, w * 0.5, ny - 16);
      ctx.fillText(k.serveBanner.text, w * 0.5, ny - 16);
      ctx.restore();
    }

    // 5. Fallback 2D knife trail + cursors
    if (k.knifeTrail.length > 1) {
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 1; i < k.knifeTrail.length; i++) {
        const p0 = k.knifeTrail[i - 1];
        const p1 = k.knifeTrail[i];
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, p1.alpha * 0.92)})`;
        ctx.lineWidth = 2 + i * 0.55;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (!using3D && k.cursorActive) {
      drawKitchenKnife(ctx, k.cursorX, k.cursorY, k.knifeAngle, false, k.mode, null);
    }
  }

  function drawKitchenPadPreview() {
    if (!padCtx || !padCanvas || state.tool !== "kitchen") return;
    resizePad();
    const rect = padCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const w = rect.width;
    const h = rect.height;
    const k = state.kitchen;

    padCtx.clearRect(0, 0, w, h);
    padCtx.save();

    // Kitchen counter floor line & pass zone arrow
    padCtx.strokeStyle = "rgba(217, 119, 6, 0.3)";
    padCtx.setLineDash([4, 4]);
    padCtx.beginPath();
    padCtx.moveTo(w - 14, 6);
    padCtx.lineTo(w - 14, h - 6);
    padCtx.stroke();
    padCtx.setLineDash([]);

    padCtx.font = "700 9px Inter, sans-serif";
    padCtx.fillStyle = "#92400e";
    padCtx.textAlign = "right";
    padCtx.fillText("Toss to Friend →", w - 18, 13);

    // Order header inside pad
    if (k.order) {
      padCtx.textAlign = "left";
      padCtx.fillStyle = "#172033";
      const slots = k.order.reqs.map((r, i) => `${k.order.done[i] ? "✓" : ""}${KITCHEN_ING_INFO[r].emoji}`).join(" ");
      padCtx.fillText(`${k.order.icon} ${slots}`, 8, 13);
    }

    // Render live falling items on pad
    for (let i = 0; i < k.items.length; i++) {
      const it = k.items[i];
      const ix = Math.max(10, Math.min(w - 10, it.xNorm * w));
      const iy = Math.max(16, Math.min(h - 10, it.yNorm * h));
      drawKitchenIngredient(padCtx, it.kind, ix, iy, 8, it.rot, it.chopped);
    }

    padCtx.restore();
  }

  // =========================================================
  // WEBSITE GRAVITY FALL PRANK (All DOM elements collapse!)
  // =========================================================
  function collectFallElements() {
    const selectors = [
      ".header .logo",
      ".header h1",
      ".header p",
      ".tabs .tab-button",
      ".tab-content.active .upload-box",
      ".tab-content.active .stat",
      ".tab-content.active .card",
      ".tab-content.active .tool-header",
      ".tab-content.active .calc-card",
      ".tab-content.active .calc-display",
      ".tab-content.active .calc-keypad button",
      ".tab-content.active .converter-box",
      ".tab-content.active .quick-card",
      ".tab-content.active .pdf-upload-box",
      ".tab-content.active .pdf-result-card",
      ".footer"
    ];
    const seen = new Set();
    const list = [];
    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (seen.has(el) || el.closest("#prankPanel") || el.closest("#prankTriggerBtn")) return;
        const r = el.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) {
          seen.add(el);
          list.push({ el, rect: r });
        }
      });
    });
    return list.slice(0, 48);
  }

  function triggerGravityFall(nx, ny, seed) {
    const g = state.gravity;
    const rand = makeRng(seed || Math.floor(Math.random() * 1e9));
    const w = window.innerWidth;
    const h = window.innerHeight;
    const blastX = (nx !== undefined ? nx : 0.5) * w;
    const blastY = (ny !== undefined ? ny : 0.35) * h;

    if (!g.active || g.bodies.length === 0) {
      const items = collectFallElements();
      if (!items.length) return;
      g.bodies = items.map(({ el, rect }) => {
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = cx - blastX;
        const dy = cy - blastY;
        const dist = Math.max(40, Math.hypot(dx, dy));
        const push = Math.min(7.5, 420 / dist);

        const body = {
          el,
          origTransform: el.style.transform,
          origTransition: el.style.transition,
          origPosition: el.style.position,
          origZIndex: el.style.zIndex,
          baseLeft: rect.left,
          baseRight: rect.right,
          baseBottom: rect.bottom,
          dx: 0,
          dy: 0,
          vx: (dx / dist) * push + (rand() - 0.5) * 4.5,
          vy: (dy / dist) * push - (1.5 + rand() * 3.5),
          angle: 0,
          vrot: (rand() - 0.5) * 0.09
        };
        el.style.transition = "none";
        if (!el.style.position) el.style.position = "relative";
        el.style.zIndex = "50";
        return body;
      });
      g.active = true;
    } else {
      // Shockwave bounce if already fallen!
      g.bodies.forEach((b) => {
        const cx = b.baseLeft + (b.baseRight - b.baseLeft) * 0.5 + b.dx;
        const cy = b.baseBottom - 20 + b.dy;
        const dx = cx - blastX;
        const dy = cy - blastY;
        const dist = Math.max(35, Math.hypot(dx, dy));
        const push = Math.min(11, 650 / dist);
        b.vx += (dx / dist) * push + (rand() - 0.5) * 4;
        b.vy -= 6 + rand() * 7;
        b.vrot += (rand() - 0.5) * 0.14;
      });
    }

    g.settling = true;
    document.body.classList.remove("prank-shake");
    void document.body.offsetWidth;
    document.body.classList.add("prank-shake");
    setTimeout(() => document.body.classList.remove("prank-shake"), 280);
    playSound("fall");
    startAnimLoop();
  }

  function updateGravityBodies(w, h) {
    const g = state.gravity;
    if (!g.active || !g.settling || !g.bodies.length) return;

    const floorY = h - 8;
    let movingCount = 0;

    g.bodies.forEach((b) => {
      b.vy += 0.62;
      b.dx += b.vx;
      b.dy += b.vy;
      b.angle += b.vrot;

      if (b.baseBottom + b.dy >= floorY) {
        b.dy = floorY - b.baseBottom;
        if (Math.abs(b.vy) > 1.3) {
          b.vy = -Math.abs(b.vy) * 0.42;
          b.vx *= 0.8;
          b.vrot *= 0.72;
        } else {
          b.vy = 0;
          b.vx *= 0.75;
          b.vrot *= 0.65;
          if (Math.abs(b.vx) < 0.08) b.vx = 0;
          if (Math.abs(b.vrot) < 0.002) b.vrot = 0;
        }
      }

      if (b.baseLeft + b.dx < 6) {
        b.dx = 6 - b.baseLeft;
        b.vx = Math.abs(b.vx) * 0.6;
      } else if (b.baseRight + b.dx > w - 6) {
        b.dx = (w - 6) - b.baseRight;
        b.vx = -Math.abs(b.vx) * 0.6;
      }

      if (b.vy !== 0 || b.vx !== 0 || b.vrot !== 0) {
        movingCount += 1;
      }

      b.el.style.transform = `translate3d(${b.dx.toFixed(1)}px, ${b.dy.toFixed(1)}px, 0) rotate(${b.angle.toFixed(3)}rad)`;
    });

    if (movingCount === 0) {
      g.settling = false;
    }
  }

  function restoreGravityElements() {
    const g = state.gravity;
    if (!g.bodies.length) return;
    const bodies = g.bodies.slice();
    g.active = false;
    g.settling = false;
    g.bodies = [];

    bodies.forEach((b) => {
      b.el.style.transition = "transform 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)";
      b.el.style.transform = b.origTransform || "";
      setTimeout(() => {
        b.el.style.transition = b.origTransition || "";
        b.el.style.position = b.origPosition || "";
        b.el.style.zIndex = b.origZIndex || "";
      }, 680);
    });
  }

  // =========================================================
  // STICKER CHOP / STAMP PRANK (Default GOOD JOB + Custom Upload)
  // =========================================================
  function getStickerImage(imgData) {
    if (!imgData) return null;
    let img = state.sticker.imgCache.get(imgData);
    if (!img) {
      img = new Image();
      img.src = imgData;
      state.sticker.imgCache.set(imgData, img);
    }
    return img;
  }

  function drawGoodJobSticker(ctx, x, y, size, angle) {
    const r = size * 0.48;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Die-cut white sticker backing with shadow
    ctx.shadowColor = "rgba(15, 23, 42, 0.24)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    const spikes = 16;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? r * 1.1 : r * 0.96;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Vibrant gold/amber medal gradient fill
    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    grad.addColorStop(0, "#fde047");
    grad.addColorStop(0.55, "#f59e0b");
    grad.addColorStop(1, "#ea580c");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();

    // Crisp inner dashed stamp ring
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = Math.max(1.5, size * 0.02);
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.77, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Thumbs-up + Stars + "GOOD JOB!"
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${Math.round(size * 0.28)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.fillText("👍", 0, -r * 0.22);

    ctx.font = `900 ${Math.round(size * 0.16)}px Inter, Arial, sans-serif`;
    ctx.lineWidth = Math.max(2, size * 0.03);
    ctx.strokeStyle = "#7c2d12";
    ctx.strokeText("GOOD JOB!", 0, r * 0.28);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("GOOD JOB!", 0, r * 0.28);

    // Tiny sparkle stars
    ctx.fillStyle = "#fef9c3";
    ctx.font = `${Math.round(size * 0.11)}px sans-serif`;
    ctx.fillText("★", -r * 0.44, -r * 0.26);
    ctx.fillText("★", r * 0.44, -r * 0.26);

    ctx.restore();
  }

  function drawStickerStamp(ctx, x, y, size, angle, imgData) {
    if (!imgData) {
      drawGoodJobSticker(ctx, x, y, size, angle);
      return;
    }
    const img = getStickerImage(imgData);
    if (!img || !img.complete || !img.naturalWidth) {
      drawGoodJobSticker(ctx, x, y, size, angle);
      return;
    }

    const ratio = img.naturalWidth / img.naturalHeight;
    let dw = size;
    let dh = size;
    if (ratio > 1) dh = size / ratio;
    else dw = size * ratio;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Die-cut white sticker card backing + shadow
    const pad = Math.max(5, size * 0.06);
    const rx = -dw * 0.5 - pad;
    const ry = -dh * 0.5 - pad;
    const rw = dw + pad * 2;
    const rh = dh + pad * 2;
    const rad = Math.min(14, size * 0.12);

    ctx.shadowColor = "rgba(15, 23, 42, 0.24)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(rx + rad, ry);
    ctx.lineTo(rx + rw - rad, ry);
    ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
    ctx.lineTo(rx + rw, ry + rh - rad);
    ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
    ctx.lineTo(rx + rad, ry + rh);
    ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
    ctx.lineTo(rx, ry + rad);
    ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.restore();
  }

  function applyStickerChopEffect(nx, ny, size, angle, imgData) {
    resizeOverlay();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const x = nx * w;
    const y = ny * h;
    const finalSize = size || 126;
    const finalAngle = angle !== undefined ? angle : (Math.random() - 0.5) * 0.44;

    if (imgData) {
      const img = getStickerImage(imgData);
      if (img && !img.complete) {
        img.onload = () => {
          state.sticker.chops.push({
            x,
            y,
            size: finalSize,
            angle: finalAngle,
            imgData,
            frame: 0,
            stamped: false
          });
          startAnimLoop();
        };
        return;
      }
    }

    state.sticker.chops.push({
      x,
      y,
      size: finalSize,
      angle: finalAngle,
      imgData: imgData || null,
      frame: 0,
      stamped: false
    });
    startAnimLoop();
  }

  function updateAndDrawStickerChops(ctx) {
    const chops = state.sticker.chops;
    for (let i = chops.length - 1; i >= 0; i--) {
      const ch = chops[i];
      ch.frame += 1;

      if (ch.frame <= 7) {
        // Slamming down from above!
        const t = ch.frame / 7;
        const ease = t * t * t;
        const scale = 2.6 - ease * 1.7; // 2.6 -> 0.9
        const liftY = (1 - ease) * -90;
        const tilt = ch.angle * ease + (1 - ease) * -0.45;
        ctx.save();
        ctx.globalAlpha = 0.35 + ease * 0.65;
        ctx.translate(ch.x, ch.y + liftY);
        ctx.scale(scale, scale);
        drawStickerStamp(ctx, 0, 0, ch.size, tilt, ch.imgData);
        ctx.restore();
      } else {
        if (!ch.stamped) {
          ch.stamped = true;
          // Stamp permanently onto decalCtx on chop impact!
          drawStickerStamp(decalCtx, ch.x, ch.y, ch.size, ch.angle, ch.imgData);
          state.flashes.push({ x: ch.x, y: ch.y, r: ch.size * 0.25, maxR: ch.size * 1.05, alpha: 0.9 });
          for (let s = 0; s < 14; s++) {
            const ang = (s / 14) * Math.PI * 2 + Math.random() * 0.3;
            const spd = 3.5 + Math.random() * 6.5;
            state.particles.push({
              x: ch.x,
              y: ch.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 1.5,
              size: 2.5 + Math.random() * 2.5,
              alpha: 0.98,
              kind: "spark"
            });
          }
          document.body.classList.remove("prank-shake");
          void document.body.offsetWidth;
          document.body.classList.add("prank-shake");
          setTimeout(() => document.body.classList.remove("prank-shake"), 220);
          playSound("chop");
        }

        // Brief squash-recoil pop after landing
        const post = ch.frame - 7;
        if (post <= 8) {
          const bounce = 1 + Math.sin((post / 8) * Math.PI) * 0.14;
          ctx.save();
          ctx.translate(ch.x, ch.y);
          ctx.scale(bounce, 2 - bounce);
          drawStickerStamp(ctx, 0, 0, ch.size, ch.angle, ch.imgData);
          ctx.restore();
        } else {
          chops.splice(i, 1);
        }
      }
    }
  }

  function clearScreenEffects() {
    resizeOverlay();
    decalCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    state.particles = [];
    state.drips = [];
    state.flashes = [];
    state.stickmen = [];
    state.archery.arrows = [];
    state.archery.stuckArrows = [];
    state.archery.popups = [];
    state.archery.banner = null;
    state.archery.myHp = 100;
    state.archery.dummyHp = 100;
    state.catcher.ball = null;
    state.catcher.held = false;
    state.catcher.rally = 0;
    state.kitchen.items = [];
    state.kitchen.heldId = null;
    state.kitchen.knifeTrail = [];
    state.kitchen.slashLines = [];
    state.kitchen.serveBanner = null;
    if (state.kitchen.active) {
      pickNextKitchenOrder();
      updateKitchenUI();
      if (state.tool === "kitchen") drawKitchenPadPreview();
    }
    state.sticker.chops = [];
    restoreGravityElements();
    updateArcheryUI();
    updateCatcherUI();
    updateKitchenUI();
    overlayCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (padCtx && padCanvas) {
      const rect = padCanvas.getBoundingClientRect();
      padCtx.clearRect(0, 0, rect.width || 276, rect.height || 168);
    }
    if (state.tool === "archery") drawArcheryPadPreview();
  }

  function renderFrameOnce() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    overlayCtx.clearRect(0, 0, w, h);
    overlayCtx.drawImage(decalCanvas, 0, 0, w, h);
  }

  function hasActiveAnimations() {
    const archeryBusy =
      state.archery.active ||
      state.archery.arrows.length > 0 ||
      state.archery.stuckArrows.length > 0 ||
      state.archery.popups.length > 0 ||
      !!state.archery.banner;

    const catcherBusy = state.catcher.active || !!state.catcher.ball;
    const kitchenIdle3D = state.kitchen.active && (
      kitchen3D && kitchen3D.initialized && kitchen3D.active
        ? (typeof kitchen3D.isIdle === "function" ? kitchen3D.isIdle(state.kitchen.items) : false)
        : state.kitchen.items.every((it) => !it.plating && !it.held && !it.thrownByMe && !it.fromFriend && Math.abs(it.vxNorm || 0) < 0.0005 && Math.abs(it.vyNorm || 0) < 0.0005)
    );
    const kitchenBusy = state.kitchen.active && (
      !kitchenIdle3D ||
      state.kitchen.knifeTrail.length > 0 ||
      state.kitchen.slashLines.length > 0 ||
      !!state.kitchen.serveBanner ||
      state.kitchen.heldId !== null
    );
    const gravityBusy = state.gravity.active && state.gravity.settling;
    const stickerBusy = state.sticker.chops.length > 0;
    return !!(
      state.particles.length ||
      state.drips.length ||
      state.flashes.length ||
      state.stickmen.length ||
      archeryBusy ||
      catcherBusy ||
      kitchenBusy ||
      gravityBusy ||
      stickerBusy
    );
  }

  function stopAnimLoop() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.animating = false;
  }

  function startAnimLoop() {
    if (document.hidden) return;
    if (kitchen3D && kitchen3D.initialized && kitchen3D.active && typeof kitchen3D.wakeRender === "function") {
      kitchen3D.wakeRender(10);
    }
    if (state.animating) return;
    state.animating = true;

    function tick() {
      state.rafId = null;
      if (document.hidden) {
        state.animating = false;
        return;
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      overlayCtx.clearRect(0, 0, w, h);
      overlayCtx.drawImage(decalCanvas, 0, 0, w, h);

      // Impact flashes
      for (let i = state.flashes.length - 1; i >= 0; i--) {
        const f = state.flashes[i];
        f.r += (f.maxR - f.r) * 0.28;
        f.alpha -= 0.08;
        if (f.alpha <= 0.02) {
          state.flashes.splice(i, 1);
          continue;
        }
        overlayCtx.save();
        overlayCtx.strokeStyle = `rgba(255, 255, 255, ${f.alpha})`;
        overlayCtx.lineWidth = 3;
        overlayCtx.beginPath();
        overlayCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        overlayCtx.stroke();
        overlayCtx.restore();
      }

      // Gravity paint drips (permanently stamped onto decalCanvas as they slide)
      for (let i = state.drips.length - 1; i >= 0; i--) {
        const d = state.drips[i];
        const nextY = d.y + d.vy;
        decalCtx.save();
        decalCtx.strokeStyle = d.color;
        decalCtx.lineWidth = d.width;
        decalCtx.lineCap = "round";
        decalCtx.beginPath();
        decalCtx.moveTo(d.x, d.y);
        decalCtx.lineTo(d.x, nextY);
        decalCtx.stroke();

        // Subtle wet highlight along the drip bead
        decalCtx.strokeStyle = "rgba(255, 255, 255, 0.35)";
        decalCtx.lineWidth = Math.max(0.8, d.width * 0.25);
        decalCtx.beginPath();
        decalCtx.moveTo(d.x - d.width * 0.18, d.y);
        decalCtx.lineTo(d.x - d.width * 0.18, nextY);
        decalCtx.stroke();
        decalCtx.restore();

        d.y = nextY;
        d.life -= 1;
        d.width = Math.max(1.4, d.width * 0.993);
        if (d.life <= 0 || d.y > h) {
          // Bulbous teardrop bead at bottom of finished drip
          decalCtx.save();
          decalCtx.fillStyle = d.color;
          decalCtx.beginPath();
          decalCtx.arc(d.x, Math.min(d.y, h - 4), Math.max(2.2, d.width * 0.85), 0, Math.PI * 2);
          decalCtx.fill();
          decalCtx.fillStyle = "rgba(255, 255, 255, 0.45)";
          decalCtx.beginPath();
          decalCtx.arc(d.x - d.width * 0.2, Math.min(d.y, h - 4) - d.width * 0.2, Math.max(0.8, d.width * 0.25), 0, Math.PI * 2);
          decalCtx.fill();
          decalCtx.restore();
          state.drips.splice(i, 1);
        }
      }

      // Flying glass shards, paint splash droplets, paper shreds & sparks
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        if (p.kind === "paperShred") {
          p.flutterPhase += 0.22;
          p.vx *= 0.96;
          p.x += p.vx + Math.sin(p.flutterPhase) * p.flutterAmp;
          p.y += p.vy;
          p.vy = Math.min(2.6, p.vy + 0.085);
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.kind === "shard" ? 0.35 : p.kind === "paint" ? 0.28 : p.kind === "confetti" ? 0.22 : 0.14;
          if (p.kind === "confetti") p.vx *= 0.985;
        }
        if (p.kind === "paint") {
          p.vx *= 0.92;
          p.life -= 1;
          if (p.life <= 0 || p.y > h) {
            // Stamp final splat droplet onto the glass
            decalCtx.save();
            decalCtx.fillStyle = p.color;
            decalCtx.beginPath();
            decalCtx.arc(p.x, Math.min(p.y, h - 2), p.size * 0.95, 0, Math.PI * 2);
            decalCtx.fill();
            decalCtx.fillStyle = "rgba(255, 255, 255, 0.42)";
            decalCtx.beginPath();
            decalCtx.arc(p.x - p.size * 0.25, Math.min(p.y, h - 2) - p.size * 0.25, Math.max(0.7, p.size * 0.24), 0, Math.PI * 2);
            decalCtx.fill();
            decalCtx.restore();
            state.particles.splice(i, 1);
            continue;
          }
        } else {
          p.alpha -= p.kind === "shard" ? 0.022 : p.kind === "confetti" ? 0.011 : p.kind === "paperShred" ? 0.015 : p.kind === "kitchenSplash" ? 0.045 : 0.06;
          if (p.alpha <= 0.02 || p.y > h + 30) {
            state.particles.splice(i, 1);
            continue;
          }
        }

        overlayCtx.save();
        if (p.kind === "shard") {
          p.rot += p.vrot;
          const glint = 0.5 + 0.5 * Math.abs(Math.sin(p.rot * 2));
          overlayCtx.translate(p.x, p.y);
          overlayCtx.rotate(p.rot);
          overlayCtx.fillStyle = `rgba(226, 242, 255, ${p.alpha * (0.35 + glint * 0.45)})`;
          overlayCtx.strokeStyle = `rgba(15, 23, 42, ${p.alpha * 0.55})`;
          overlayCtx.lineWidth = 1;
          overlayCtx.beginPath();
          overlayCtx.moveTo(-p.size * 0.55, -p.size * 0.25);
          overlayCtx.lineTo(p.size * 0.65, -p.size * 0.1 * (p.skew || 0.5));
          overlayCtx.lineTo(p.size * 0.15, p.size * 0.55);
          overlayCtx.lineTo(-p.size * 0.35, p.size * 0.25);
          overlayCtx.closePath();
          overlayCtx.fill();
          overlayCtx.stroke();

          // Bright specular glass edge
          overlayCtx.strokeStyle = `rgba(255, 255, 255, ${p.alpha * 0.92})`;
          overlayCtx.lineWidth = 1.1;
          overlayCtx.beginPath();
          overlayCtx.moveTo(-p.size * 0.55, -p.size * 0.25);
          overlayCtx.lineTo(p.size * 0.65, -p.size * 0.1 * (p.skew || 0.5));
          overlayCtx.stroke();
        } else if (p.kind === "kitchenSplash") {
          overlayCtx.fillStyle = p.color;
          overlayCtx.globalAlpha = Math.max(0, p.alpha);
          overlayCtx.beginPath();
          overlayCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          overlayCtx.fill();
        } else if (p.kind === "paint") {
          overlayCtx.fillStyle = p.color;
          overlayCtx.beginPath();
          overlayCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          overlayCtx.fill();
        } else if (p.kind === "paperShred") {
          p.rot += p.vrot;
          overlayCtx.translate(p.x, p.y);
          overlayCtx.rotate(p.rot);
          overlayCtx.globalAlpha = Math.max(0, p.alpha);
          overlayCtx.fillStyle = p.color;
          overlayCtx.strokeStyle = "rgba(148, 163, 184, 0.55)";
          overlayCtx.lineWidth = 0.65;
          const sw = p.size;
          const sh = p.size * (p.aspect || 0.65);
          overlayCtx.beginPath();
          overlayCtx.moveTo(-sw * 0.5, -sh * 0.4);
          overlayCtx.lineTo(sw * 0.45, -sh * 0.55);
          overlayCtx.lineTo(sw * 0.55, sh * 0.35);
          overlayCtx.lineTo(-sw * 0.25, sh * 0.5);
          overlayCtx.closePath();
          overlayCtx.fill();
          overlayCtx.stroke();
        } else if (p.kind === "confetti") {
          p.rot += p.vrot;
          overlayCtx.translate(p.x, p.y);
          overlayCtx.rotate(p.rot);
          overlayCtx.fillStyle = p.color;
          overlayCtx.globalAlpha = Math.max(0, p.alpha);
          overlayCtx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
        } else {
          overlayCtx.fillStyle = `rgba(255, 190, 90, ${p.alpha})`;
          overlayCtx.beginPath();
          overlayCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          overlayCtx.fill();
        }
        overlayCtx.restore();
      }

      // Autonomous desktop stickmen
      for (let i = 0; i < state.stickmen.length; i++) {
        const sm = state.stickmen[i];
        updateStickman(sm, w, h);
        drawStickman(overlayCtx, sm);
      }

      // Cross-screen Archery duel
      updateArchery(w, h);
      renderArchery(overlayCtx, w, h);
      if (state.tool === "archery" && !panel.hidden && (state.archery.drawing || state.archery.moveDir !== 0)) {
        drawArcheryPadPreview();
      }

      // Cross-screen Ball Catcher
      updateCatcher(w, h);
      drawCatcher(overlayCtx, w, h);
      if (state.tool === "catcher" && !panel.hidden && state.catcher.ball) {
        drawCatcherPadPreview();
      }

      // Chaotic Kitchen mini-game
      updateKitchen(w, h);
      drawKitchen(overlayCtx, w, h);
      if (state.tool === "kitchen" && !panel.hidden) {
        drawKitchenPadPreview();
      }

      // Website Gravity Fall physics
      updateGravityBodies(w, h);

      // Sticker Chop animation
      updateAndDrawStickerChops(overlayCtx);

      if (hasActiveAnimations()) {
        state.rafId = requestAnimationFrame(tick);
      } else {
        state.animating = false;
        state.rafId = null;
      }
    }

    state.rafId = requestAnimationFrame(tick);
  }

  // Render preview on mini-controller pad
  function drawPreviewOnPad(msg) {
    if (!padCtx || !padCanvas) return;
    resizePad();
    const rect = padCanvas.getBoundingClientRect();
    const w = rect.width || 276;
    const h = rect.height || 168;

    if (msg.t === "smash") {
      drawSmashOn(padCtx, msg.x * w, msg.y * h, 0.28, msg.seed);
    } else if (msg.t === "paint") {
      drawPaintOn(padCtx, msg.x * w, msg.y * h, msg.color, (msg.size || 34) * 0.28, msg.seed);
    } else if (msg.t === "scratch") {
      drawScratchOn(padCtx, msg.x1 * w, msg.y1 * h, msg.x2 * w, msg.y2 * h, 0.42, msg.seed);
    } else if (msg.t === "stickman") {
      padCtx.save();
      padCtx.strokeStyle = "#172033";
      padCtx.lineWidth = 1.6;
      padCtx.lineCap = "round";
      const sx = msg.x * w;
      const sy = msg.y * h;
      padCtx.beginPath();
      padCtx.arc(sx, sy - 11, 2.8, 0, Math.PI * 2);
      padCtx.moveTo(sx, sy - 8);
      padCtx.lineTo(sx, sy - 2);
      padCtx.moveTo(sx - 4, sy - 6);
      padCtx.lineTo(sx + 4, sy - 6);
      padCtx.moveTo(sx, sy - 2);
      padCtx.lineTo(sx - 3, sy + 4);
      padCtx.moveTo(sx, sy - 2);
      padCtx.lineTo(sx + 3, sy + 4);
      padCtx.stroke();
      padCtx.restore();
    } else if (msg.t === "fall") {
      padCtx.save();
      padCtx.fillStyle = "#ef4444";
      padCtx.beginPath();
      padCtx.arc(msg.x * w, msg.y * h, 6, 0, Math.PI * 2);
      padCtx.fill();
      padCtx.font = "700 10px Inter, sans-serif";
      padCtx.fillStyle = "#172033";
      padCtx.textAlign = "center";
      padCtx.fillText("🍂 Gravity Dropped!", w * 0.5, h * 0.5);
      padCtx.restore();
    } else if (msg.t === "sticker") {
      drawStickerStamp(padCtx, msg.x * w, msg.y * h, 30, msg.angle || 0, msg.imgData);
    } else if (msg.t === "clear") {
      padCtx.clearRect(0, 0, w, h);
    }
  }

  // WebSocket (MQTT over WSS) + BroadcastChannel bidirectional pairing
  const LOBBY_TOPIC = "qvf/screen-prank/v1/_lobby";

  function topicFor(code) {
    return `qvf/screen-prank/v1/${code}`;
  }

  let lastLobbySignature = "__init__";
  function renderLobbyList() {
    const entries = [];
    state.onlineUsers.forEach((info) => {
      if (info.homeCode && info.homeCode !== state.homeCode) {
        entries.push(info);
      }
    });
    entries.sort((a, b) => a.homeCode.localeCompare(b.homeCode));

    if (lobbyCountEl) {
      const cntStr = String(entries.length);
      if (lobbyCountEl.textContent !== cntStr) lobbyCountEl.textContent = cntStr;
      lobbyCountEl.hidden = entries.length === 0;
    }

    if (!lobbyList || (lobbyPanel && lobbyPanel.hidden)) return;
    const sig = state.targetCode + "|" + entries.map((u) => `${u.homeCode}:${u.targetCode ? 1 : 0}`).join(",");
    if (sig === lastLobbySignature) return;
    lastLobbySignature = sig;
    lobbyList.innerHTML = "";

    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "prank-lobby-empty";
      empty.textContent = "No other open IDs found yet — open another tab or share 🔗";
      lobbyList.appendChild(empty);
      return;
    }

    entries.forEach((user) => {
      const isLinked = state.targetCode === user.homeCode;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "prank-lobby-item" + (isLinked ? " is-linked" : "");

      const left = document.createElement("span");
      left.className = "prank-lobby-item-left";
      const dot = document.createElement("span");
      dot.className = "prank-dot live";
      const idSpan = document.createElement("span");
      idSpan.className = "prank-lobby-id";
      idSpan.textContent = user.homeCode;
      left.appendChild(dot);
      left.appendChild(idSpan);

      const tag = document.createElement("span");
      tag.className = "prank-lobby-tag";
      tag.textContent = isLinked ? "Connected" : user.targetCode ? "Busy • Connect" : "Open • Connect";

      btn.appendChild(left);
      btn.appendChild(tag);
      btn.addEventListener("click", () => {
        setTargetCode(user.homeCode);
        if (lobbyPanel) lobbyPanel.hidden = true;
        if (lobbyBtn) lobbyBtn.classList.remove("active");
      });
      lobbyList.appendChild(btn);
    });
  }

  function publishLobby(payload) {
    if (!state.homeCode) return;
    const msg = Object.assign({}, payload, {
      id: clientId,
      from: state.homeCode,
      target: state.targetCode || "",
      mid: clientId + "_l_" + Math.random().toString(36).slice(2, 9)
    });
    const serialized = JSON.stringify(msg);
    if (state.lobbyBc) {
      try { state.lobbyBc.postMessage(serialized); } catch (_) { }
    }
    if (state.mqttClient && state.connected) {
      try { state.mqttClient.publish(LOBBY_TOPIC, serialized, { qos: 0 }); } catch (_) { }
    }
  }

  function updateStatusUI() {
    const peerCount = state.peers.size;
    const isPaired = state.connected && state.targetCode.length === 4 && peerCount > 0;
    triggerBtn.classList.toggle("is-connected", state.connected);
    triggerBtn.classList.toggle("is-connecting", state.connecting);

    if (statusDot) {
      statusDot.className = "prank-dot" + (state.connected ? " live" : state.connecting ? " connecting" : "");
    }

    if (myIdBadge) {
      myIdBadge.textContent = state.homeCode;
    }

    if (triggerCode) {
      triggerCode.textContent = isPaired ? `${state.homeCode} ↔ ${state.targetCode}` : state.homeCode;
      triggerCode.hidden = !state.homeCode;
    }

    if (state.connecting) {
      statusText.textContent = "Connecting...";
      statusText.className = "prank-status-pill connecting";
      connectBtn.textContent = state.targetCode ? "Unlink" : "Cancel";
    } else if (isPaired) {
      statusText.textContent = `Live ↔ ${state.targetCode}`;
      statusText.className = "prank-status-pill live";
      connectBtn.textContent = "Unlink";
    } else if (state.connected && state.targetCode.length === 4) {
      statusText.textContent = `Linking ${state.targetCode}...`;
      statusText.className = "prank-status-pill connecting";
      connectBtn.textContent = "Unlink";
    } else if (state.connected) {
      statusText.textContent = "Ready • Share My ID";
      statusText.className = "prank-status-pill live";
      connectBtn.textContent = "Link";
    } else {
      statusText.textContent = "Offline";
      statusText.className = "prank-status-pill";
      connectBtn.textContent = "Link";
    }
  }

  function subscribeCode(code) {
    if (!code || code.length !== 4) return;
    if (state.mqttClient && state.connected) {
      try {
        state.mqttClient.subscribe(topicFor(code), { qos: 0 });
      } catch (_) { }
    }
  }

  function unsubscribeCode(code) {
    if (!code || code.length !== 4 || code === state.homeCode) return;
    if (state.mqttClient && state.connected) {
      try {
        state.mqttClient.unsubscribe(topicFor(code));
      } catch (_) { }
    }
  }

  function setTargetCode(rawCode, opts = {}) {
    const next = normalizeRoomCode(rawCode);
    if (next.length !== 4 || next === state.homeCode) return false;
    if (next === state.targetCode) return true;

    const prev = state.targetCode;
    if (prev && prev !== state.homeCode) {
      unsubscribeCode(prev);
      if (state.targetBc) {
        try { state.targetBc.close(); } catch (_) { }
        state.targetBc = null;
      }
    }

    state.targetCode = next;
    if (roomInput.value !== next) {
      roomInput.value = next;
    }

    try {
      state.targetBc = new BroadcastChannel(`qvf-screen-prank-${next}`);
      state.targetBc.onmessage = (ev) => handleIncoming(ev.data);
    } catch (_) { }

    subscribeCode(next);
    if (state.archery.active) {
      state.archery.myX = getDefaultArcherX();
      state.archery.aimAngle = state.archery.myX > 0.5 ? -(Math.PI - 0.45) : -0.45;
      updateArcheryUI();
      if (state.tool === "archery") drawArcheryPadPreview();
    }
    updateStatusUI();
    renderLobbyList();

    if (opts.notify !== false && state.connected) {
      publishMessage({ t: "hello" }, next);
      publishLobby({ t: "lobby_ping" });
      if (state.archery.active) syncArcherState();
    }
    return true;
  }

  function clearTargetCode() {
    if (state.connected && state.targetCode) {
      publishMessage({ t: "bye" }, state.targetCode);
    }
    const prev = state.targetCode;
    state.targetCode = "";
    roomInput.value = "";
    state.peers.clear();
    if (prev && prev !== state.homeCode) {
      unsubscribeCode(prev);
    }
    if (state.targetBc) {
      try { state.targetBc.close(); } catch (_) { }
      state.targetBc = null;
    }
    updateStatusUI();
    renderLobbyList();
    if (state.connected) publishLobby({ t: "lobby_ping" });
  }

  function handleIncoming(raw) {
    let msg;
    try {
      msg = typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (_) {
      return;
    }
    if (!msg || !msg.t || msg.id === clientId) return;
    if (msg.mid) {
      if (state.seenMsgIds.has(msg.mid)) return;
      state.seenMsgIds.add(msg.mid);
      if (state.seenMsgIds.size > 400) {
        const first = state.seenMsgIds.values().next().value;
        state.seenMsgIds.delete(first);
      }
    }

    const peerHome = normalizeRoomCode(msg.from);
    if (peerHome.length === 4 && peerHome !== state.homeCode) {
      state.knownHomeCodes.add(peerHome);
    }

    if (msg.t === "lobby_ping") {
      if (peerHome.length === 4 && peerHome !== state.homeCode) {
        state.onlineUsers.set(peerHome, {
          id: msg.id,
          homeCode: peerHome,
          targetCode: normalizeRoomCode(msg.target),
          ts: Date.now()
        });
        renderLobbyList();
      }
      return;
    }

    if (msg.t === "lobby_query") {
      if (peerHome.length === 4 && peerHome !== state.homeCode) {
        state.onlineUsers.set(peerHome, {
          id: msg.id,
          homeCode: peerHome,
          targetCode: normalizeRoomCode(msg.target),
          ts: Date.now()
        });
        renderLobbyList();
      }
      const now = Date.now();
      if (now - state.lastLobbyReply > 1200) {
        state.lastLobbyReply = now;
        publishLobby({ t: "lobby_ping" });
      }
      return;
    }

    if (msg.t === "lobby_bye") {
      if (peerHome.length === 4) {
        state.onlineUsers.delete(peerHome);
        renderLobbyList();
      }
      return;
    }

    if (msg.t === "hello") {
      const wasUnknown = !state.peers.has(msg.id);
      state.peers.set(msg.id, { ts: Date.now(), homeCode: peerHome });

      // Bidirectional auto-pair: once a friend connects to us, auto-link back to them
      if (peerHome.length === 4 && peerHome !== state.homeCode && !state.targetCode) {
        setTargetCode(peerHome, { notify: false });
      }

      updateStatusUI();
      if (wasUnknown && state.connected) {
        const replyTo = peerHome.length === 4 ? peerHome : state.targetCode || state.homeCode;
        publishMessage({ t: "hello" }, replyTo);
      }
      return;
    }

    if (msg.t === "bye") {
      state.peers.delete(msg.id);
      updateStatusUI();
      return;
    }

    // Filter: apply if addressed to our homeCode, OR sent to an unowned shared room code
    const isForMe =
      !msg.to ||
      msg.to === state.homeCode ||
      (state.targetCode && msg.to === state.targetCode && !state.knownHomeCodes.has(state.targetCode));
    if (!isForMe) return;

    // If friend attacked us before hello completed, auto-pair back so we can immediately hit back!
    if (peerHome.length === 4 && peerHome !== state.homeCode && !state.targetCode) {
      setTargetCode(peerHome, { notify: true });
    }

    if (msg.t === "smash") applySmashEffect(msg.x, msg.y, msg.seed);
    else if (msg.t === "paint") applyPaintEffect(msg.x, msg.y, msg.color, msg.size, msg.seed);
    else if (msg.t === "scratch") applyScratchEffect(msg.x1, msg.y1, msg.x2, msg.y2, msg.seed);
    else if (msg.t === "stickman") spawnStickman(msg.x, msg.y, msg.seed);
    else if (msg.t === "fall") triggerGravityFall(msg.x, msg.y, msg.seed);
    else if (msg.t === "sticker") applyStickerChopEffect(msg.x, msg.y, msg.size, msg.angle, msg.imgData);
    else if (msg.t === "arrow") spawnIncomingArrow(msg);
    else if (msg.t === "catcher_start") {
      state.catcher.role = "catcher";
      state.catcher.active = true;
      state.catcher.ball = null;
      state.kitchen.active = false;
      state.kitchen.items = [];
      setKitchen3DActive(false);
      updateCatcherUI();
      startAnimLoop();
      if (state.tool === "catcher") drawCatcherPadPreview();
    } else if (msg.t === "catcher_ball") spawnIncomingBall(msg);
    else if (msg.t === "catcher_caught") {
      state.catcher.rally = msg.rally || (state.catcher.rally + 1);
      playSound("catch");
      addArcheryPopup(window.innerWidth * 0.5, 80, `🥅 Friend Caught! Rally x${state.catcher.rally}`, "#16a34a");
      if (state.catcher.role === "thrower" && !state.catcher.ball) {
        spawnReadyBall(0.28, 0.55);
      }
      updateCatcherUI();
      startAnimLoop();
    } else if (msg.t === "catcher_miss") {
      state.catcher.rally = 0;
      state.catcher.misses += 1;
      addArcheryPopup(window.innerWidth * 0.5, 80, "💨 Friend Missed!", "#f97316");
      if (state.catcher.role === "thrower" && !state.catcher.ball) {
        spawnReadyBall(0.28, 0.55);
      }
      updateCatcherUI();
      startAnimLoop();
    } else if (msg.t === "kitchen_start") {
      state.kitchen.active = true;
      state.catcher.active = false;
      state.catcher.ball = null;
      state.catcher.net.nodes = null;
      state.archery.active = false;
      setKitchen3DActive(true);
      if (!state.kitchen.order) pickNextKitchenOrder();
      else {
        if (state.kitchen.items.filter((it) => !it.plating).length === 0) spawnKitchenBatchForOrder(false);
        syncKitchenOrder();
      }
      updateKitchenUI();
      startAnimLoop();
      if (state.tool === "kitchen") drawKitchenPadPreview();
    } else if (msg.t === "kitchen_order") {
      state.kitchen.friendOrder = {
        name: msg.name,
        icon: msg.icon || "🍽️",
        needed: Array.isArray(msg.needed) ? msg.needed : [],
        missingFromFriend: Array.isArray(msg.missingFromFriend) ? msg.missingFromFriend : [],
        total: msg.total || 3,
        doneCount: msg.doneCount || 0
      };
      // Ensure untouched non-needed items in my current 4 include what friend actually needs
      const wantFromMe = state.kitchen.friendOrder.missingFromFriend.filter((g) => !isIngredientNeededForMe(g));
      if (wantFromMe.length && state.kitchen.items.length) {
        let wIdx = 0;
        for (let i = 0; i < state.kitchen.items.length && wIdx < wantFromMe.length; i++) {
          const it = state.kitchen.items[i];
          if (!it.chopped && !it.plating && !it.fromFriend && !isIngredientNeededForMe(it.kind) && wantFromMe.indexOf(it.kind) === -1) {
            it.kind = wantFromMe[wIdx++];
          }
        }
      }
      startAnimLoop();
    } else if (msg.t === "kitchen_toss") {
      spawnIncomingKitchenToss(msg);
    } else if (msg.t === "kitchen_served") {
      addArcheryPopup(window.innerWidth * 0.5, 84, `🎉 Friend's Kitchen served ${msg.icon || "🍽️"} ${msg.name || "Dish"}!`, "#16a34a");
      playSound("serve");
      startAnimLoop();
    }
    else if (msg.t === "archer_state") {
      state.archery.friendX = typeof msg.xNorm === "number" ? msg.xNorm : state.archery.friendX;
      state.archery.friendHp = typeof msg.hp === "number" ? msg.hp : state.archery.friendHp;
      state.archery.friendActive = !!msg.active;
      if (msg.active) {
        state.catcher.active = false;
        state.catcher.ball = null;
        state.catcher.held = false;
        state.catcher.net.nodes = null;
        state.kitchen.active = false;
        state.kitchen.items = [];
        setKitchen3DActive(false);
      }
      if (msg.active && !state.archery.active) {
        state.archery.active = true;
        state.archery.myX = getDefaultArcherX();
        startAnimLoop();
      }
      updateArcheryUI();
      if (state.tool === "archery") drawArcheryPadPreview();
    } else if (msg.t === "archer_hit") {
      state.archery.friendHp = typeof msg.hp === "number" ? msg.hp : state.archery.friendHp;
      state.archery.score += 1;
      playSound("arrow_hit");
      if (msg.ko) {
        triggerArcheryResult("win");
      } else {
        addArcheryPopup(window.innerWidth * 0.5, 80, "🎯 Direct Hit!", "#16a34a");
      }
      updateArcheryUI();
      if (state.tool === "archery") drawArcheryPadPreview();
      startAnimLoop();
    } else if (msg.t === "clear") clearScreenEffects();
  }

  function publishMessage(payload, overrideTarget) {
    const dest = overrideTarget || state.targetCode || state.homeCode;
    if (!dest || dest.length !== 4) return;
    const msg = Object.assign({}, payload, {
      id: clientId,
      from: state.homeCode,
      to: dest,
      mid: clientId + "_" + Math.random().toString(36).slice(2, 9)
    });
    const serialized = JSON.stringify(msg);

    if (state.homeBc && dest === state.homeCode) {
      try { state.homeBc.postMessage(serialized); } catch (_) { }
    } else if (state.targetBc && dest === state.targetCode) {
      try { state.targetBc.postMessage(serialized); } catch (_) { }
    } else {
      try {
        const tmpBc = new BroadcastChannel(`qvf-screen-prank-${dest}`);
        tmpBc.postMessage(serialized);
        tmpBc.close();
      } catch (_) { }
    }

    if (state.mqttClient && state.connected) {
      try {
        state.mqttClient.publish(topicFor(dest), serialized, { qos: 0 });
      } catch (_) { }
    }
  }

  function disconnectSocket() {
    if (state.connected) {
      publishLobby({ t: "lobby_bye" });
      if (state.targetCode) publishMessage({ t: "bye" }, state.targetCode);
    }
    clearInterval(state.heartbeatTimer);
    clearInterval(state.presenceTimer);
    clearTimeout(state.fallbackTimer);
    state.heartbeatTimer = null;
    state.presenceTimer = null;
    state.fallbackTimer = null;

    if (state.mqttClient) {
      try { state.mqttClient.end(true); } catch (_) { }
      state.mqttClient = null;
    }
    if (state.homeBc) {
      try { state.homeBc.close(); } catch (_) { }
      state.homeBc = null;
    }
    if (state.targetBc) {
      try { state.targetBc.close(); } catch (_) { }
      state.targetBc = null;
    }
    if (state.lobbyBc) {
      try { state.lobbyBc.close(); } catch (_) { }
      state.lobbyBc = null;
    }
    state.connected = false;
    state.connecting = false;
    state.peers.clear();
    state.onlineUsers.clear();
    lastLobbySignature = "__init__";
    renderLobbyList();
    updateStatusUI();
  }

  function connectMqttBroker(idx) {
    if (typeof window.mqtt === "undefined") {
      state.connecting = false;
      state.connected = true;
      updateStatusUI();
      if (state.targetCode) publishMessage({ t: "hello" }, state.targetCode);
      return;
    }

    const brokerUrl = BROKERS[idx % BROKERS.length];
    const client = window.mqtt.connect(brokerUrl, {
      clientId: clientId + "_" + idx,
      clean: true,
      connectTimeout: 7000,
      reconnectPeriod: 4000,
      keepalive: 45
    });

    state.mqttClient = client;

    clearTimeout(state.fallbackTimer);
    state.fallbackTimer = setTimeout(() => {
      if (!state.connected && state.connecting && idx + 1 < BROKERS.length) {
        try { client.end(true); } catch (_) { }
        connectMqttBroker(idx + 1);
      }
    }, 6500);

    client.on("connect", () => {
      clearTimeout(state.fallbackTimer);
      state.connecting = false;
      state.connected = true;
      subscribeCode(state.homeCode);
      try { state.mqttClient.subscribe(LOBBY_TOPIC, { qos: 0 }); } catch (_) { }
      if (state.targetCode) {
        subscribeCode(state.targetCode);
        publishMessage({ t: "hello" }, state.targetCode);
      }
      publishLobby({ t: "lobby_query" });
      publishLobby({ t: "lobby_ping" });
      updateStatusUI();
      renderLobbyList();
    });

    client.on("message", (_t, payload) => {
      handleIncoming(payload.toString());
    });

    client.on("error", () => {
      if (!state.connected && idx + 1 < BROKERS.length) {
        clearTimeout(state.fallbackTimer);
        try { client.end(true); } catch (_) { }
        connectMqttBroker(idx + 1);
      }
    });
  }

  function startBgTimers() {
    if (state.heartbeatTimer || state.presenceTimer || document.hidden) return;
    state.heartbeatTimer = setInterval(() => {
      if (document.hidden || !state.connected) return;
      publishLobby({ t: "lobby_ping" });
      if (state.targetCode) {
        publishMessage({ t: "hello" }, state.targetCode);
      }
    }, 15000);

    state.presenceTimer = setInterval(() => {
      if (document.hidden) return;
      const cutoff = Date.now() - 28000;
      let changed = false;
      state.peers.forEach((info, id) => {
        if (info.ts < cutoff) {
          state.peers.delete(id);
          changed = true;
        }
      });
      let lobbyChanged = false;
      state.onlineUsers.forEach((info, codeKey) => {
        if (info.ts < cutoff) {
          state.onlineUsers.delete(codeKey);
          lobbyChanged = true;
        }
      });
      if (changed) updateStatusUI();
      if (lobbyChanged) renderLobbyList();
    }, 12000);
  }

  function stopBgTimers() {
    clearInterval(state.heartbeatTimer);
    clearInterval(state.presenceTimer);
    state.heartbeatTimer = null;
    state.presenceTimer = null;
  }

  let mqttLoadStarted = false;
  function ensureMqttLoadedAndConnect() {
    if (typeof window.mqtt !== "undefined") {
      if (!state.mqttClient) connectMqttBroker(0);
      return Promise.resolve();
    }
    if (mqttLoadStarted) return Promise.resolve();
    mqttLoadStarted = true;
    return loadExtScript(MQTT_CDN_URL)
      .then(() => {
        if (state.homeCode && !state.mqttClient && !document.hidden) {
          connectMqttBroker(0);
        }
      })
      .catch(() => {
        state.connecting = false;
        state.connected = true;
        updateStatusUI();
      });
  }

  function startSession(newHomeCode) {
    const code = normalizeRoomCode(newHomeCode);
    if (code.length !== 4) return;

    disconnectSocket();
    state.homeCode = code;
    state.connecting = true;
    updateStatusUI();

    try {
      state.homeBc = new BroadcastChannel(`qvf-screen-prank-${code}`);
      state.homeBc.onmessage = (ev) => handleIncoming(ev.data);
    } catch (_) { }

    try {
      state.lobbyBc = new BroadcastChannel("qvf-screen-prank-_lobby");
      state.lobbyBc.onmessage = (ev) => handleIncoming(ev.data);
    } catch (_) { }

    if (state.targetCode && state.targetCode !== code) {
      try {
        state.targetBc = new BroadcastChannel(`qvf-screen-prank-${state.targetCode}`);
        state.targetBc.onmessage = (ev) => handleIncoming(ev.data);
      } catch (_) { }
    }

    startBgTimers();

    if (typeof window.mqtt !== "undefined") {
      connectMqttBroker(0);
    } else if (state.targetCode || !panel.hidden) {
      ensureMqttLoadedAndConnect();
    } else if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(() => ensureMqttLoadedAndConnect(), { timeout: 2200 });
    } else {
      setTimeout(() => ensureMqttLoadedAndConnect(), 1500);
    }
    publishLobby({ t: "lobby_query" });
    publishLobby({ t: "lobby_ping" });
  }

  function setTool(tool) {
    state.tool = tool;
    let matchedBtn = null;
    toolButtons.forEach((btn) => {
      const isMatch = btn.getAttribute("data-prank-tool") === tool;
      btn.classList.toggle("active", isMatch);
      if (isMatch) matchedBtn = btn;
    });
    if (matchedBtn && activeToolLabel) {
      const titleEl = matchedBtn.querySelector(".prank-tool-title");
      activeToolLabel.textContent =
        matchedBtn.getAttribute("data-prank-title") ||
        (titleEl ? titleEl.textContent.trim() : matchedBtn.textContent.trim());
    }
    if (matchedBtn && activeToolCat) {
      activeToolCat.textContent = matchedBtn.getAttribute("data-prank-cat") || "Mode";
    }
    if (colorRow) {
      colorRow.hidden = tool !== "paint";
    }
    if (stickmanDock) {
      stickmanDock.hidden = tool !== "stickman";
    }
    if (archeryBar) {
      archeryBar.hidden = tool !== "archery";
    }
    if (catcherBar) {
      catcherBar.hidden = tool !== "catcher";
    }
    if (kitchenBar) {
      kitchenBar.hidden = tool !== "kitchen";
    }
    if (stickerBar) {
      stickerBar.hidden = tool !== "sticker";
    }
    if (tool === "archery") {
      state.archery.active = true;
      state.archery.myX = getDefaultArcherX();
      state.archery.aimAngle = state.archery.myX > 0.5 ? -(Math.PI - 0.45) : -0.45;
      updateArcheryUI();
      syncArcherState();
      startAnimLoop();
      setTimeout(drawArcheryPadPreview, 0);
    } else {
      state.archery.active = false;
      if (tool !== "catcher" && tool !== "kitchen" && padCtx && padCanvas) {
        const rect = padCanvas.getBoundingClientRect();
        padCtx.clearRect(0, 0, rect.width || 276, rect.height || 168);
      }
      syncArcherState();
    }
    if (tool === "catcher") {
      state.catcher.active = true;
      state.catcher.role = "thrower";
      if (!state.catcher.ball) {
        spawnReadyBall(0.28, 0.55);
      } else {
        startAnimLoop();
        setTimeout(drawCatcherPadPreview, 0);
      }
      if (state.connected && state.targetCode.length === 4) {
        publishMessage({ t: "catcher_start" }, state.targetCode);
      }
      updateCatcherUI();
    } else {
      state.catcher.active = false;
      state.catcher.ball = null;
      state.catcher.held = false;
      state.catcher.net.nodes = null;
    }
    if (tool === "kitchen") {
      state.kitchen.active = true;
      setKitchen3DActive(true);
      if (!state.kitchen.order) pickNextKitchenOrder();
      else {
        if (state.kitchen.items.filter((it) => !it.plating).length === 0) spawnKitchenBatchForOrder(false);
        syncKitchenOrder();
      }
      updateKitchenUI();
      if (state.connected && state.targetCode.length === 4) {
        publishMessage({ t: "kitchen_start" }, state.targetCode);
      }
      startAnimLoop();
      setTimeout(drawKitchenPadPreview, 0);
    } else {
      state.kitchen.active = false;
      state.kitchen.items = [];
      state.kitchen.heldId = null;
      state.kitchen.knifeTrail = [];
      state.kitchen.slashLines = [];
      state.kitchen.serveBanner = null;
      setKitchen3DActive(false);
    }
    if (padHint) {
      padHint.textContent =
        tool === "smash"
          ? "Click or tap pad to smash friend's screen"
          : tool === "paint"
            ? "Click or drag pad to throw paint"
            : tool === "scratch"
              ? "Drag across pad to scratch friend's screen"
              : tool === "stickman"
                ? "Drag stickman above to desktop, or click pad"
                : tool === "fall"
                  ? "Click pad to drop all elements on friend's website!"
                  : tool === "sticker"
                    ? "Click or tap pad to chop sticker onto friend's screen!"
                    : tool === "catcher"
                      ? "Drag & fling ball toward edge! Move cursor to catch"
                      : tool === "kitchen"
                        ? (state.kitchen.mode === "cut"
                          ? "Point Knife blade & CLICK to cut! Drag ingredient to edge to toss to friend"
                          : "Drag cut veggies onto Plate, or drag & throw past edge to pass to friend!")
                        : "Drag/aim on pad & release to shoot arrow across screens";
    }
  }

  function pickPaintColor() {
    if (state.paintColor === "random") {
      return PAINT_COLORS[Math.floor(Math.random() * PAINT_COLORS.length)];
    }
    return state.paintColor;
  }

  function sendAttack(payload) {
    drawPreviewOnPad(payload);
    if (state.connected && state.targetCode.length === 4) {
      publishMessage(payload, state.targetCode);
    } else {
      // Allow immediate local fun preview when not yet linked to a friend
      if (payload.t === "smash") applySmashEffect(payload.x, payload.y, payload.seed);
      else if (payload.t === "paint") applyPaintEffect(payload.x, payload.y, payload.color, payload.size, payload.seed);
      else if (payload.t === "scratch") applyScratchEffect(payload.x1, payload.y1, payload.x2, payload.y2, payload.seed);
      else if (payload.t === "stickman") spawnStickman(payload.x, payload.y, payload.seed);
      else if (payload.t === "fall") triggerGravityFall(payload.x, payload.y, payload.seed);
      else if (payload.t === "sticker") applyStickerChopEffect(payload.x, payload.y, payload.size, payload.angle, payload.imgData);
    }
  }

  function getPadCoords(e) {
    const rect = padCanvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const nx = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
    const ny = Math.max(0.02, Math.min(0.98, (clientY - rect.top) / rect.height));
    return { x: Number(nx.toFixed(4)), y: Number(ny.toFixed(4)) };
  }

  function aimArcheryFromPad(pt) {
    const rect = padCanvas.getBoundingClientRect();
    const w = rect.width || 300;
    const h = rect.height || 162;
    const a = state.archery;
    const isRightSide = a.myX <= 0.5;
    const splitX = isRightSide ? w * 0.52 : w * 0.48;
    const originX = (isRightSide ? a.myX * splitX : splitX + a.myX * (w - splitX)) / w;
    const originY = (h - 26) / h;

    const dx = pt.x - originX;
    const dy = pt.y - originY;
    a.aimAngle = Math.atan2(dy * h, dx * w);
    const dist = Math.hypot(dx, dy);
    a.aimPower = Math.max(0.35, Math.min(1.0, dist * 1.35));
    drawArcheryPadPreview();
  }

  if (padCanvas) {
    const onPadStart = (e) => {
      if (e.cancelable) e.preventDefault();
      state.padDown = true;
      const pt = getPadCoords(e);
      state.padLast = pt;

      if (state.tool === "smash") {
        sendAttack({ t: "smash", x: pt.x, y: pt.y, seed: Math.floor(Math.random() * 1e9) });
      } else if (state.tool === "paint") {
        sendAttack({
          t: "paint",
          x: pt.x,
          y: pt.y,
          color: pickPaintColor(),
          size: 26 + Math.floor(Math.random() * 20),
          seed: Math.floor(Math.random() * 1e9)
        });
      } else if (state.tool === "stickman") {
        sendAttack({ t: "stickman", x: pt.x, y: pt.y, seed: Math.floor(Math.random() * 1e9) });
      } else if (state.tool === "fall") {
        sendAttack({ t: "fall", x: pt.x, y: pt.y, seed: Math.floor(Math.random() * 1e9) });
      } else if (state.tool === "sticker") {
        sendAttack({
          t: "sticker",
          x: pt.x,
          y: pt.y,
          size: 128,
          angle: Number(((Math.random() - 0.5) * 0.42).toFixed(3)),
          imgData: state.sticker.imgData
        });
      } else if (state.tool === "archery") {
        state.archery.drawing = true;
        aimArcheryFromPad(pt);
      } else if (state.tool === "catcher") {
        const c = state.catcher;
        const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
        if (isPaired && c.role === "catcher") return;
        if (!c.ball) spawnReadyBall(pt.x, pt.y);
        c.held = true;
        c.dragSource = "pad";
        c.ball.owner = "me";
        c.ball.resting = false;
        c.ball.xNorm = pt.x;
        c.ball.yNorm = pt.y;
        c.ball.vxNorm = 0;
        c.ball.vyNorm = 0;
        c.ball.trail = [];
        c.dragSamples = [{ xNorm: pt.x, yNorm: pt.y, t: performance.now() }];
        drawCatcherPadPreview();
      } else if (state.tool === "kitchen") {
        const k = state.kitchen;
        const w = window.innerWidth;
        const h = window.innerHeight;
        let hit = null;
        let bestDist = Infinity;
        for (let i = k.items.length - 1; i >= 0; i--) {
          const it = k.items[i];
          if (it.plating) continue;
          const d = Math.hypot(it.xNorm - pt.x, it.yNorm - pt.y);
          if (d < 0.1 && d < bestDist) {
            bestDist = d;
            hit = it;
          }
        }
        if (hit && k.mode === "toss") {
          k.heldId = hit.id;
          k.dragSource = "pad";
          hit.held = true;
          hit.xNorm = pt.x;
          hit.yNorm = pt.y;
          hit.vxNorm = 0;
          hit.vyNorm = 0;
          k.dragSamples = [{ xNorm: pt.x, yNorm: pt.y, t: performance.now() }];
          drawKitchenPadPreview();
        } else if (hit && k.mode === "cut") {
          chopKitchenItem(hit, pt.x * w - 25, pt.y * h - 18, pt.x * w + 25, pt.y * h + 18, w, h);
          drawKitchenPadPreview();
        }
      }
    };

    const onPadMove = (e) => {
      if (state.tool === "archery" && !state.padDown && e.target === padCanvas) {
        aimArcheryFromPad(getPadCoords(e));
        return;
      }
      if (!state.padDown) return;
      if (e.cancelable) e.preventDefault();
      const pt = getPadCoords(e);
      const now = performance.now();

      if (state.tool === "archery") {
        aimArcheryFromPad(pt);
      } else if (state.tool === "catcher" && state.catcher.held && state.catcher.dragSource === "pad" && state.catcher.ball) {
        const c = state.catcher;
        c.ball.xNorm = pt.x;
        c.ball.yNorm = pt.y;
        c.dragSamples.push({ xNorm: pt.x, yNorm: pt.y, t: now });
        if (c.dragSamples.length > 6) c.dragSamples.shift();
        drawCatcherPadPreview();
      } else if (state.tool === "kitchen") {
        const k = state.kitchen;
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (k.heldId !== null && k.dragSource === "pad") {
          const item = k.items.find((it) => it.id === k.heldId);
          if (item) {
            item.xNorm = pt.x;
            item.yNorm = pt.y;
            k.dragSamples.push({ xNorm: pt.x, yNorm: pt.y, t: now });
            if (k.dragSamples.length > 6) k.dragSamples.shift();
            drawKitchenPadPreview();
          }
        }
      } else if (state.tool === "scratch" && state.padLast) {
        if (now - state.lastScratchSent < 35) return;
        const dist = Math.hypot(pt.x - state.padLast.x, pt.y - state.padLast.y);
        if (dist < 0.015) return;
        state.lastScratchSent = now;
        sendAttack({
          t: "scratch",
          x1: state.padLast.x,
          y1: state.padLast.y,
          x2: pt.x,
          y2: pt.y,
          seed: Math.floor(Math.random() * 1e9)
        });
        state.padLast = pt;
      } else if (state.tool === "paint") {
        if (now - state.lastPaintSent < 90) return;
        state.lastPaintSent = now;
        sendAttack({
          t: "paint",
          x: pt.x,
          y: pt.y,
          color: pickPaintColor(),
          size: 18 + Math.floor(Math.random() * 18),
          seed: Math.floor(Math.random() * 1e9)
        });
      }
    };

    const onPadEnd = () => {
      if (state.tool === "archery" && state.archery.drawing) {
        state.archery.drawing = false;
        shootMyArrow();
        drawArcheryPadPreview();
      }
      if (state.catcher.held && state.catcher.dragSource === "pad") {
        releaseBallThrow(state.catcher.dragSamples);
      }
      if (state.kitchen.heldId !== null && state.kitchen.dragSource === "pad") {
        releaseKitchenToss(state.kitchen.dragSamples);
        drawKitchenPadPreview();
      }
      state.padDown = false;
      state.padLast = null;
    };

    padCanvas.addEventListener("mousedown", onPadStart);
    window.addEventListener("mousemove", onPadMove);
    window.addEventListener("mouseup", onPadEnd);
    padCanvas.addEventListener("touchstart", onPadStart, { passive: false });
    window.addEventListener("touchmove", onPadMove, { passive: false });
    window.addEventListener("touchend", onPadEnd);
  }

  // Make #prankPanel draggable anywhere inside the viewport
  let panelDrag = null;
  let panelMoved = false;

  function clampPanelPosition() {
    if (!panelMoved || panel.hidden) return;
    const rect = panel.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    const curLeft = parseFloat(panel.style.left);
    const curTop = parseFloat(panel.style.top);
    if (!Number.isNaN(curLeft)) {
      panel.style.left = Math.max(8, Math.min(maxLeft, curLeft)) + "px";
    }
    if (!Number.isNaN(curTop)) {
      panel.style.top = Math.max(8, Math.min(maxTop, curTop)) + "px";
    }
  }

  const startPanelDrag = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target && e.target.closest("button, input, label, select, textarea, canvas, .prank-stickman-handle, .prank-lobby-list, .prank-sticker-upload, a")) {
      return;
    }
    if (e.cancelable) e.preventDefault();
    const rect = panel.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    panel.style.left = rect.left + "px";
    panel.style.top = rect.top + "px";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    panelMoved = true;
    panelDrag = {
      pointerId: e.pointerId,
      offsetX: pt.clientX - rect.left,
      offsetY: pt.clientY - rect.top
    };
    panel.classList.add("is-dragging");
    if (e.pointerId !== undefined && panel.setPointerCapture) {
      try { panel.setPointerCapture(e.pointerId); } catch (_) { }
    }
  };

  const movePanelDrag = (e) => {
    if (!panelDrag) return;
    if (panelDrag.pointerId !== undefined && e.pointerId !== undefined && e.pointerId !== panelDrag.pointerId) return;
    if (e.cancelable) e.preventDefault();
    const pt = e.touches ? e.touches[0] : e;
    const rect = panel.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    const nextLeft = Math.max(8, Math.min(maxLeft, pt.clientX - panelDrag.offsetX));
    const nextTop = Math.max(8, Math.min(maxTop, pt.clientY - panelDrag.offsetY));
    panel.style.left = nextLeft + "px";
    panel.style.top = nextTop + "px";
  };

  const endPanelDrag = (e) => {
    if (!panelDrag) return;
    if (panelDrag.pointerId !== undefined && panel.releasePointerCapture) {
      try { panel.releasePointerCapture(panelDrag.pointerId); } catch (_) { }
    }
    panelDrag = null;
    panel.classList.remove("is-dragging");
  };

  if (window.PointerEvent) {
    panel.addEventListener("pointerdown", startPanelDrag);
    panel.addEventListener("pointermove", movePanelDrag);
    panel.addEventListener("pointerup", endPanelDrag);
    panel.addEventListener("pointercancel", endPanelDrag);
    window.addEventListener("pointermove", movePanelDrag);
    window.addEventListener("pointerup", endPanelDrag);
  } else {
    panel.addEventListener("mousedown", startPanelDrag);
    window.addEventListener("mousemove", movePanelDrag);
    window.addEventListener("mouseup", endPanelDrag);
    panel.addEventListener("touchstart", startPanelDrag, { passive: false });
    window.addEventListener("touchmove", movePanelDrag, { passive: false });
    window.addEventListener("touchend", endPanelDrag);
  }
  window.addEventListener("resize", clampPanelPosition);

  triggerBtn.addEventListener("click", () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    if (opening) {
      ensureMqttLoadedAndConnect();
      clampPanelPosition();
      setTimeout(resizePad, 0);
      if (state.connected) publishLobby({ t: "lobby_query" });
      renderLobbyList();
    }
  });

  if (lobbyBtn && lobbyPanel) {
    lobbyBtn.addEventListener("click", () => {
      const opening = lobbyPanel.hidden;
      lobbyPanel.hidden = !opening;
      lobbyBtn.classList.toggle("active", opening);
      if (opening) {
        publishLobby({ t: "lobby_query" });
        renderLobbyList();
      }
    });
  }

  if (lobbyRefreshBtn) {
    lobbyRefreshBtn.addEventListener("click", () => {
      publishLobby({ t: "lobby_query" });
      renderLobbyList();
    });
  }

  closeBtn.addEventListener("click", () => {
    panel.hidden = true;
  });

  randomBtn.addEventListener("click", () => {
    const nextCode = generateFourDigits();
    startSession(nextCode);
  });

  copyBtn.addEventListener("click", async () => {
    const code = state.homeCode || generateFourDigits();
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = "✓";
      setTimeout(() => { copyBtn.textContent = "🔗"; }, 1200);
    } catch (_) {
      roomInput.select();
    }
  });

  connectBtn.addEventListener("click", () => {
    if (state.targetCode) {
      clearTargetCode();
    } else {
      const code = normalizeRoomCode(roomInput.value);
      if (code.length === 4) {
        setTargetCode(code);
      } else {
        roomInput.focus();
      }
    }
  });

  roomInput.addEventListener("input", () => {
    const code = normalizeRoomCode(roomInput.value);
    roomInput.value = code;
    if (code.length === 4 && code !== state.targetCode) {
      setTargetCode(code);
    } else if (code.length === 0 && state.targetCode) {
      clearTargetCode();
    }
  });

  roomInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      setTargetCode(roomInput.value);
    }
  });

  if (modePickerBtn && modeMenu) {
    modePickerBtn.addEventListener("click", () => {
      const opening = modeMenu.hidden;
      modeMenu.hidden = !opening;
      modePickerBtn.classList.toggle("open", opening);
      modePickerBtn.setAttribute("aria-expanded", String(opening));
    });
  }

  toolButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTool(btn.getAttribute("data-prank-tool"));
      if (modeMenu) modeMenu.hidden = true;
      if (modePickerBtn) {
        modePickerBtn.classList.remove("open");
        modePickerBtn.setAttribute("aria-expanded", "false");
      }
    });
  });

  colorDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      state.paintColor = dot.getAttribute("data-paint-color");
      colorDots.forEach((d) => d.classList.toggle("active", d === dot));
    });
  });

  if (stickmanHandle && stickmanGhost) {
    const startDragStickman = (e) => {
      if (e.cancelable) e.preventDefault();
      state.draggingStickman = true;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      stickmanGhost.style.left = clientX + "px";
      stickmanGhost.style.top = clientY + "px";
      stickmanGhost.hidden = false;
    };

    const moveDragStickman = (e) => {
      if (!state.draggingStickman) return;
      if (e.cancelable) e.preventDefault();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      stickmanGhost.style.left = clientX + "px";
      stickmanGhost.style.top = clientY + "px";
    };

    const endDragStickman = (e) => {
      if (!state.draggingStickman) return;
      state.draggingStickman = false;
      stickmanGhost.hidden = true;

      const pt = e.changedTouches ? e.changedTouches[0] : e;
      const clientX = pt.clientX;
      const clientY = pt.clientY;

      // Check if dropped inside mini remote pad -> send to friend's screen
      if (padCanvas) {
        const padRect = padCanvas.getBoundingClientRect();
        if (
          clientX >= padRect.left &&
          clientX <= padRect.right &&
          clientY >= padRect.top &&
          clientY <= padRect.bottom
        ) {
          const nx = Number(Math.max(0.03, Math.min(0.97, (clientX - padRect.left) / padRect.width)).toFixed(4));
          const ny = Number(Math.max(0.05, Math.min(0.95, (clientY - padRect.top) / padRect.height)).toFixed(4));
          sendAttack({ t: "stickman", x: nx, y: ny, seed: Math.floor(Math.random() * 1e9) });
          return;
        }
      }

      // Dropped onto desktop/viewport -> spawn moving stickman right there (and sync if linked)
      const nx = Number(Math.max(0.03, Math.min(0.97, clientX / window.innerWidth)).toFixed(4));
      const ny = Number(Math.max(0.06, Math.min(0.95, clientY / window.innerHeight)).toFixed(4));
      const seed = Math.floor(Math.random() * 1e9);
      spawnStickman(nx, ny, seed);
      if (state.connected && state.targetCode.length === 4) {
        drawPreviewOnPad({ t: "stickman", x: nx, y: ny, seed });
        publishMessage({ t: "stickman", x: nx, y: ny, seed }, state.targetCode);
      }
    };

    stickmanHandle.addEventListener("mousedown", startDragStickman);
    window.addEventListener("mousemove", moveDragStickman);
    window.addEventListener("mouseup", endDragStickman);
    stickmanHandle.addEventListener("touchstart", startDragStickman, { passive: false });
    window.addEventListener("touchmove", moveDragStickman, { passive: false });
    window.addEventListener("touchend", endDragStickman);
  }

  if (moveLeftBtn && moveRightBtn) {
    const startMove = (dir) => (e) => {
      if (e.cancelable) e.preventDefault();
      state.archery.moveDir = dir;
    };
    const stopMove = () => {
      state.archery.moveDir = 0;
      syncArcherState();
    };
    moveLeftBtn.addEventListener("mousedown", startMove(-1));
    moveRightBtn.addEventListener("mousedown", startMove(1));
    moveLeftBtn.addEventListener("touchstart", startMove(-1), { passive: false });
    moveRightBtn.addEventListener("touchstart", startMove(1), { passive: false });
    window.addEventListener("mouseup", stopMove);
    window.addEventListener("touchend", stopMove);
  }

  if (archeryResetBtn) {
    archeryResetBtn.addEventListener("click", () => {
      state.archery.myHp = 100;
      state.archery.friendHp = 100;
      state.archery.dummyHp = 100;
      state.archery.score = 0;
      state.archery.arrows = [];
      state.archery.stuckArrows = [];
      state.archery.myX = getDefaultArcherX();
      updateArcheryUI();
      syncArcherState();
      drawArcheryPadPreview();
    });
  }

  if (newBallBtn) {
    newBallBtn.addEventListener("click", () => {
      state.catcher.role = "thrower";
      spawnReadyBall(0.25, 0.55);
      if (state.connected && state.targetCode.length === 4) {
        publishMessage({ t: "catcher_start" }, state.targetCode);
      }
      updateCatcherUI();
      drawCatcherPadPreview();
    });
  }

  if (kitchenCutBtn) {
    kitchenCutBtn.addEventListener("click", () => setKitchenMode("cut"));
  }
  if (kitchenTossBtn) {
    kitchenTossBtn.addEventListener("click", () => setKitchenMode("toss"));
  }
  if (kitchenResetBtn) {
    kitchenResetBtn.addEventListener("click", () => {
      state.kitchen.active = true;
      pickNextKitchenOrder();
      startAnimLoop();
      drawKitchenPadPreview();
    });
  }

  // Track cursor for Catcher Glove & allow direct screen ball grab/fling
  const updateCatcherCursor = (clientX, clientY) => {
    state.catcher.cursorX = clientX;
    state.catcher.cursorY = clientY;
    state.catcher.cursorActive = true;
    if (state.catcher.active) startAnimLoop();
    if (state.catcher.held && state.catcher.dragSource === "screen" && state.catcher.ball) {
      const nx = Math.max(0.02, Math.min(0.98, clientX / window.innerWidth));
      const ny = Math.max(0.02, Math.min(0.98, clientY / window.innerHeight));
      state.catcher.ball.xNorm = nx;
      state.catcher.ball.yNorm = ny;
      state.catcher.dragSamples.push({ xNorm: nx, yNorm: ny, t: performance.now() });
      if (state.catcher.dragSamples.length > 6) state.catcher.dragSamples.shift();
    }
  };

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 <= 0.0001) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  const updateKitchenCursor = (clientX, clientY) => {
    const k = state.kitchen;
    if (!k.active) return;
    k.prevCursorX = k.cursorActive ? k.cursorX : clientX;
    k.prevCursorY = k.cursorActive ? k.cursorY : clientY;
    k.cursorX = clientX;
    k.cursorY = clientY;
    k.cursorActive = true;
    const dx = k.cursorX - k.prevCursorX;
    const dy = k.cursorY - k.prevCursorY;
    if (Math.hypot(dx, dy) > 1.5) {
      k.knifeAngle = Math.max(-1.25, Math.min(0.45, -0.65 + dx * 0.02));
    }

    const now = performance.now();

    if (kitchen3D && kitchen3D.initialized && kitchen3D.active) {
      const res = kitchen3D.handlePointerMove(clientX, clientY, k.items, k.mode);
      if (res && res.action === "start_drag_veg" && res.item) {
        k.heldId = res.item.id;
        k.dragSource = "screen";
        res.item.held = true;
      }
      startAnimLoop();
      return;
    }

    if (k.heldId !== null && k.dragSource === "screen") {
      const item = k.items.find((it) => it.id === k.heldId);
      if (item) {
        const nx = Math.max(0.01, Math.min(0.99, clientX / Math.max(1, window.innerWidth)));
        const ny = Math.max(0.02, Math.min(0.96, clientY / Math.max(1, window.innerHeight)));
        item.xNorm = nx;
        item.yNorm = ny;
        k.dragSamples.push({ xNorm: nx, yNorm: ny, t: now });
        if (k.dragSamples.length > 6) k.dragSamples.shift();
      }
    }
    startAnimLoop();
  };

  window.addEventListener("pointermove", (e) => {
    updateCatcherCursor(e.clientX, e.clientY);
    updateKitchenCursor(e.clientX, e.clientY);
  });

  // Block accidental clicks/drags on underlying upload buttons, file inputs, or tabs while Chaotic Kitchen is active
  ["click", "dblclick", "dragstart", "drop", "dragover"].forEach((evType) => {
    window.addEventListener(evType, (e) => {
      if (!state.kitchen.active) return;
      if (e.target && (e.target.closest("#prankPanel") || e.target.closest("#prankTriggerBtn"))) return;
      e.preventDefault();
      e.stopPropagation();
    }, { capture: true });
  });

  // Prevent middle-click auto-scroll while playing Chaotic Kitchen
  window.addEventListener("mousedown", (e) => {
    if (!state.kitchen.active || e.button !== 1) return;
    if (e.target && (e.target.closest("#prankPanel") || e.target.closest("#prankTriggerBtn"))) return;
    e.preventDefault();
  }, { capture: true });

  window.addEventListener("auxclick", (e) => {
    if (!state.kitchen.active || e.button !== 1) return;
    if (e.target && (e.target.closest("#prankPanel") || e.target.closest("#prankTriggerBtn"))) return;
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true });

  window.addEventListener("pointerdown", (e) => {
    if (e.target && (e.target.closest("#prankPanel") || e.target.closest("#prankTriggerBtn"))) return;

    if (state.kitchen.active) {
      const k = state.kitchen;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (e.button === 1) {
        e.preventDefault();
        if (kitchen3D && kitchen3D.initialized && kitchen3D.active) {
          const isPan = kitchen3D.toggleFryPan(k.items);
          playSound(isPan ? "pan" : "catch");
          addArcheryPopup(w * 0.5, Math.max(72, h * 0.22), isPan ? "🍳 Frying Pan!" : "🪵 Cutting Board!", isPan ? "#ea580c" : "#15803d");
          startAnimLoop();
        }
        return;
      }
      if (e.button === 2) return;
      if (e.button === 0) {
        k.mouseDown = true;
        k.cursorX = e.clientX;
        k.cursorY = e.clientY;
        k.prevCursorX = e.clientX;
        k.prevCursorY = e.clientY;
        k.cursorActive = true;

        if (kitchen3D && kitchen3D.initialized && kitchen3D.active) {
          const res = kitchen3D.handlePointerDown(e.clientX, e.clientY, k.items, k.mode);
          if (res && res.action === "drag_veg" && res.item) {
            k.heldId = res.item.id;
            k.dragSource = "screen";
            res.item.held = true;
          } else if (res && res.action === "pan_toss") {
            playSound("pan");
          }
          startAnimLoop();
          return;
        }

        let hit = null;
        let bestDist = Infinity;
        for (let i = k.items.length - 1; i >= 0; i--) {
          const it = k.items[i];
          if (it.plating) continue;
          const d = Math.hypot(e.clientX - it.xNorm * w, e.clientY - it.yNorm * h);
          if (d <= 44 && d < bestDist) {
            bestDist = d;
            hit = it;
          }
        }
        if (hit) {
          if (k.mode === "toss") {
            k.heldId = hit.id;
            k.dragSource = "screen";
            hit.held = true;
            hit.vxNorm = 0;
            hit.vyNorm = 0;
            k.dragSamples = [{ xNorm: hit.xNorm, yNorm: hit.yNorm, t: performance.now() }];
          } else {
            chopKitchenItem(hit, e.clientX - 24, e.clientY - 18, e.clientX + 24, e.clientY + 18, w, h);
          }
        }
      }
    }

    const c = state.catcher;
    const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
    if (isPaired && c.role === "catcher") return;
    if (!c.ball || c.held) return;
    const bx = c.ball.xNorm * window.innerWidth;
    const by = c.ball.yNorm * window.innerHeight;
    if (Math.hypot(e.clientX - bx, e.clientY - by) <= 58) {
      c.held = true;
      c.dragSource = "screen";
      c.ball.owner = "me";
      c.ball.resting = false;
      c.ball.trail = [];
      c.dragSamples = [{ xNorm: c.ball.xNorm, yNorm: c.ball.yNorm, t: performance.now() }];
    }
  });

  window.addEventListener("pointerup", () => {
    if (state.catcher.held && state.catcher.dragSource === "screen") {
      releaseBallThrow(state.catcher.dragSamples);
    }
    state.kitchen.mouseDown = false;
    if (kitchen3D && kitchen3D.initialized && kitchen3D.active) {
      const res = kitchen3D.handlePointerUp(state.kitchen.items, state.kitchen.mode);
      state.kitchen.heldId = null;
      state.kitchen.dragSource = null;
      if (res && res.action === "pan_toss") {
        playSound("pan");
        startAnimLoop();
      } else if (res && res.action === "cut_hit" && res.item) {
        chopKitchenItem(res.item, state.kitchen.cursorX - 24, state.kitchen.cursorY - 18, state.kitchen.cursorX + 24, state.kitchen.cursorY + 18, window.innerWidth, window.innerHeight, res.cutAngle, res.cutForce, res.pieceIndex, res.slashStart, res.slashEnd);
      } else if (res && res.action === "need_board" && res.item) {
        addArcheryPopup(state.kitchen.cursorX, Math.max(48, state.kitchen.cursorY - 35), "Drag onto Wooden Board first!", "#0284c7");
      } else if (res && res.action === "plate_veg" && res.item) {
        const it = res.item;
        if (!it.chopped || (it.cuts || 0) < 1) {
          addArcheryPopup(window.innerWidth * 0.68, window.innerHeight * 0.55, "🔪 Cut on board first!", "#f59e0b");
        } else if (!tryPlateChoppedItem(it)) {
          addArcheryPopup(window.innerWidth * 0.68, window.innerHeight * 0.55, "Not in this recipe — pass to friend!", "#ea580c");
        } else {
          playSound("catch");
          addArcheryPopup(window.innerWidth * 0.72, window.innerHeight * 0.52, `🍽️ ${KITCHEN_ING_INFO[it.kind].emoji} Plated!`, "#16a34a");
        }
      } else if (res && res.action === "toss_veg" && res.item) {
        res.item.held = false;
        res.item.thrownByMe = true;
        res.item.fromFriend = false;
        res.item.vxNorm = res.vxNorm;
        res.item.vyNorm = res.vyNorm;
        res.item.vx3d = res.vx3d;
        res.item.vz3d = res.vz3d;
        res.item.wvy = res.wvy;
        playSound("throw");
      }
      return;
    }
    if (state.kitchen.heldId !== null && state.kitchen.dragSource === "screen") {
      const item = state.kitchen.items.find((it) => it.id === state.kitchen.heldId);
      if (item && Math.hypot(item.xNorm - 0.74, item.yNorm - 0.85) < 0.14 && item.chopped && tryPlateChoppedItem(item)) {
        state.kitchen.heldId = null;
        state.kitchen.dragSource = null;
        item.held = false;
        playSound("catch");
      } else {
        releaseKitchenToss(state.kitchen.dragSamples);
      }
    }
  });

  window.addEventListener("contextmenu", (e) => {
    if (!state.kitchen.active) return;
    if (e.target && e.target.closest("#prankPanel")) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = state.kitchen.items.length - 1; i >= 0; i--) {
      const it = state.kitchen.items[i];
      const ix = typeof it.screenX === "number" ? it.screenX : it.xNorm * w;
      const iy = typeof it.screenY === "number" ? it.screenY : it.yNorm * h;
      if (!it.plating && Math.hypot(e.clientX - ix, e.clientY - iy) <= 46) {
        e.preventDefault();
        instantTossKitchenItem(it);
        return;
      }
    }
  });

  window.addEventListener("wheel", (e) => {
    if (!state.kitchen.active || !kitchen3D || !kitchen3D.initialized || !kitchen3D.active) return;
    if (e.target && e.target.closest("#prankPanel")) return;
    kitchen3D.rotateKnife((e.deltaY > 0 ? 1 : -1) * 0.22);
    startAnimLoop();
  }, { passive: true });

  window.addEventListener("keydown", (e) => {
    if (state.kitchen.active && kitchen3D && kitchen3D.initialized && kitchen3D.active) {
      const tag = e.target && e.target.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        if (e.key === "q" || e.key === "Q") {
          if (kitchen3D.panMode) {
            if (kitchen3D.addCookingOil(state.kitchen.items)) {
              playSound("oil");
              addArcheryPopup(window.innerWidth * 0.5, Math.max(72, window.innerHeight * 0.22), "🔥 Oil & Flame Boost!", "#f59e0b");
              startAnimLoop();
            }
          } else {
            kitchen3D.rotateKnife(0.24);
            startAnimLoop();
          }
        } else if (e.key === "e" || e.key === "E") {
          if (!kitchen3D.panMode) {
            kitchen3D.rotateKnife(-0.24);
            startAnimLoop();
          }
        }
      }
    }
    if (!state.archery.active) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable)) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") state.archery.moveDir = -1;
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") state.archery.moveDir = 1;
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      if (state.archery.moveDir !== 0) {
        state.archery.moveDir = 0;
        syncArcherState();
      }
    }
  });

  let stickerUploadBusy = false;
  let stickerWaitingPicker = false;
  let stickerReadingFile = false;

  function setStickerUploadLoading(loading, label) {
    stickerUploadBusy = !!loading;
    if (!stickerUploadBtn) return;
    stickerUploadBtn.classList.toggle("is-loading", stickerUploadBusy);
    stickerUploadBtn.setAttribute("aria-busy", stickerUploadBusy ? "true" : "false");
    if (stickerUploadBusy) {
      stickerUploadBtn.innerHTML = `<span class="prank-sticker-spinner" aria-hidden="true"></span><span>${label || "Loading..."}</span>`;
    } else {
      stickerUploadBtn.textContent = "📁 Upload";
    }
  }

  function clearStickerPickerWait() {
    stickerWaitingPicker = false;
    if (!stickerReadingFile) setStickerUploadLoading(false);
  }

  if (stickerUploadBtn && stickerFileInput) {
    stickerUploadBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (stickerUploadBusy) return;
      stickerWaitingPicker = true;
      stickerReadingFile = false;
      setStickerUploadLoading(true, "Opening...");

      const onWindowBlur = () => {
        window.addEventListener("focus", () => {
          setTimeout(() => {
            if (stickerWaitingPicker && !stickerReadingFile) {
              clearStickerPickerWait();
            }
          }, 350);
        }, { once: true });
      };
      window.addEventListener("blur", onWindowBlur, { once: true });

      stickerFileInput.click();
    });

    stickerFileInput.addEventListener("cancel", clearStickerPickerWait);
  }

  if (stickerFileInput) {
    stickerFileInput.addEventListener("change", (e) => {
      stickerWaitingPicker = false;
      const file = e.target.files && e.target.files[0];
      if (!file) {
        clearStickerPickerWait();
        return;
      }
      stickerReadingFile = true;
      setStickerUploadLoading(true, "Loading...");
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 148;
          const natW = img.naturalWidth || img.width || maxDim;
          const natH = img.naturalHeight || img.height || maxDim;
          const scale = Math.min(1, maxDim / Math.max(natW, natH));
          const cw = Math.max(1, Math.round(natW * scale));
          const ch = Math.max(1, Math.round(natH * scale));
          const c = document.createElement("canvas");
          c.width = cw;
          c.height = ch;
          const cctx = c.getContext("2d");
          cctx.drawImage(img, 0, 0, cw, ch);
          let dataUrl = c.toDataURL("image/webp", 0.85);
          if (!dataUrl || !dataUrl.startsWith("data:image/webp")) {
            dataUrl = c.toDataURL("image/png");
          }
          state.sticker.imgData = dataUrl;
          state.sticker.name = file.name;
          getStickerImage(dataUrl);
          if (stickerThumb) {
            stickerThumb.innerHTML = "";
            const thumbImg = document.createElement("img");
            thumbImg.src = dataUrl;
            thumbImg.alt = file.name;
            stickerThumb.appendChild(thumbImg);
          }
          if (stickerNameEl) stickerNameEl.textContent = file.name;
          stickerReadingFile = false;
          setStickerUploadLoading(false);
        };
        img.onerror = () => {
          if (stickerNameEl) stickerNameEl.textContent = "Unsupported image";
          stickerReadingFile = false;
          setStickerUploadLoading(false);
        };
        img.src = reader.result;
      };
      reader.onerror = () => {
        if (stickerNameEl) stickerNameEl.textContent = "Failed to read file";
        stickerReadingFile = false;
        setStickerUploadLoading(false);
      };
      reader.onloadend = () => {
        stickerFileInput.value = "";
      };
      reader.readAsDataURL(file);
    });
  }

  if (stickerResetBtn) {
    stickerResetBtn.addEventListener("click", () => {
      state.sticker.imgData = null;
      state.sticker.name = "Good Job!";
      if (stickerThumb) stickerThumb.textContent = "👍";
      if (stickerNameEl) stickerNameEl.textContent = "Good Job!";
    });
  }

  if (randomHitBtn) {
    randomHitBtn.addEventListener("click", () => {
      const rx = Number((0.15 + Math.random() * 0.7).toFixed(4));
      const ry = Number((0.15 + Math.random() * 0.7).toFixed(4));
      if (state.tool === "smash") {
        sendAttack({ t: "smash", x: rx, y: ry, seed: Math.floor(Math.random() * 1e9) });
      } else if (state.tool === "paint") {
        sendAttack({
          t: "paint",
          x: rx,
          y: ry,
          color: pickPaintColor(),
          size: 32 + Math.floor(Math.random() * 20),
          seed: Math.floor(Math.random() * 1e9)
        });
      } else if (state.tool === "stickman") {
        const seed = Math.floor(Math.random() * 1e9);
        spawnStickman(rx, ry, seed);
        if (state.connected && state.targetCode.length === 4) {
          drawPreviewOnPad({ t: "stickman", x: rx, y: ry, seed });
          publishMessage({ t: "stickman", x: rx, y: ry, seed }, state.targetCode);
        }
      } else if (state.tool === "fall") {
        sendAttack({ t: "fall", x: rx, y: ry, seed: Math.floor(Math.random() * 1e9) });
      } else if (state.tool === "sticker") {
        sendAttack({
          t: "sticker",
          x: rx,
          y: ry,
          size: 128,
          angle: Number(((Math.random() - 0.5) * 0.42).toFixed(3)),
          imgData: state.sticker.imgData
        });
      } else if (state.tool === "archery") {
        const isRight = state.archery.myX <= 0.5;
        state.archery.aimAngle = isRight ? -(0.3 + Math.random() * 0.45) : -(Math.PI - (0.3 + Math.random() * 0.45));
        state.archery.aimPower = 0.65 + Math.random() * 0.35;
        shootMyArrow();
        drawArcheryPadPreview();
      } else if (state.tool === "catcher") {
        const isPaired = state.connected && state.targetCode.length === 4 && state.peers.size > 0;
        if (isPaired && state.catcher.role === "catcher") return;
        if (!state.catcher.ball) spawnReadyBall(0.25, 0.55);
        state.catcher.ball.xNorm = 0.28;
        state.catcher.ball.yNorm = 0.58;
        releaseBallThrow([
          { xNorm: 0.2, yNorm: 0.65, t: 0 },
          { xNorm: 0.2 + 0.022, yNorm: 0.65 - (0.012 + Math.random() * 0.014), t: 16 }
        ]);
      } else if (state.tool === "kitchen") {
        if (state.kitchen.items.filter((it) => !it.plating).length < 4) {
          spawnKitchenIngredient();
        } else {
          pickNextKitchenOrder();
        }
        startAnimLoop();
        drawKitchenPadPreview();
      } else {
        const rx2 = Number(Math.max(0.08, Math.min(0.92, rx + (Math.random() - 0.5) * 0.36)).toFixed(4));
        const ry2 = Number(Math.max(0.08, Math.min(0.92, ry + (Math.random() - 0.5) * 0.28)).toFixed(4));
        sendAttack({ t: "scratch", x1: rx, y1: ry, x2: rx2, y2: ry2, seed: Math.floor(Math.random() * 1e9) });
      }
    });
  }

  function handleClear() {
    clearScreenEffects();
    if (state.connected && state.targetCode.length === 4) {
      publishMessage({ t: "clear" }, state.targetCode);
    }
  }

  if (clearBtn) clearBtn.addEventListener("click", handleClear);

  if (soundToggleBtn) {
    soundToggleBtn.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      soundToggleBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      document.body.classList.add("qvf-page-hidden");
      stopAnimLoop();
      stopBgTimers();
    } else {
      document.body.classList.remove("qvf-page-hidden");
      startBgTimers();
      if (state.homeCode && !state.mqttClient && typeof window.mqtt !== "undefined") {
        connectMqttBroker(0);
      }
      if (state.connected) publishLobby({ t: "lobby_ping" });
      if (state.kitchen.active || hasActiveAnimations()) {
        startAnimLoop();
      }
    }
  });

  function cleanupPrankModule() {
    stopAnimLoop();
    stopBgTimers();
    if (kitchen3D && typeof kitchen3D.destroy === "function") {
      kitchen3D.destroy();
    }
    if (state.connected) {
      publishLobby({ t: "lobby_bye" });
      if (state.targetCode) publishMessage({ t: "bye" }, state.targetCode);
    }
    disconnectSocket();
  }

  window.addEventListener("pagehide", cleanupPrankModule, { once: true });
  window.addEventListener("beforeunload", () => {
    if (state.connected) {
      publishLobby({ t: "lobby_bye" });
      if (state.targetCode) publishMessage({ t: "bye" }, state.targetCode);
    }
  });

  // Init defaults & ?room= auto-link
  setTool("smash");
  const myId = generateFourDigits();
  const params = new URLSearchParams(window.location.search);
  const urlRoom = normalizeRoomCode(params.get("room"));
  if (urlRoom.length === 4 && urlRoom !== myId) {
    state.targetCode = urlRoom;
    roomInput.value = urlRoom;
  }
  startSession(myId);
  updateStatusUI();
})();
