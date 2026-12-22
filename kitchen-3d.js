"use strict";

(function () {
  if (typeof window === "undefined") return;

  const BOARD_HALF_W = 3.2;
  const BOARD_HALF_D = 1.95;
  const BOARD_CENTER_Z = 0.1;
  const BOARD_TOP_Y = 0.22;
  const COUNTER_TOP_Y = -0.02;
  const PLATE_POS = { x: 4.35, y: 0.06, z: 0.65 };

  const VEG_CONFIG = {
    cucumber: { name: "Cucumber", color: 0x15803d, splash: "#86efac", radius: 0.56, halfH: 0.26 },
    tomato:   { name: "Tomato",   color: 0xdc2626, splash: "#fca5a5", radius: 0.44, halfH: 0.34 },
    carrot:   { name: "Carrot",   color: 0xea580c, splash: "#fdba74", radius: 0.52, halfH: 0.24 },
    lettuce:  { name: "Lettuce",  color: 0x22c55e, splash: "#bbf7d0", radius: 0.48, halfH: 0.36 },
    onion:    { name: "Onion",    color: 0x7e22ce, splash: "#e9d5ff", radius: 0.42, halfH: 0.35 },
    cheese:   { name: "Cheese",   color: 0xfacc15, splash: "#fef08a", radius: 0.46, halfH: 0.24 },
    mushroom: { name: "Mushroom", color: 0x92400e, splash: "#fde68a", radius: 0.42, halfH: 0.32 },
    pepper:   { name: "Pepper",   color: 0x10b981, splash: "#a7f3d0", radius: 0.44, halfH: 0.34 }
  };

  function makeCanvasTexture(size, drawFn, repeatX, repeatY) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.needsUpdate = true;
    return tex;
  }

  function createCounterTexture() {
    return makeCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = "#2b303a";
      ctx.fillRect(0, 0, s, s);
      // Natural quartz/granite stone speckles & veins
      for (let i = 0; i < 2400; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const r = 0.7 + Math.random() * 2.1;
        const shade = Math.random() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(10,12,16,0.22)";
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.lineWidth = 2;
      for (let v = 0; v < 7; v++) {
        ctx.beginPath();
        let x = Math.random() * s;
        let y = 0;
        ctx.moveTo(x, y);
        while (y < s) {
          y += 28;
          x += (Math.random() - 0.5) * 32;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }, 3, 2);
  }

  function createWoodBoardTexture() {
    return makeCanvasTexture(512, (ctx, s) => {
      const planks = 7;
      const pw = s / planks;
      const tones = ["#d8a46c", "#c99259", "#dfae77", "#bf874e", "#d49f66", "#c58d54", "#dab07b"];
      for (let p = 0; p < planks; p++) {
        ctx.fillStyle = tones[p % tones.length];
        ctx.fillRect(p * pw, 0, pw + 1, s);
        ctx.fillStyle = "rgba(92, 48, 16, 0.14)";
        ctx.fillRect(p * pw, 0, 2, s);
        for (let g = 0; g < 32; g++) {
          ctx.strokeStyle = g % 2 === 0 ? "rgba(92, 48, 16, 0.08)" : "rgba(255, 240, 212, 0.08)";
          ctx.lineWidth = 1 + Math.random() * 1.4;
          const gx = p * pw + Math.random() * pw;
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.bezierCurveTo(
            gx + (Math.random() - 0.5) * 14,
            s * 0.33,
            gx + (Math.random() - 0.5) * 14,
            s * 0.66,
            gx + (Math.random() - 0.5) * 8,
            s
          );
          ctx.stroke();
        }
      }
      // Subtle knife wear & juice groove border
      ctx.strokeStyle = "rgba(101, 56, 20, 0.32)";
      ctx.lineWidth = 8;
      ctx.strokeRect(22, 22, s - 44, s - 44);
      ctx.strokeStyle = "rgba(255, 245, 224, 0.25)";
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 26, s - 52, s - 52);
    });
  }

  function createSkinTexture(kind) {
    return makeCanvasTexture(256, (ctx, s) => {
      if (kind === "cucumber") {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, "#14532d");
        g.addColorStop(0.5, "#16a34a");
        g.addColorStop(1, "#15803d");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "rgba(134, 239, 172, 0.25)";
        ctx.lineWidth = 4;
        for (let i = 0; i < 12; i++) {
          const y = (i / 12) * s;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(s, y);
          ctx.stroke();
        }
        for (let b = 0; b < 90; b++) {
          ctx.fillStyle = b % 2 === 0 ? "rgba(5, 46, 22, 0.4)" : "rgba(187, 247, 208, 0.22)";
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 2 + Math.random() * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "carrot") {
        ctx.fillStyle = "#ea580c";
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "rgba(124, 45, 18, 0.32)";
        ctx.lineWidth = 3;
        for (let i = 0; i < 24; i++) {
          const y = Math.random() * s;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(s * (0.3 + Math.random() * 0.7), y);
          ctx.stroke();
        }
      } else if (kind === "onion") {
        ctx.fillStyle = "#7e22ce";
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "rgba(243, 232, 255, 0.25)";
        ctx.lineWidth = 3;
        for (let x = 0; x < s; x += 14) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, s);
          ctx.stroke();
        }
      } else if (kind === "cheese") {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 16; i++) {
          const x = 18 + Math.random() * (s - 36);
          const y = 18 + Math.random() * (s - 36);
          const r = 6 + Math.random() * 14;
          ctx.fillStyle = "#ca8a04";
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(x + 2, y + 2, r * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "lettuce") {
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "rgba(220, 252, 231, 0.45)";
        ctx.lineWidth = 3;
        for (let i = 0; i < 20; i++) {
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 14 + Math.random() * 24, 0, Math.PI);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, s, s);
      }
    });
  }

  function createCutSurfaceTexture(kind) {
    return makeCanvasTexture(256, (ctx, s) => {
      const c = s * 0.5;
      if (kind === "cucumber") {
        ctx.fillStyle = "#15803d";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#dcfce7";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#bbf7d0";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef9c3";
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.save();
          ctx.translate(c + Math.cos(a) * s * 0.16, c + Math.sin(a) * s * 0.16);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (kind === "tomato") {
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#fca5a5";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.42, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.4;
          ctx.fillStyle = "#b91c1c";
          ctx.beginPath();
          ctx.ellipse(c + Math.cos(a) * s * 0.2, c + Math.sin(a) * s * 0.2, 26, 16, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#fef08a";
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(c + Math.cos(a) * s * 0.22, c + Math.sin(a) * s * 0.22, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "carrot") {
        ctx.fillStyle = "#ea580c";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fed7aa";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.16, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "onion") {
        ctx.fillStyle = "#7e22ce";
        ctx.fillRect(0, 0, s, s);
        for (let r = 0.45; r >= 0.08; r -= 0.08) {
          ctx.fillStyle = Math.round(r * 25) % 2 === 0 ? "#faf5ff" : "#d8b4fe";
          ctx.beginPath();
          ctx.arc(c, c, s * r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "cheese") {
        ctx.fillStyle = "#fde047";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#eab308";
        for (let i = 0; i < 8; i++) {
          ctx.beginPath();
          ctx.arc(36 + Math.random() * (s - 72), 36 + Math.random() * (s - 72), 8 + Math.random() * 14, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "mushroom") {
        ctx.fillStyle = "#f5ebe0";
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "#d6ccc2";
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, s - 16, s - 16);
      } else if (kind === "pepper") {
        ctx.fillStyle = "#10b981";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#ecfdf5";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(c + Math.cos(a) * s * 0.14, c + Math.sin(a) * s * 0.14, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "#86efac";
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "#f0fdf4";
        ctx.lineWidth = 5;
        for (let r = 18; r < s * 0.45; r += 16) {
          ctx.beginPath();
          ctx.arc(c, c, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    });
  }

  class ChaoticKitchen3D {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.callbacks = callbacks || {};
      this.initialized = false;
      this.active = false;
      this.scene = null;
      this.camera = null;
      this.renderer = null;
      this.raycaster = null;
      this.dragPlane = null;

      this.textures = {};
      this.materials = {};

      this.knifeGroup = null;
      this.knifeBladeTipLocal = new THREE.Vector3(1.62, 0, 0);
      this.knifeBladeHeelLocal = new THREE.Vector3(0.48, 0, 0);
      this.knifeTargetPos = new THREE.Vector3(1.15, 0.72, 1.25);
      this.knifePrevPos = new THREE.Vector3(1.15, 0.72, 1.25);
      this.userKnifeYaw = 2.38;
      this.knifeChopTimer = 0;
      this.knifeHeld = false;
      this.knifeMode = "cut";

      this.vegEntries = new Map(); // id -> { group, halves: [], kind, cutPieces: [] }
      this.cutPiecePhysics = [];
      this.plateMeshes = [];
      this.particles3D = [];
      this.slashRibbons = [];

      this.draggedVegId = null;
      this.pendingVegDrag = null;
      this.dragVegOffset = new THREE.Vector3();
      this.dragSamples = [];
      this.downScreenPos = null;
      this.didDrag = false;
    }

    init() {
      if (this.initialized || typeof THREE === "undefined" || !this.canvas) return false;
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;

      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
      } catch (_) {
        return false;
      }
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.12;
      }

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(41, w / Math.max(1, h), 0.1, 60);
      this.camera.position.set(0, 6.45, 6.25);
      this.camera.lookAt(0, 0.14, 0.15);

      this.raycaster = new THREE.Raycaster();
      this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BOARD_TOP_Y);

      this.buildLights();
      this.buildTexturesAndMaterials();
      this.buildEnvironment();
      this.buildKnife();

      this.initialized = true;
      return true;
    }

    buildLights() {
      const hemi = new THREE.HemisphereLight(0xfff8eb, 0x3b2a1c, 0.78);
      this.scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfffbeb, 1.38);
      key.position.set(-4.2, 9.2, 4.6);
      key.castShadow = true;
      key.shadow.mapSize.width = 2048;
      key.shadow.mapSize.height = 2048;
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 24;
      key.shadow.camera.left = -7;
      key.shadow.camera.right = 7;
      key.shadow.camera.top = 5;
      key.shadow.camera.bottom = -5;
      key.shadow.bias = -0.0005;
      this.scene.add(key);

      const rim = new THREE.DirectionalLight(0xdbeafe, 0.48);
      rim.position.set(5.5, 4.5, -4.5);
      this.scene.add(rim);

      const lamp = new THREE.PointLight(0xffedd5, 0.65, 16);
      lamp.position.set(0, 4.4, 0.5);
      this.scene.add(lamp);
    }

    buildTexturesAndMaterials() {
      this.textures.counter = createCounterTexture();
      this.textures.board = createWoodBoardTexture();
      this.textures.cucumber = createSkinTexture("cucumber");
      this.textures.carrot = createSkinTexture("carrot");
      this.textures.onion = createSkinTexture("onion");
      this.textures.cheese = createSkinTexture("cheese");
      this.textures.lettuce = createSkinTexture("lettuce");

      this.textures.cut = {};
      Object.keys(VEG_CONFIG).forEach((k) => {
        this.textures.cut[k] = createCutSurfaceTexture(k);
        this.materials["cut_" + k] = new THREE.MeshStandardMaterial({
          map: this.textures.cut[k],
          roughness: 0.35,
          metalness: 0.02,
          side: THREE.DoubleSide
        });
      });
    }

    buildEnvironment() {
      // Transparent shadow-catcher plane so webpage stays visible without a tabletop slab
      const shadowPlaneGeo = new THREE.PlaneGeometry(18, 12);
      const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.22 });
      const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
      shadowPlane.rotation.x = -Math.PI * 0.5;
      shadowPlane.position.set(0, COUNTER_TOP_Y, 0.3);
      shadowPlane.receiveShadow = true;
      this.scene.add(shadowPlane);

      // Thick Oak Butcher-Block Cutting Board
      const boardGeo = new THREE.BoxGeometry(BOARD_HALF_W * 2, 0.24, BOARD_HALF_D * 2);
      const boardSideMat = new THREE.MeshStandardMaterial({ color: 0x9a6434, roughness: 0.72 });
      const boardTopMat = new THREE.MeshStandardMaterial({
        map: this.textures.board,
        roughness: 0.62,
        metalness: 0.03
      });
      const board = new THREE.Mesh(boardGeo, [
        boardSideMat, boardSideMat, boardTopMat, boardSideMat, boardSideMat, boardSideMat
      ]);
      board.position.set(0, BOARD_TOP_Y - 0.12, BOARD_CENTER_Z);
      board.castShadow = true;
      board.receiveShadow = true;
      this.scene.add(board);

      // Dark rubber corner feet under cutting board
      const footGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.04, 12);
      const footMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
      [
        [-2.85, -1.6], [2.85, -1.6], [-2.85, 1.8], [2.85, 1.8]
      ].forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(footGeo, footMat);
        foot.position.set(fx, COUNTER_TOP_Y + 0.01, fz);
        this.scene.add(foot);
      });

      // 3D Turned Porcelain Serving Plate (LatheGeometry)
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.68, 0.02),
        new THREE.Vector2(0.95, 0.12),
        new THREE.Vector2(1.06, 0.18),
        new THREE.Vector2(1.02, 0.21),
        new THREE.Vector2(0.65, 0.07),
        new THREE.Vector2(0, 0.06)
      ];
      const plateGeo = new THREE.LatheGeometry(pts, 40);
      const plateMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.16,
        metalness: 0.04
      });
      const plate = new THREE.Mesh(plateGeo, plateMat);
      plate.position.set(PLATE_POS.x, COUNTER_TOP_Y, PLATE_POS.z);
      plate.castShadow = true;
      plate.receiveShadow = true;
      this.scene.add(plate);
    }

    buildChefKnifeModel(isGhost) {
      const grp = new THREE.Group();

      // Origin (0, 0, 0) is centered right on the knife handle so the mouse cursor holds the handle!
      // Sculpted walnut handle spanning x in [-0.36, +0.36]
      const bolMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.82,
        roughness: 0.24,
        transparent: !!isGhost,
        opacity: isGhost ? 0.42 : 1
      });
      const handleGeo = new THREE.BoxGeometry(0.72, 0.16, 0.105);
      const handleMat = new THREE.MeshStandardMaterial({
        color: isGhost ? 0x64748b : 0x5c2c0e,
        roughness: 0.52,
        metalness: 0.05,
        transparent: !!isGhost,
        opacity: isGhost ? 0.42 : 1
      });
      const handle = new THREE.Mesh(handleGeo, handleMat);
      handle.position.set(0, 0.04, 0);
      handle.castShadow = !isGhost;
      grp.add(handle);

      // 3 brass rivets along walnut handle centered at cursor
      const rivetGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.118, 10);
      [-0.2, 0, 0.2].forEach((rx) => {
        const rivet = new THREE.Mesh(rivetGeo, bolMat);
        rivet.rotation.x = Math.PI * 0.5;
        rivet.position.set(rx, 0.04, 0);
        grp.add(rivet);
      });

      // Brass bolster collar at front of handle
      const bolGeo = new THREE.BoxGeometry(0.11, 0.22, 0.088);
      const bolster = new THREE.Mesh(bolGeo, bolMat);
      bolster.position.set(0.41, 0.01, 0);
      bolster.castShadow = !isGhost;
      grp.add(bolster);

      // Proper Chef's Knife Blade extending forward (+X): straight top spine (+Y), curved sharp belly (-Y)
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0.46, 0.13);
      bladeShape.lineTo(1.68, 0.02);
      bladeShape.quadraticCurveTo(1.22, -0.22, 0.46, -0.22);
      bladeShape.closePath();

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.028,
        bevelEnabled: true,
        bevelThickness: 0.009,
        bevelSize: 0.01,
        bevelSegments: 2
      });
      bladeGeo.translate(0, 0, -0.014);

      const bladeMat = new THREE.MeshStandardMaterial({
        color: isGhost ? 0x93c5fd : 0xe2e8f0,
        metalness: 0.88,
        roughness: 0.16,
        transparent: !!isGhost,
        opacity: isGhost ? 0.42 : 1
      });
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.castShadow = !isGhost;
      grp.add(blade);

      grp.rotation.order = "YXZ";
      grp.rotation.set(-0.14, 2.38, -0.06);
      return grp;
    }

    buildKnife() {
      this.knifeGroup = this.buildChefKnifeModel(false);
      this.knifeGroup.position.copy(this.knifeTargetPos);
      this.scene.add(this.knifeGroup);
    }

    buildVegMesh(kind) {
      const grp = new THREE.Group();
      if (kind === "cucumber") {
        // Long segmented realistic 3D cucumber aligned along X
        const bodyGeo = new THREE.CylinderGeometry(0.24, 0.23, 1.08, 22, 1, false);
        const bodyMat = new THREE.MeshStandardMaterial({
          map: this.textures.cucumber,
          roughness: 0.36,
          metalness: 0.04
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.rotation.z = Math.PI * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        grp.add(body);

        const capGeo = new THREE.SphereGeometry(0.235, 18, 12);
        [-0.54, 0.54].forEach((cx) => {
          const cap = new THREE.Mesh(capGeo, bodyMat);
          cap.position.x = cx;
          cap.scale.set(0.85, 1, 1);
          cap.castShadow = true;
          grp.add(cap);
        });
      } else if (kind === "tomato") {
        const bodyGeo = new THREE.SphereGeometry(0.39, 26, 20);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          roughness: 0.16,
          metalness: 0.06
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.scale.set(1.06, 0.86, 1.06);
        body.castShadow = true;
        body.receiveShadow = true;
        grp.add(body);

        const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 });
        const leafGeo = new THREE.ConeGeometry(0.08, 0.24, 5);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const lf = new THREE.Mesh(leafGeo, leafMat);
          lf.position.set(Math.cos(a) * 0.1, 0.34, Math.sin(a) * 0.1);
          lf.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
          grp.add(lf);
        }
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 8), leafMat);
        stem.position.y = 0.4;
        grp.add(stem);
      } else if (kind === "carrot") {
        const bodyGeo = new THREE.CylinderGeometry(0.24, 0.05, 1.05, 20);
        const bodyMat = new THREE.MeshStandardMaterial({
          map: this.textures.carrot,
          roughness: 0.48
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.rotation.z = -Math.PI * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        grp.add(body);

        const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
        for (let i = 0; i < 4; i++) {
          const st = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 6), leafMat);
          st.position.set(-0.62, (i - 1.5) * 0.05, (i % 2 === 0 ? 1 : -1) * 0.06);
          st.rotation.z = Math.PI * 0.5 + (i - 1.5) * 0.15;
          grp.add(st);
        }
      } else if (kind === "onion") {
        const pts = [
          new THREE.Vector2(0, -0.34),
          new THREE.Vector2(0.32, -0.22),
          new THREE.Vector2(0.39, 0),
          new THREE.Vector2(0.24, 0.28),
          new THREE.Vector2(0.05, 0.44),
          new THREE.Vector2(0, 0.46)
        ];
        const geo = new THREE.LatheGeometry(pts, 24);
        const mat = new THREE.MeshStandardMaterial({ map: this.textures.onion, roughness: 0.32 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        grp.add(mesh);
      } else if (kind === "cheese") {
        const sh = new THREE.Shape();
        sh.moveTo(-0.42, -0.28);
        sh.lineTo(0.45, -0.1);
        sh.lineTo(-0.22, 0.42);
        sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, {
          depth: 0.36,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.025,
          bevelSegments: 2
        });
        geo.translate(0, 0, -0.18);
        geo.rotateX(Math.PI * 0.5);
        const mat = new THREE.MeshStandardMaterial({ map: this.textures.cheese, roughness: 0.42 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        grp.add(mesh);
      } else if (kind === "mushroom") {
        const stalkMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.42, 16), stalkMat);
        stalk.position.y = -0.1;
        stalk.castShadow = true;
        grp.add(stalk);

        const capMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 });
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
        cap.position.y = 0.06;
        cap.castShadow = true;
        grp.add(cap);
      } else if (kind === "pepper") {
        const pepMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.18, metalness: 0.04 });
        const lobeGeo = new THREE.SphereGeometry(0.24, 18, 16);
        [
          [-0.14, 0, -0.1], [0.14, 0, -0.1], [-0.12, 0, 0.12], [0.12, 0, 0.12]
        ].forEach(([lx, ly, lz]) => {
          const lobe = new THREE.Mesh(lobeGeo, pepMat);
          lobe.position.set(lx, ly, lz);
          lobe.scale.set(1, 1.28, 1);
          lobe.castShadow = true;
          grp.add(lobe);
        });
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.05, 0.18, 8),
          new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.6 })
        );
        stem.position.y = 0.34;
        grp.add(stem);
      } else {
        // Lettuce layered crisp sphere
        const mat = new THREE.MeshStandardMaterial({ map: this.textures.lettuce, roughness: 0.52 });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), mat);
        core.castShadow = true;
        grp.add(core);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const lf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), mat);
          lf.position.set(Math.cos(a) * 0.18, 0.06, Math.sin(a) * 0.18);
          lf.castShadow = true;
          grp.add(lf);
        }
      }
      return grp;
    }

    buildCutPieceMesh(kind, sideSign, sliceScale, isMedallion) {
      const grp = new THREE.Group();
      grp.rotation.order = "YXZ";
      const cfg = VEG_CONFIG[kind] || VEG_CONFIG.tomato;
      const cutMat = this.materials["cut_" + kind] || new THREE.MeshStandardMaterial({ color: 0xfef3c7, side: THREE.DoubleSide });
      const skinTex = this.textures[kind];
      const skinMat = new THREE.MeshStandardMaterial({
        map: skinTex || null,
        color: skinTex ? 0xffffff : cfg.color,
        roughness: kind === "tomato" || kind === "pepper" ? 0.18 : 0.45
      });
      const sc = sliceScale || 1;
      const restTiltZ = -sideSign * Math.PI * 0.5;

      if (isMedallion) {
        // Real 3D flat slice/wedge for cuts 2..5 (round slices for veggies, triangular wedge for cheese)
        const isLong = kind === "cucumber" || kind === "carrot";
        const r = (isLong
          ? (kind === "cucumber" ? 0.23 : 0.2) * Math.max(0.45, sc)
          : (kind === "cheese" ? 0.34 : kind === "pepper" ? 0.3 : 0.33) * sc);
        const thick = Math.max(0.06, (kind === "cheese" ? 0.16 : 0.13) * sc);
        const segs = kind === "cheese" ? 3 : (kind === "pepper" ? 8 : 20);

        const coin = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, thick, segs, 1, true),
          skinMat
        );
        coin.rotation.z = Math.PI * 0.5;
        coin.castShadow = true;
        coin.receiveShadow = true;
        grp.add(coin);

        [-thick * 0.5, thick * 0.5].forEach((cx, ci) => {
          const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.99, segs), cutMat);
          cap.rotation.y = ci === 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
          cap.position.x = cx;
          cap.castShadow = true;
          cap.receiveShadow = true;
          grp.add(cap);
        });

        grp.userData.baseHalfH = thick * 0.5;
        grp.userData.restRotZ = restTiltZ;
      } else if (kind === "cucumber" || kind === "carrot") {
        // First cut: two horizontal half-cylinder segments lying naturally on the board
        const r = (kind === "cucumber" ? 0.23 : 0.2) * Math.max(0.26, sc);
        const len = 0.44 * sc;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r * (kind === "carrot" ? 0.72 : 1), len, 22), skinMat);
        cyl.rotation.z = Math.PI * 0.5;
        cyl.position.x = sideSign * len * 0.5;
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        grp.add(cyl);

        const cutCap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.99, 22), cutMat);
        cutCap.rotation.y = sideSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        cutCap.position.x = sideSign * 0.004;
        grp.add(cutCap);

        const endCap = new THREE.Mesh(new THREE.SphereGeometry(r * (kind === "carrot" ? 0.72 : 0.98), 16, 10), skinMat);
        endCap.position.x = sideSign * (len - 0.02);
        endCap.scale.set(0.65, 1, 1);
        grp.add(endCap);

        grp.userData.baseHalfH = r;
        grp.userData.restRotZ = 0;
      } else {
        // First cut: two 3D hemispheres that peel open cleanly cut-face UP onto the board
        const rad = (kind === "cheese" ? 0.34 : 0.36) * sc;
        const hemi = new THREE.Mesh(
          new THREE.SphereGeometry(rad, 20, 14, 0, Math.PI, 0, Math.PI),
          skinMat
        );
        hemi.rotation.y = sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        if (kind === "cheese") hemi.scale.set(1, 0.65, 1);
        hemi.castShadow = true;
        hemi.receiveShadow = true;
        grp.add(hemi);

        const cutFace = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.99, 20), cutMat);
        cutFace.rotation.y = sideSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        if (kind === "cheese") cutFace.scale.set(1, 0.65, 1);
        grp.add(cutFace);

        grp.userData.baseHalfH = rad;
        grp.userData.restRotZ = restTiltZ;
      }

      return grp;
    }

    normToWorld(xNorm, yNorm, onBoardOnly) {
      // Map normalized screen coordinates comfortably onto countertop & cutting board!
      const maxX = onBoardOnly ? BOARD_HALF_W - 0.55 : 4.9;
      const minZ = onBoardOnly ? BOARD_CENTER_Z - BOARD_HALF_D + 0.55 : -1.95;
      const maxZ = onBoardOnly ? BOARD_CENTER_Z + BOARD_HALF_D - 0.55 : 2.15;
      const wx = (xNorm - 0.5) * (maxX * 2);
      const tZ = Math.max(0, Math.min(1, (yNorm - 0.24) / 0.44));
      const wz = minZ + tZ * (maxZ - minZ);
      return { x: wx, z: wz };
    }

    isPointOnBoard(wx, wz) {
      return (
        Math.abs(wx) <= BOARD_HALF_W - 0.15 &&
        wz >= BOARD_CENTER_Z - BOARD_HALF_D + 0.15 &&
        wz <= BOARD_CENTER_Z + BOARD_HALF_D - 0.15
      );
    }

    surfaceYAt(wx, wz) {
      return this.isPointOnBoard(wx, wz) ? BOARD_TOP_Y : COUNTER_TOP_Y;
    }

    projectWorldToScreen(vec) {
      const v = vec.clone().project(this.camera);
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h
      };
    }

    raycastPlane(clientX, clientY, planeY) {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      const ndc = new THREE.Vector2((clientX / w) * 2 - 1, -(clientY / h) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.camera);
      this.dragPlane.constant = -(typeof planeY === "number" ? planeY : BOARD_TOP_Y);
      const out = new THREE.Vector3();
      const hit = this.raycaster.ray.intersectPlane(this.dragPlane, out);
      return hit ? out : null;
    }

    stepItemBallistics(it, halfH) {
      const hOff = typeof halfH === "number" ? halfH : 0.22;
      if (it.thrownByMe) {
        if (typeof it.vx3d !== "number") {
          const dir = (it.vxNorm || 0) < 0 || (it.wx || 0) < 0 ? -1 : 1;
          it.vx3d = dir * Math.max(0.32, Math.abs(it.vxNorm || 0.036) * 9.5);
          it.vz3d = 0;
          it.wvy = typeof it.wvy === "number" ? it.wvy : 0.14;
        }
        it.wx = (it.wx || 0) + it.vx3d;
        it.wz = Math.max(-2.05, Math.min(2.05, (it.wz || 0) + (it.vz3d || 0)));
        it.wvy = (typeof it.wvy === "number" ? it.wvy : 0.12) - 0.022;
        it.wy = (typeof it.wy === "number" ? it.wy : BOARD_TOP_Y + hOff + 0.3) + it.wvy;
        it.rot = (it.rot || 0) + (it.vx3d >= 0 ? -0.15 : 0.15);
        it.xNorm = it.wx / 10.6 + 0.5;

        const surfY = this.surfaceYAt(it.wx, it.wz) + hOff;
        if (it.wy <= surfY && Math.abs(it.wx) < 5.0) {
          it.wy = surfY;
          it.wvy = Math.abs(it.wvy) > 0.06 ? -it.wvy * 0.28 : 0;
          it.vx3d *= 0.82;
          it.vz3d = (it.vz3d || 0) * 0.82;
          if (it.wvy === 0 && Math.abs(it.vx3d) < 0.04) {
            it.vx3d = 0;
            it.thrownByMe = false;
          }
        }
      } else if (it.fromFriend) {
        if (typeof it.vx3d !== "number") {
          const enterLeft = (it.xNorm || 0.5) < 0.5;
          it.wx = enterLeft ? -5.05 : 5.05;
          it.wz = (Math.random() - 0.5) * 1.1 + 0.1;
          it.wy = BOARD_TOP_Y + 1.35;
          const targetX = enterLeft ? -0.9 + Math.random() * 1.3 : 0.9 - Math.random() * 1.3;
          const flightFrames = 20;
          const g = 0.024;
          it.vx3d = (targetX - it.wx) / flightFrames;
          it.vz3d = 0;
          it.wvy = ((BOARD_TOP_Y + hOff) - it.wy + 0.5 * g * flightFrames * flightFrames) / flightFrames;
          it.friendBounces = 0;
        }
        it.wx += it.vx3d;
        it.wvy -= 0.024;
        it.wy += it.wvy;
        it.rot = (it.rot || 0) + (it.vx3d >= 0 ? -0.12 : 0.12);
        it.xNorm = Math.max(0.02, Math.min(0.98, it.wx / 10.6 + 0.5));

        const surfY = this.surfaceYAt(it.wx, it.wz) + hOff;
        if (it.wy <= surfY) {
          it.wy = surfY;
          it.friendBounces = (it.friendBounces || 0) + 1;
          if (it.friendBounces === 1 && Math.abs(it.wvy) > 0.06) {
            it.wvy = 0.065;
            it.vx3d *= 0.28;
          } else {
            it.wvy = 0;
            it.vx3d = 0;
            it.fromFriend = false;
          }
        }
      }
    }

    syncItems(items, order, mode) {
      if (!this.initialized) return;
      this.knifeMode = mode === "toss" ? "toss" : "cut";
      const activeIds = new Set();

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        activeIds.add(it.id);
        let entry = this.vegEntries.get(it.id);
        if (!entry) {
          const mesh = this.buildVegMesh(it.kind);
          const pos = typeof it.wx === "number"
            ? { x: it.wx, z: it.wz }
            : this.normToWorld(it.xNorm, it.yNorm, false);
          it.wx = pos.x;
          it.wz = pos.z;
          const surfY = this.surfaceYAt(it.wx, it.wz);
          const cfg = VEG_CONFIG[it.kind] || VEG_CONFIG.tomato;
          it.wy = typeof it.wy === "number" ? it.wy : surfY + cfg.halfH + 0.55;
          it.wvy = typeof it.wvy === "number" ? it.wvy : 0;
          mesh.position.set(it.wx, it.wy, it.wz);
          mesh.rotation.y = it.rot || 0;
          this.scene.add(mesh);

          entry = {
            id: it.id,
            kind: it.kind,
            cutsApplied: 0,
            pieces: [
              {
                mesh,
                sliceScale: 1,
                isWhole: true,
                vx: 0,
                vy: it.wvy || 0,
                vz: 0,
                vrx: 0,
                vry: 0,
                vrz: 0
              }
            ]
          };
          this.vegEntries.set(it.id, entry);
        }

        const cfg = VEG_CONFIG[it.kind] || VEG_CONFIG.tomato;

        // If item kind got swapped on order sync before cutting, rebuild whole mesh
        if (entry.kind !== it.kind && !(it.cuts > 0)) {
          entry.pieces.forEach((p) => this.scene.remove(p.mesh));
          entry.kind = it.kind;
          const mesh = this.buildVegMesh(it.kind);
          mesh.position.set(it.wx, it.wy || BOARD_TOP_Y + cfg.halfH, it.wz);
          this.scene.add(mesh);
          entry.pieces = [
            { mesh, sliceScale: 1, isWhole: true, vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0 }
          ];
        }

        // Handle each new knife cut -> split targeted piece into 2 separate 3D pieces!
        const targetCuts = it.cuts || (it.chopped ? 1 : 0);
        while (entry.cutsApplied < targetCuts) {
          entry.cutsApplied += 1;
          let targetIdx =
            typeof it.cutPieceIndex === "number" && it.cutPieceIndex >= 0 && it.cutPieceIndex < entry.pieces.length
              ? it.cutPieceIndex
              : 0;
          if (typeof it.cutPieceIndex !== "number" || it.cutPieceIndex < 0) {
            // Pick largest piece
            let maxSc = -1;
            entry.pieces.forEach((p, idx) => {
              if (p.sliceScale > maxSc) {
                maxSc = p.sliceScale;
                targetIdx = idx;
              }
            });
          }

          const targetPiece = entry.pieces[targetIdx];
          if (!targetPiece) break;

          const basePos = targetPiece.mesh.position.clone();
          this.scene.remove(targetPiece.mesh);

          const isFirstCut = !!targetPiece.isWhole;
          const nextScale = isFirstCut ? 0.86 : Math.max(0.5, targetPiece.sliceScale * 0.84);
          const medallion = !isFirstCut;

          const leftMesh = this.buildCutPieceMesh(it.kind, -1, 1, medallion);
          const rightMesh = this.buildCutPieceMesh(it.kind, 1, 1, medallion);
          leftMesh.scale.setScalar(nextScale);
          rightMesh.scale.setScalar(nextScale);

          const cutAngle = typeof it.cutAngle === "number" ? it.cutAngle : this.userKnifeYaw;
          // Knife blade runs along (cos(cutAngle), -sin(cutAngle)), while piece cut plane runs along local Z;
          // rotating pieces by cutAngle + PI/2 aligns the cut seam EXACTLY with the knife blade!
          const pieceRotY = cutAngle + Math.PI * 0.5;
          const sepDir = new THREE.Vector3(Math.cos(pieceRotY), 0, -Math.sin(pieceRotY)).normalize();
          const initSplit = 0.055 * nextScale;

          const targetRotZL = typeof leftMesh.userData.restRotZ === "number" ? leftMesh.userData.restRotZ : 0;
          const targetRotZR = typeof rightMesh.userData.restRotZ === "number" ? rightMesh.userData.restRotZ : 0;

          leftMesh.position.set(basePos.x - sepDir.x * initSplit, basePos.y, basePos.z - sepDir.z * initSplit);
          rightMesh.position.set(basePos.x + sepDir.x * initSplit, basePos.y, basePos.z + sepDir.z * initSplit);
          leftMesh.rotation.set(0, pieceRotY, isFirstCut ? 0 : targetRotZL * 0.65);
          rightMesh.rotation.set(0, pieceRotY, isFirstCut ? 0 : targetRotZR * 0.65);

          this.scene.add(leftMesh);
          this.scene.add(rightMesh);

          const force = Math.max(0.6, Math.min(2.2, it.cutForce || 1.0));
          const spreadSpd = (isFirstCut ? 0.019 : 0.016) * force;
          const hopY = (isFirstCut ? 0.052 : 0.038) + force * 0.012;

          const pieceA = {
            mesh: leftMesh,
            sliceScale: nextScale,
            isWhole: false,
            targetRotX: 0,
            targetRotZ: targetRotZL,
            vx: -sepDir.x * spreadSpd,
            vy: hopY,
            vz: -sepDir.z * spreadSpd,
            vrx: 0,
            vry: 0,
            vrz: 0
          };
          const pieceB = {
            mesh: rightMesh,
            sliceScale: nextScale,
            isWhole: false,
            targetRotX: 0,
            targetRotZ: targetRotZR,
            vx: sepDir.x * spreadSpd,
            vy: hopY,
            vz: sepDir.z * spreadSpd,
            vrx: 0,
            vry: 0,
            vrz: 0
          };

          entry.pieces.splice(targetIdx, 1, pieceA, pieceB);
          // Gently trim any remaining oversized sibling pieces so the whole chopped pile gets visibly finer per click
          for (let s = 0; s < entry.pieces.length; s++) {
            const sib = entry.pieces[s];
            if (sib !== pieceA && sib !== pieceB && sib.sliceScale > nextScale * 1.1) {
              sib.sliceScale = Math.max(0.5, sib.sliceScale * 0.92);
              sib.mesh.scale.setScalar(sib.sliceScale);
            }
          }
          it.cutPieceIndex = -1;
        }

        // Update 3D physics for all pieces of this ingredient
        if (entry.pieces.length === 1 && entry.pieces[0].isWhole) {
          const pc = entry.pieces[0];
          if (it.held) {
            pc.mesh.position.set(it.wx, it.wy, it.wz);
            pc.mesh.scale.setScalar(1.08);
          } else {
            const targetSurf = this.surfaceYAt(it.wx, it.wz) + cfg.halfH;
            if (it.thrownByMe || it.fromFriend) {
              this.stepItemBallistics(it, cfg.halfH);
            } else {
              it.wvy = (it.wvy || 0) - 0.011;
              it.wy = (it.wy || targetSurf + 0.5) + it.wvy;
              if (it.wy <= targetSurf) {
                it.wy = targetSurf;
                it.wvy = Math.abs(it.wvy) > 0.025 ? -it.wvy * 0.36 : 0;
              }
            }
            pc.mesh.position.set(it.wx, it.wy, it.wz);
            pc.mesh.rotation.y = it.rot || 0;
            pc.mesh.rotation.z = (it.thrownByMe || it.fromFriend) ? Math.max(-0.45, Math.min(0.45, -(it.vx3d || 0) * 1.1)) : 0;
            pc.mesh.scale.setScalar(1);
          }
          const scr = this.projectWorldToScreen(pc.mesh.position);
          it.screenX = scr.x;
          it.screenY = scr.y;
          it.onBoard = this.isPointOnBoard(it.wx, it.wz);
        } else {
          if (it.thrownByMe || it.fromFriend) {
            this.stepItemBallistics(it, 0.16);
          }
          const avg = new THREE.Vector3();
          entry.pieces.forEach((hf, idx) => {
            const baseHalfH = (hf.mesh && hf.mesh.userData && hf.mesh.userData.baseHalfH) || 0.14;
            const restOffsetY = baseHalfH * (hf.sliceScale || 1);
            const trx = typeof hf.targetRotX === "number" ? hf.targetRotX : 0;
            const trz = typeof hf.targetRotZ === "number" ? hf.targetRotZ : 0;

            if (it.plating) {
              const slotBaseAng = ((it.targetSlot || 0) / 3) * Math.PI * 2;
              const slotRad = 0.24;
              const pieceAng = slotBaseAng + (idx / Math.max(1, entry.pieces.length)) * 1.4 - 0.7;
              const pieceRad = entry.pieces.length > 1 ? 0.14 + (idx % 3) * 0.08 : 0.0;
              const tx = PLATE_POS.x + Math.cos(slotBaseAng) * slotRad + Math.cos(pieceAng) * pieceRad;
              const tz = PLATE_POS.z + Math.sin(slotBaseAng) * slotRad + Math.sin(pieceAng) * pieceRad;
              const targetY = COUNTER_TOP_Y + 0.12 + restOffsetY + Math.min(0.14, idx * 0.014);
              hf.mesh.position.x += (tx - hf.mesh.position.x) * 0.22;
              hf.mesh.position.z += (tz - hf.mesh.position.z) * 0.22;
              hf.mesh.position.y += (targetY - hf.mesh.position.y) * 0.22;
              // Keep exact cut size (sliceScale) and settle flat on the plate
              hf.mesh.rotation.x += (trx - hf.mesh.rotation.x) * 0.22;
              hf.mesh.rotation.z += (trz - hf.mesh.rotation.z) * 0.22;
            } else if (it.held) {
              const offsetAngle = (idx / Math.max(1, entry.pieces.length)) * Math.PI * 2;
              const ox = entry.pieces.length > 1 ? Math.cos(offsetAngle) * 0.22 : 0;
              const oz = entry.pieces.length > 1 ? Math.sin(offsetAngle) * 0.22 : 0;
              hf.mesh.position.set(it.wx + ox, it.wy, it.wz + oz);
              hf.mesh.rotation.x += (trx - hf.mesh.rotation.x) * 0.22;
              hf.mesh.rotation.z += (trz - hf.mesh.rotation.z) * 0.22;
            } else if (it.thrownByMe || it.fromFriend) {
              const offsetAngle = (idx / Math.max(1, entry.pieces.length)) * Math.PI * 2;
              const ox = entry.pieces.length > 1 ? Math.cos(offsetAngle) * 0.18 : 0;
              const oz = entry.pieces.length > 1 ? Math.sin(offsetAngle) * 0.18 : 0;
              hf.mesh.position.set(it.wx + ox, Math.max(BOARD_TOP_Y + restOffsetY, it.wy), it.wz + oz);
              hf.mesh.rotation.x += (trx - hf.mesh.rotation.x) * 0.22;
              hf.mesh.rotation.z += (trz - hf.mesh.rotation.z) * 0.22;
            } else {
              hf.vy -= 0.011;
              hf.mesh.position.x += hf.vx;
              hf.mesh.position.y += hf.vy;
              hf.mesh.position.z += hf.vz;
              // Smoothly tip each slice/half onto its stable flat resting side as it lands
              hf.mesh.rotation.x += (trx - hf.mesh.rotation.x) * 0.18;
              hf.mesh.rotation.z += (trz - hf.mesh.rotation.z) * 0.2;

              const sy = this.surfaceYAt(hf.mesh.position.x, hf.mesh.position.z) + restOffsetY;
              if (hf.mesh.position.y <= sy) {
                hf.mesh.position.y = sy;
                hf.vy = Math.abs(hf.vy) > 0.032 ? -hf.vy * 0.24 : 0;
                hf.vx *= 0.72;
                hf.vz *= 0.72;
                if (Math.hypot(hf.vx, hf.vz) < 0.001) {
                  hf.vx = 0;
                  hf.vz = 0;
                }
                if (Math.abs(hf.vy) < 0.01) {
                  hf.mesh.rotation.x += (trx - hf.mesh.rotation.x) * 0.35;
                  hf.mesh.rotation.z += (trz - hf.mesh.rotation.z) * 0.35;
                }
              }
            }
            avg.add(hf.mesh.position);
          });
          if (entry.pieces.length) avg.divideScalar(entry.pieces.length);
          it.wx = avg.x;
          it.wz = avg.z;
          const scr = this.projectWorldToScreen(avg);
          it.screenX = scr.x;
          it.screenY = scr.y;
          it.onBoard = entry.pieces.some((hf) => this.isPointOnBoard(hf.mesh.position.x, hf.mesh.position.z));
        }
      }

      // Remove stale 3D meshes no longer in state.kitchen.items
      this.vegEntries.forEach((entry, id) => {
        if (!activeIds.has(id)) {
          if (entry.pieces) entry.pieces.forEach((p) => this.scene.remove(p.mesh));
          this.vegEntries.delete(id);
        }
      });

      this.syncPlateVisuals(order);
    }

    lockPlatedItem(itemId) {
      const entry = this.vegEntries.get(itemId);
      if (!entry || !entry.pieces) return;
      entry.pieces.forEach((hf) => {
        this.plateMeshes.push(hf.mesh);
      });
      this.vegEntries.delete(itemId);
    }

    syncPlateVisuals(order) {
      const doneCount = order ? order.done.filter(Boolean).length : 0;
      const orderKey = order ? order.name : "";
      if (orderKey !== this.lastPlateOrderKey || doneCount === 0) {
        if (this.plateMeshes.length && (doneCount === 0 || orderKey !== this.lastPlateOrderKey)) {
          this.plateMeshes.forEach((m) => this.scene.remove(m));
          this.plateMeshes = [];
        }
        this.lastPlateOrderKey = orderKey;
      }
    }

    spawnChopParticles(wx, wy, wz, kind) {
      const cfg = VEG_CONFIG[kind] || VEG_CONFIG.tomato;
      const pMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(cfg.splash),
        roughness: 0.2
      });
      const pGeo = new THREE.SphereGeometry(0.055, 8, 8);
      for (let i = 0; i < 18; i++) {
        const mesh = new THREE.Mesh(pGeo, pMat);
        mesh.position.set(wx, wy + 0.15, wz);
        const a = Math.random() * Math.PI * 2;
        const spd = 0.04 + Math.random() * 0.12;
        this.scene.add(mesh);
        this.particles3D.push({
          mesh,
          vx: Math.cos(a) * spd,
          vy: 0.07 + Math.random() * 0.13,
          vz: Math.sin(a) * spd,
          life: 32 + Math.floor(Math.random() * 14)
        });
      }
    }

    updateAndRender(items, order, mode) {
      if (!this.initialized || !this.active) return;

      this.syncItems(items, order, mode);

      // Smoothly move 3D Chef Knife + run chop-down cutting animation
      if (this.knifeGroup) {
        this.knifeGroup.visible = mode === "cut" || this.knifeHeld;
        const dx = this.knifeTargetPos.x - this.knifePrevPos.x;
        const dz = this.knifeTargetPos.z - this.knifePrevPos.z;
        const speed = Math.hypot(dx, dz);

        let chopDip = 0;
        let chopPitch = 0;
        if (this.knifeChopTimer > 0) {
          this.knifeChopTimer -= 1;
          const phase = this.knifeChopTimer / 12;
          chopDip = Math.sin(phase * Math.PI) * 0.45;
          chopPitch = Math.sin(phase * Math.PI) * 0.35;
        }

        const hoverY = this.knifeHeld ? BOARD_TOP_Y + 0.44 : BOARD_TOP_Y + 0.68;
        this.knifeGroup.position.x += (this.knifeTargetPos.x - this.knifeGroup.position.x) * 0.45;
        this.knifeGroup.position.z += (this.knifeTargetPos.z - this.knifeGroup.position.z) * 0.45;
        this.knifeGroup.position.y += (hoverY - chopDip - this.knifeGroup.position.y) * 0.42;

        const baseYaw = this.userKnifeYaw;
        const targetYaw = speed > 0.02 ? baseYaw + Math.max(-0.35, Math.min(0.35, dx * 0.7 - dz * 0.3)) : baseYaw;
        this.knifeGroup.rotation.y += (targetYaw - this.knifeGroup.rotation.y) * 0.3;
        this.knifeGroup.rotation.z = -0.06 - chopPitch;
        this.knifePrevPos.copy(this.knifeTargetPos);
      }

      // 3D particles physics & cleanup
      for (let i = this.particles3D.length - 1; i >= 0; i--) {
        const p = this.particles3D[i];
        p.vy -= 0.01;
        p.mesh.position.x += p.vx;
        p.mesh.position.y += p.vy;
        p.mesh.position.z += p.vz;
        const sy = this.surfaceYAt(p.mesh.position.x, p.mesh.position.z) + 0.04;
        if (p.mesh.position.y <= sy) {
          p.mesh.position.y = sy;
          p.vy = -p.vy * 0.35;
          p.vx *= 0.75;
          p.vz *= 0.75;
        }
        p.life -= 1;
        if (p.life < 10) p.mesh.scale.setScalar(Math.max(0.05, p.life / 10));
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          this.particles3D.splice(i, 1);
        }
      }

      this.renderer.render(this.scene, this.camera);
    }

    rotateKnife(deltaRad) {
      this.userKnifeYaw = (this.userKnifeYaw || 2.38) + deltaRad;
    }

    getBladeSegmentWorld() {
      const yaw = this.knifeGroup ? this.knifeGroup.rotation.y : this.userKnifeYaw;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const kx = this.knifeTargetPos.x;
      const kz = this.knifeTargetPos.z;
      return {
        hx: kx + 0.48 * cosY,
        hz: kz - 0.48 * sinY,
        tx: kx + 1.62 * cosY,
        tz: kz - 1.62 * sinY
      };
    }

    findClosestPieceToSegment(hx, hz, tx, tz, items, maxRadius) {
      let hitItem = null;
      let hitPieceIdx = -1;
      let hitPos = null;
      let bestScore = -Infinity;
      const segDx = tx - hx;
      const segDz = tz - hz;
      const segLen2 = segDx * segDx + segDz * segDz || 0.0001;

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.plating) continue;
        const entry = this.vegEntries.get(it.id);
        const cfg = VEG_CONFIG[it.kind] || VEG_CONFIG.tomato;
        const reach = Math.max(0.55, (maxRadius || cfg.radius) + 0.35);

        const checkPos = (pos, pieceIdx, pieceScale) => {
          const t = Math.max(0, Math.min(1, ((pos.x - hx) * segDx + (pos.z - hz) * segDz) / segLen2));
          const cx = hx + t * segDx;
          const cz = hz + t * segDz;
          const d = Math.hypot(pos.x - cx, pos.z - cz);
          if (d <= reach) {
            // Prefer largest piece within blade reach so big chunks dice down cleanly
            const score = (pieceScale || 1) * 10 - d;
            if (score > bestScore) {
              bestScore = score;
              hitItem = it;
              hitPieceIdx = pieceIdx;
              hitPos = pos;
            }
          }
        };

        if (entry && entry.pieces && entry.pieces.length) {
          for (let p = 0; p < entry.pieces.length; p++) {
            checkPos(entry.pieces[p].mesh.position, p, entry.pieces[p].sliceScale);
          }
        } else {
          checkPos(new THREE.Vector3(it.wx || 0, BOARD_TOP_Y, it.wz || 0), 0, 1);
        }
      }
      return hitItem ? { item: hitItem, pieceIndex: hitPieceIdx, pos: hitPos } : null;
    }

    findClosestPieceHit(pt, items, maxRadius) {
      let hitItem = null;
      let hitPieceIdx = -1;
      let hitPos = null;
      let bestDist = Infinity;

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.plating) continue;
        const entry = this.vegEntries.get(it.id);
        const cfg = VEG_CONFIG[it.kind] || VEG_CONFIG.tomato;
        const reach = (maxRadius || cfg.radius) + 0.28;

        if (entry && entry.pieces && entry.pieces.length) {
          for (let p = 0; p < entry.pieces.length; p++) {
            const pos = entry.pieces[p].mesh.position;
            const d = Math.hypot(pt.x - pos.x, pt.z - pos.z);
            if (d <= reach && d < bestDist) {
              bestDist = d;
              hitItem = it;
              hitPieceIdx = p;
              hitPos = pos;
            }
          }
        } else {
          const d = Math.hypot(pt.x - (it.wx || 0), pt.z - (it.wz || 0));
          if (d <= reach && d < bestDist) {
            bestDist = d;
            hitItem = it;
            hitPieceIdx = 0;
            hitPos = new THREE.Vector3(it.wx || 0, BOARD_TOP_Y, it.wz || 0);
          }
        }
      }
      return hitItem ? { item: hitItem, pieceIndex: hitPieceIdx, pos: hitPos } : null;
    }

    handlePointerDown(clientX, clientY, items, mode) {
      if (!this.initialized) return { action: "none" };
      this.downScreenPos = { x: clientX, y: clientY };
      this.didDrag = false;
      this.pendingVegDrag = null;

      const pt = this.raycastPlane(clientX, clientY, BOARD_TOP_Y + 0.25);
      if (!pt) return { action: "none" };

      const hit = this.findClosestPieceHit(pt, items, 0.52);
      const hitItem = hit ? hit.item : null;

      // In toss mode or off-board items, grab immediately for dragging
      if (hitItem && (mode === "toss" || !this.isPointOnBoard(hit.pos.x, hit.pos.z))) {
        this.draggedVegId = hitItem.id;
        this.dragVegOffset.set(hitItem.wx - pt.x, 0, hitItem.wz - pt.z);
        this.dragSamples = [{ x: pt.x, z: pt.z, t: performance.now() }];
        return { action: "drag_veg", item: hitItem };
      }

      // If pointer starts on an ingredient on the board, promote to drag if user drags (>= 8px)
      if (hitItem) {
        this.pendingVegDrag = {
          id: hitItem.id,
          offsetX: hitItem.wx - pt.x,
          offsetZ: hitItem.wz - pt.z
        };
      }

      // Move knife handle to cursor; cutting waits until click release (never cuts on drag!)
      this.knifeHeld = true;
      this.knifeTargetPos.set(pt.x, BOARD_TOP_Y + 0.44, pt.z);
      this.knifePrevPos.copy(this.knifeTargetPos);
      return { action: "move_knife" };
    }

    handlePointerMove(clientX, clientY, items, mode) {
      if (!this.initialized) return { action: "none" };
      if (this.downScreenPos && !this.didDrag) {
        if (Math.hypot(clientX - this.downScreenPos.x, clientY - this.downScreenPos.y) >= 8) {
          this.didDrag = true;
        }
      }

      const pt = this.raycastPlane(clientX, clientY, BOARD_TOP_Y + 0.25);
      if (!pt) return { action: "none" };

      // Promote pending vegetable press into active drag once pointer moves >= 8px
      if (this.didDrag && this.pendingVegDrag && this.draggedVegId === null) {
        const pItem = items.find((x) => x.id === this.pendingVegDrag.id);
        if (pItem && !pItem.plating) {
          this.draggedVegId = pItem.id;
          this.dragVegOffset.set(this.pendingVegDrag.offsetX, 0, this.pendingVegDrag.offsetZ);
          this.dragSamples = [{ x: pItem.wx, z: pItem.wz, t: performance.now() }];
          this.knifeHeld = false;
          this.pendingVegDrag = null;
          return { action: "start_drag_veg", item: pItem };
        }
        this.pendingVegDrag = null;
      }

      if (this.draggedVegId !== null) {
        const it = items.find((x) => x.id === this.draggedVegId);
        if (it) {
          it.wx = Math.max(-4.6, Math.min(5.25, pt.x + this.dragVegOffset.x));
          it.wz = Math.max(-2.2, Math.min(2.2, pt.z + this.dragVegOffset.z));
          it.wy = BOARD_TOP_Y + 0.65;
          it.xNorm = Math.max(0.02, Math.min(0.98, it.wx / 10 + 0.5));
          it.yNorm = Math.max(0.12, Math.min(0.82, (it.wz + 1.95) / 4.2 * 0.44 + 0.24));
          this.dragSamples.push({ x: it.wx, z: it.wz, t: performance.now() });
          if (this.dragSamples.length > 6) this.dragSamples.shift();
          return { action: "dragging_veg", item: it };
        }
      }

      // Move knife smoothly without cutting while dragging!
      this.knifeTargetPos.set(
        Math.max(-5.2, Math.min(5.2, pt.x)),
        BOARD_TOP_Y + 0.44,
        Math.max(-2.4, Math.min(2.5, pt.z))
      );
      return { action: "hover" };
    }

    handlePointerUp(items, mode) {
      const wasClick = !this.didDrag;
      this.knifeHeld = false;
      this.pendingVegDrag = null;
      this.downScreenPos = null;
      this.didDrag = false;

      if (this.draggedVegId !== null) {
        const it = items.find((x) => x.id === this.draggedVegId);
        const samples = this.dragSamples.slice();
        this.draggedVegId = null;
        this.dragSamples = [];
        if (it) {
          it.held = false;
          let vx = 0;
          let vz = 0;
          if (samples.length >= 2) {
            const last = samples[samples.length - 1];
            const first = samples[Math.max(0, samples.length - 4)];
            const dt = Math.max(16, last.t - first.t);
            const frames = dt / 16.67;
            vx = (last.x - first.x) / frames;
            vz = (last.z - first.z) / frames;
          }
          // 1. Dropped onto 3D Porcelain Serving Plate
          const distToPlate = Math.hypot(it.wx - PLATE_POS.x, it.wz - PLATE_POS.z);
          if (distToPlate <= 1.25) {
            it.wvy = -0.02;
            return { action: "plate_veg", item: it };
          }
          // 2. Dragged & thrown toward left/right side to pass to other screen
          const farLeft = it.wx < -3.75;
          const farRight = it.wx > 4.9;
          if (farLeft || farRight || (Math.abs(vx) > 0.14 && Math.abs(it.wx) > 2.0)) {
            const dir = (farLeft || vx < 0) ? -1 : 1;
            const spd3d = Math.max(0.32, Math.min(0.48, Math.abs(vx) * 1.15 || 0.35));
            const speed = Math.max(0.032, Math.min(0.048, spd3d / 10.6));
            return {
              action: "toss_veg",
              item: it,
              vxNorm: dir * speed,
              vyNorm: -0.012,
              vx3d: dir * spd3d,
              vz3d: Math.max(-0.07, Math.min(0.07, vz * 0.6)),
              wvy: 0.14
            };
          }
          it.wvy = -0.015;
          return { action: "drop_veg", item: it };
        }
      }

      // Click-to-cut ONLY when clicking (not dragging) and knife blade touches ingredient!
      if (wasClick && (mode || this.knifeMode) === "cut") {
        const now = performance.now();
        const bladeSeg = this.getBladeSegmentWorld();
        const hit = this.findClosestPieceToSegment(bladeSeg.hx, bladeSeg.hz, bladeSeg.tx, bladeSeg.tz, items, 0.48);
        if (hit && now - (hit.item.lastCutAt || 0) >= 120) {
          if (!this.isPointOnBoard(hit.pos.x, hit.pos.z)) {
            return { action: "need_board", item: hit.item };
          }
          this.knifeChopTimer = 12;
          this.spawnChopParticles(hit.pos.x, BOARD_TOP_Y, hit.pos.z, hit.item.kind);
          const sHeel = this.projectWorldToScreen(new THREE.Vector3(bladeSeg.hx, BOARD_TOP_Y + 0.15, bladeSeg.hz));
          const sTip = this.projectWorldToScreen(new THREE.Vector3(bladeSeg.tx, BOARD_TOP_Y + 0.15, bladeSeg.tz));
          return {
            action: "cut_hit",
            item: hit.item,
            pieceIndex: hit.pieceIndex,
            cutAngle: this.knifeGroup ? this.knifeGroup.rotation.y : this.userKnifeYaw,
            cutForce: 1.15,
            slashStart: sHeel,
            slashEnd: sTip
          };
        }
      }
      return { action: "none" };
    }

    setActive(flag) {
      this.active = !!flag;
      if (this.canvas) this.canvas.hidden = !this.active;
      if (!this.active) {
        this.vegEntries.forEach((entry) => {
          if (entry.pieces) entry.pieces.forEach((p) => this.scene.remove(p.mesh));
        });
        this.vegEntries.clear();
        this.plateMeshes.forEach((m) => this.scene.remove(m));
        this.plateMeshes = [];
        this.particles3D.forEach((p) => this.scene.remove(p.mesh));
        this.particles3D = [];
      } else {
        this.resize();
      }
    }

    resize() {
      if (!this.initialized || !this.renderer || !this.camera) return;
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }
  }

  window.QVFKitchen3D = ChaoticKitchen3D;
})();
