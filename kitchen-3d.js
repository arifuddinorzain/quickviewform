"use strict";

(function () {
  if (typeof window === "undefined") return;

  const BOARD_HALF_W = 3.2;
  const BOARD_HALF_D = 1.95;
  const BOARD_CENTER_Z = 0.1;
  const BOARD_TOP_Y = 0.22;
  const COUNTER_TOP_Y = -0.02;
  const PAN_FLOOR_Y = 0.22;
  const PAN_CONTAIN_R = 1.62;
  const PAN_MAX_FLIP_Y = PAN_FLOOR_Y + 1.8;
  const PLATE_POS = { x: 4.35, y: 0.06, z: 0.65 };
  const ROLLABLE_SPHERICAL = new Set(["tomato", "onion", "potato", "avocado", "lettuce"]);
  const ROLLABLE_CYLINDER = new Set(["cucumber", "carrot", "corn", "eggplant"]);

  const VEG_CONFIG = {
    cucumber: { name: "Cucumber", color: 0x15803d, splash: "#86efac", radius: 0.56, halfH: 0.26 },
    tomato:   { name: "Tomato",   color: 0xdc2626, splash: "#fca5a5", radius: 0.44, halfH: 0.34 },
    carrot:   { name: "Carrot",   color: 0xea580c, splash: "#fdba74", radius: 0.52, halfH: 0.24 },
    lettuce:  { name: "Lettuce",  color: 0x22c55e, splash: "#bbf7d0", radius: 0.48, halfH: 0.36 },
    onion:    { name: "Onion",    color: 0x7e22ce, splash: "#e9d5ff", radius: 0.42, halfH: 0.35 },
    cheese:   { name: "Cheese",   color: 0xfacc15, splash: "#fef08a", radius: 0.46, halfH: 0.24 },
    mushroom: { name: "Mushroom", color: 0x92400e, splash: "#fde68a", radius: 0.42, halfH: 0.32 },
    pepper:   { name: "Pepper",   color: 0x10b981, splash: "#a7f3d0", radius: 0.44, halfH: 0.34 },
    broccoli: { name: "Broccoli", color: 0x166534, splash: "#86efac", radius: 0.46, halfH: 0.32 },
    corn:     { name: "Corn",     color: 0xfacc15, splash: "#fef08a", radius: 0.54, halfH: 0.24 },
    eggplant: { name: "Eggplant", color: 0x581c87, splash: "#e9d5ff", radius: 0.54, halfH: 0.27 },
    avocado:  { name: "Avocado",  color: 0x365314, splash: "#bef264", radius: 0.45, halfH: 0.3 },
    potato:   { name: "Potato",   color: 0xa16207, splash: "#fef3c7", radius: 0.46, halfH: 0.3 },
    meat:     { name: "Meat",     color: 0xb91c1c, splash: "#fca5a5", radius: 0.5,  halfH: 0.16 },
    chicken:  { name: "Chicken",  color: 0xd97706, splash: "#fde68a", radius: 0.5,  halfH: 0.24 }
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
      } else if (kind === "broccoli") {
        ctx.fillStyle = "#166534";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 160; i++) {
          ctx.fillStyle = i % 2 === 0 ? "#14532d" : "#22c55e";
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 3 + Math.random() * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "corn") {
        ctx.fillStyle = "#eab308";
        ctx.fillRect(0, 0, s, s);
        const cols = 14;
        const rows = 16;
        const cw = s / cols;
        const rh = s / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = c * cw + (r % 2) * (cw * 0.5);
            const y = r * rh;
            ctx.fillStyle = (r + c) % 3 === 0 ? "#fef08a" : "#facc15";
            ctx.beginPath();
            ctx.ellipse((x + cw * 0.5) % s, y + rh * 0.5, cw * 0.42, rh * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(161, 98, 7, 0.35)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      } else if (kind === "eggplant") {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, "#4c1d95");
        g.addColorStop(0.5, "#6b21a8");
        g.addColorStop(1, "#3b0764");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      } else if (kind === "avocado") {
        ctx.fillStyle = "#1e3a1e";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(15, 28, 12, 0.45)" : "rgba(77, 124, 15, 0.25)";
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 2 + Math.random() * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "potato") {
        ctx.fillStyle = "#c29b61";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 120; i++) {
          ctx.fillStyle = i % 3 === 0 ? "rgba(92, 60, 24, 0.45)" : "rgba(254, 243, 199, 0.2)";
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 1.5 + Math.random() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "meat") {
        const g = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.1, s * 0.5, s * 0.5, s * 0.65);
        g.addColorStop(0, "#dc2626");
        g.addColorStop(0.75, "#991b1b");
        g.addColorStop(1, "#7c2d12");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        // White marbling streaks
        ctx.strokeStyle = "rgba(254, 242, 242, 0.72)";
        ctx.lineWidth = 4;
        for (let m = 0; m < 10; m++) {
          ctx.beginPath();
          const sx = Math.random() * s;
          const sy = Math.random() * s;
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + 28, sy - 16, sx + 56, sy + 12);
          ctx.stroke();
        }
      } else if (kind === "chicken") {
        const g = ctx.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, "#f59e0b");
        g.addColorStop(0.55, "#d97706");
        g.addColorStop(1, "#92400e");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 140; i++) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(120, 53, 15, 0.35)" : "rgba(254, 243, 199, 0.22)";
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 1.5 + Math.random() * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, s, s);
      }
    }, 1, 1);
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
      } else if (kind === "broccoli") {
        ctx.fillStyle = "#15803d";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#bbf7d0";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#4ade80";
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(c + Math.cos(a) * s * 0.25, c + Math.sin(a) * s * 0.25, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "corn") {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#eab308";
          ctx.beginPath();
          ctx.arc(c + Math.cos(a) * s * 0.38, c + Math.sin(a) * s * 0.38, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.11, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "eggplant") {
        ctx.fillStyle = "#581c87";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#fefce8";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f5f5dc";
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.fillStyle = "#d6b88d";
          ctx.beginPath();
          ctx.arc(c + Math.cos(a) * s * 0.24, c + Math.sin(a) * s * 0.24, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "avocado") {
        ctx.fillStyle = "#1e3a1e";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#bef264";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ecfccb";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#78350f";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(c - s * 0.05, c - s * 0.05, s * 0.05, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "potato") {
        ctx.fillStyle = "#a16207";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "meat") {
        ctx.fillStyle = "#7f1d1d";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.43, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fca5a5";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 245, 245, 0.85)";
        ctx.lineWidth = 4;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(c + Math.cos(a) * s * 0.08, c + Math.sin(a) * s * 0.08);
          ctx.lineTo(c + Math.cos(a + 0.35) * s * 0.34, c + Math.sin(a + 0.35) * s * 0.34);
          ctx.stroke();
        }
      } else if (kind === "chicken") {
        ctx.fillStyle = "#b45309";
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e7e5e4";
        ctx.beginPath();
        ctx.arc(c, c, s * 0.1, 0, Math.PI * 2);
        ctx.fill();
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

  function createFlameTexture(isGas) {
    return makeCanvasTexture(128, (ctx, s) => {
      ctx.clearRect(0, 0, s, s);
      const cx = s * 0.5;
      // Soft wispy teardrop flame gradient (zero hard edges)
      for (let layer = 0; layer < 4; layer++) {
        const oy = s * (0.64 - layer * 0.11);
        const rx = s * (0.36 - layer * 0.065);
        const ry = s * (0.36 + layer * 0.055);
        ctx.save();
        ctx.translate(cx, oy);
        ctx.scale(1, ry / Math.max(1, rx));
        const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
        if (isGas) {
          if (layer === 0) {
            grad.addColorStop(0, "rgba(224, 247, 255, 0.95)");
            grad.addColorStop(0.42, "rgba(56, 189, 248, 0.72)");
            grad.addColorStop(0.78, "rgba(249, 115, 22, 0.35)");
            grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          } else {
            grad.addColorStop(0, "rgba(254, 240, 138, 0.55)");
            grad.addColorStop(0.55, "rgba(249, 115, 22, 0.36)");
            grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          }
        } else {
          if (layer === 0) {
            grad.addColorStop(0, "rgba(255, 253, 228, 0.95)");
            grad.addColorStop(0.32, "rgba(253, 224, 71, 0.85)");
            grad.addColorStop(0.66, "rgba(249, 115, 22, 0.52)");
            grad.addColorStop(1, "rgba(220, 38, 38, 0)");
          } else {
            grad.addColorStop(0, "rgba(253, 186, 116, 0.45)");
            grad.addColorStop(0.55, "rgba(234, 88, 12, 0.32)");
            grad.addColorStop(1, "rgba(185, 28, 28, 0)");
          }
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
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

      this.panMode = false;
      this.panAnim = 0;
      this.panFlipTimer = 0;
      this.panSteamTick = 0;
      this.panCurX = 0;
      this.panCurZ = BOARD_CENTER_Z;
      this.panTargetX = 0;
      this.panTargetZ = BOARD_CENTER_Z;
      this.panHandleTargetYaw = -0.36;
      this.panHandleYaw = -0.36;
      this.panDragLagX = 0;
      this.panDragLagZ = 0;
      this.oilLevel = 0;
      this.oilTarget = 0;
      this.oilPourTimer = 0;
      this.flameBoost = 0;
      this.flameTongues = [];
      this.boardGroup = null;
      this.panGroup = null;
      this.panHandleGroup = null;
      this.panOilMesh = null;
      this.panOilMat = null;
      this.panFlameGroup = null;
      this.panFireLight = null;
      this.sharedSteamGeo = null;
      this.sharedOilDropGeo = null;
      this.sharedChopGeo = null;
      this.dirtyFrames = 14;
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
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
      this.sharedSteamGeo = new THREE.SphereGeometry(0.085, 8, 8);
      this.sharedOilDropGeo = new THREE.SphereGeometry(0.055, 7, 7);
      this.sharedChopGeo = new THREE.SphereGeometry(0.055, 8, 8);

      this.buildLights();
      this.buildTexturesAndMaterials();
      this.buildEnvironment();
      this.buildKnife();

      this.initialized = true;
      this.dirtyFrames = 14;
      return true;
    }

    buildLights() {
      const hemi = new THREE.HemisphereLight(0xfff8eb, 0x3b2a1c, 0.78);
      this.scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfffbeb, 1.38);
      key.position.set(-4.2, 9.2, 4.6);
      key.castShadow = true;
      key.shadow.mapSize.width = 1024;
      key.shadow.mapSize.height = 1024;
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
      ["cucumber", "carrot", "onion", "cheese", "lettuce", "broccoli", "corn", "eggplant", "avocado", "potato", "meat", "chicken"].forEach((k) => {
        this.textures[k] = createSkinTexture(k);
      });
      this.textures.flame = createFlameTexture(false);
      this.textures.gasJet = createFlameTexture(true);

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

      // Thick Oak Butcher-Block Cutting Board (inside swappable group)
      this.boardGroup = new THREE.Group();
      this.boardGroup.position.set(0, 0, BOARD_CENTER_Z);
      this.scene.add(this.boardGroup);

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
      board.position.set(0, BOARD_TOP_Y - 0.12, 0);
      board.castShadow = true;
      board.receiveShadow = true;
      this.boardGroup.add(board);

      // Dark rubber corner feet under cutting board
      const footGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.04, 12);
      const footMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
      [
        [-2.85, -1.7], [2.85, -1.7], [-2.85, 1.7], [2.85, 1.7]
      ].forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(footGeo, footMat);
        foot.position.set(fx, COUNTER_TOP_Y + 0.01, fz);
        this.boardGroup.add(foot);
      });

      // 3D Sizzling Cast-Iron / Non-Stick Frying Pan (swaps in on middle-click)
      this.panGroup = new THREE.Group();
      this.panGroup.position.set(0, 0, BOARD_CENTER_Z);
      this.panGroup.visible = false;
      this.panGroup.scale.setScalar(0.01);
      this.scene.add(this.panGroup);

      // Turned skillet profile raised slightly above counter so burner flames sit underneath
      const panPts = [
        new THREE.Vector2(0, 0.14),
        new THREE.Vector2(1.66, 0.14),
        new THREE.Vector2(1.94, 0.24),
        new THREE.Vector2(2.24, 0.64),
        new THREE.Vector2(2.34, 0.7),
        new THREE.Vector2(2.16, 0.7),
        new THREE.Vector2(1.85, PAN_FLOOR_Y + 0.06),
        new THREE.Vector2(1.62, PAN_FLOOR_Y),
        new THREE.Vector2(0, PAN_FLOOR_Y)
      ];
      const panGeo = new THREE.LatheGeometry(panPts, 48);
      const panMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.36,
        metalness: 0.68
      });
      const panBody = new THREE.Mesh(panGeo, panMat);
      panBody.castShadow = true;
      panBody.receiveShadow = true;
      this.panGroup.add(panBody);

      // Dark matte non-stick interior sear surface
      const searMat = new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.44,
        metalness: 0.35
      });
      const searDisc = new THREE.Mesh(new THREE.CircleGeometry(1.62, 42), searMat);
      searDisc.rotation.x = -Math.PI * 0.5;
      searDisc.position.y = PAN_FLOOR_Y + 0.005;
      searDisc.receiveShadow = true;
      this.panGroup.add(searDisc);

      // Shimmering golden cooking oil layer inside the pan (appears & grows on pressing Q)
      this.panOilMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.2,
        transparent: true,
        opacity: 0
      });
      this.panOilMesh = new THREE.Mesh(new THREE.CircleGeometry(1.52, 40), this.panOilMat);
      this.panOilMesh.rotation.x = -Math.PI * 0.5;
      this.panOilMesh.position.y = PAN_FLOOR_Y + 0.012;
      this.panOilMesh.scale.setScalar(0.01);
      this.panOilMesh.visible = false;
      this.panGroup.add(this.panOilMesh);

      // Soft feathered volumetric gas flames strictly BELOW skillet bottom (no sharp cones!)
      this.panFlameGroup = new THREE.Group();
      this.panGroup.add(this.panFlameGroup);
      this.flameTongues = [];
      const gasPlumeMat = new THREE.MeshBasicMaterial({
        map: this.textures.gasJet,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const jetPlaneGeo = new THREE.PlaneGeometry(0.56, 1.05);
      for (let fi = 0; fi < 16; fi++) {
        const ang = (fi / 16) * Math.PI * 2;
        const wrap = new THREE.Group();
        wrap.position.set(Math.cos(ang) * 1.48, 0.01, Math.sin(ang) * 1.48);
        wrap.rotation.y = -ang;

        // Crossed horizontal & tilted gas flame plumes peeking smoothly under the skillet rim
        const plumeA = new THREE.Mesh(jetPlaneGeo, gasPlumeMat);
        plumeA.rotation.x = Math.PI * 0.5;
        plumeA.rotation.z = -Math.PI * 0.5;
        plumeA.position.set(0.48, 0.02, 0);
        wrap.add(plumeA);

        const plumeB = new THREE.Mesh(jetPlaneGeo, gasPlumeMat);
        plumeB.rotation.z = -1.42;
        plumeB.position.set(0.48, 0.03, 0);
        wrap.add(plumeB);

        this.panFlameGroup.add(wrap);
        this.flameTongues.push({ wrap, ang, phase: fi * 0.72, baseScale: 0.88 + (fi % 3) * 0.14 });
      }
      this.panFireLight = new THREE.PointLight(0xff7a18, 0, 9);
      this.panFireLight.position.set(0, 0.05, 0);
      this.panGroup.add(this.panFireLight);

      // Steel collar & ergonomic insulated handle that swivels smoothly toward cursor
      this.panHandleGroup = new THREE.Group();
      this.panHandleGroup.rotation.y = -0.36;
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.36, 14),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 })
      );
      collar.rotation.z = Math.PI * 0.5 + 0.18;
      collar.position.set(-2.34, 0.65, 0);
      collar.castShadow = true;
      this.panHandleGroup.add(collar);

      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.125, 1.48, 16),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.12 })
      );
      grip.rotation.z = Math.PI * 0.5 + 0.14;
      grip.position.set(-3.16, 0.8, 0);
      grip.castShadow = true;
      this.panHandleGroup.add(grip);

      const endLoop = new THREE.Mesh(
        new THREE.TorusGeometry(0.07, 0.025, 10, 18),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.8 })
      );
      endLoop.rotation.x = Math.PI * 0.5;
      endLoop.position.set(-3.92, 0.9, 0);
      this.panHandleGroup.add(endLoop);
      this.panGroup.add(this.panHandleGroup);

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
        // Real tapered orange carrot: thick rounded shoulder at -X with lush leafy sprigs, pointy tip at +X
        const bodyGeo = new THREE.CylinderGeometry(0.055, 0.22, 0.96, 22);
        const bodyMat = new THREE.MeshStandardMaterial({
          map: this.textures.carrot,
          roughness: 0.44
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.rotation.z = -Math.PI * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        grp.add(body);

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), bodyMat);
        shoulder.position.x = -0.48;
        shoulder.scale.set(0.45, 1, 1);
        shoulder.castShadow = true;
        grp.add(shoulder);

        const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), bodyMat);
        tipCap.position.x = 0.48;
        tipCap.scale.set(1.5, 1, 1);
        tipCap.castShadow = true;
        grp.add(tipCap);

        const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
        const frondMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.62 });
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const oy = Math.sin(ang) * 0.055;
          const oz = Math.cos(ang) * 0.055;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.34, 8), stemMat);
          stem.position.set(-0.62, oy * 1.4, oz * 1.4);
          stem.rotation.set(0, oz * 2.2, Math.PI * 0.5 + oy * 2.2);
          stem.castShadow = true;
          grp.add(stem);

          const frond = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), frondMat);
          frond.position.set(-0.77, oy * 2.2, oz * 2.2);
          frond.scale.set(1.55, 0.72, 0.85);
          frond.castShadow = true;
          grp.add(frond);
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
      } else if (kind === "broccoli") {
        const stalkMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.5 });
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.48, 16), stalkMat);
        stalk.rotation.z = -Math.PI * 0.5;
        stalk.position.x = -0.14;
        stalk.castShadow = true;
        grp.add(stalk);

        const headMat = new THREE.MeshStandardMaterial({ map: this.textures.broccoli, roughness: 0.65 });
        const florets = [
          [0.14, 0, 0, 0.24], [0.22, 0.14, 0.12, 0.18], [0.22, 0.14, -0.12, 0.18],
          [0.22, -0.12, 0.14, 0.17], [0.22, -0.12, -0.14, 0.17], [0.32, 0.02, 0, 0.19]
        ];
        florets.forEach(([fx, fy, fz, fr]) => {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(fr, 14, 12), headMat);
          fl.position.set(fx, fy, fz);
          fl.castShadow = true;
          fl.receiveShadow = true;
          grp.add(fl);
        });
      } else if (kind === "corn") {
        const cobMat = new THREE.MeshStandardMaterial({ map: this.textures.corn, roughness: 0.34 });
        const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.94, 22), cobMat);
        cob.rotation.z = -Math.PI * 0.5;
        cob.castShadow = true;
        cob.receiveShadow = true;
        grp.add(cob);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), cobMat);
        tip.position.x = 0.47;
        tip.scale.set(0.9, 1, 1);
        grp.add(tip);

        const huskMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.48, side: THREE.DoubleSide });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.3;
          const husk = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.58, 8, 1, true), huskMat);
          husk.rotation.z = -Math.PI * 0.5 + Math.sin(a) * 0.18;
          husk.rotation.y = Math.cos(a) * 0.18;
          husk.position.set(-0.24, Math.sin(a) * 0.07, Math.cos(a) * 0.07);
          husk.castShadow = true;
          grp.add(husk);
        }
      } else if (kind === "eggplant") {
        const pts = [
          new THREE.Vector2(0, -0.46),
          new THREE.Vector2(0.16, -0.36),
          new THREE.Vector2(0.24, -0.05),
          new THREE.Vector2(0.31, 0.24),
          new THREE.Vector2(0.25, 0.44),
          new THREE.Vector2(0, 0.5)
        ];
        const geo = new THREE.LatheGeometry(pts, 24);
        const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.textures.eggplant, roughness: 0.18 }));
        body.rotation.z = -Math.PI * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        grp.add(body);

        const capMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 });
        const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 6), capMat);
        calyx.rotation.z = -Math.PI * 0.5;
        calyx.position.x = -0.44;
        grp.add(calyx);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.18, 8), capMat);
        stem.rotation.z = Math.PI * 0.42;
        stem.position.set(-0.58, 0.04, 0);
        grp.add(stem);
      } else if (kind === "avocado") {
        const pts = [
          new THREE.Vector2(0, -0.42),
          new THREE.Vector2(0.17, -0.3),
          new THREE.Vector2(0.26, -0.02),
          new THREE.Vector2(0.32, 0.2),
          new THREE.Vector2(0.24, 0.38),
          new THREE.Vector2(0, 0.43)
        ];
        const geo = new THREE.LatheGeometry(pts, 24);
        const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.textures.avocado, roughness: 0.58 }));
        body.rotation.z = -Math.PI * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        grp.add(body);
      } else if (kind === "potato") {
        const potMat = new THREE.MeshStandardMaterial({ map: this.textures.potato, roughness: 0.72 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 16), potMat);
        body.scale.set(1.25, 0.82, 0.96);
        body.castShadow = true;
        body.receiveShadow = true;
        grp.add(body);
      } else if (kind === "meat") {
        // Thick marbled ribeye steak cut slab
        const sh = new THREE.Shape();
        sh.moveTo(-0.46, -0.14);
        sh.bezierCurveTo(-0.52, 0.24, -0.12, 0.34, 0.22, 0.26);
        sh.bezierCurveTo(0.5, 0.18, 0.54, -0.18, 0.26, -0.28);
        sh.bezierCurveTo(-0.08, -0.36, -0.4, -0.3, -0.46, -0.14);
        const geo = new THREE.ExtrudeGeometry(sh, {
          depth: 0.22,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.04,
          bevelSegments: 3
        });
        geo.translate(0, 0, -0.11);
        geo.rotateX(Math.PI * 0.5);
        const mat = new THREE.MeshStandardMaterial({ map: this.textures.meat, roughness: 0.34 });
        const steak = new THREE.Mesh(geo, mat);
        steak.castShadow = true;
        steak.receiveShadow = true;
        grp.add(steak);

        // Cream fat rim cap strip
        const rimMat = new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.45 });
        const marbling = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), rimMat);
        marbling.position.set(0.14, 0.11, 0.04);
        marbling.scale.set(1.8, 0.35, 0.65);
        grp.add(marbling);
      } else if (kind === "chicken") {
        // Golden roasted chicken drumstick lying horizontally with creamy bone knuckle
        const pts = [
          new THREE.Vector2(0, -0.44),
          new THREE.Vector2(0.2, -0.36),
          new THREE.Vector2(0.27, -0.14),
          new THREE.Vector2(0.22, 0.08),
          new THREE.Vector2(0.1, 0.28),
          new THREE.Vector2(0.055, 0.34),
          new THREE.Vector2(0, 0.34)
        ];
        const skinMat = new THREE.MeshStandardMaterial({ map: this.textures.chicken, roughness: 0.36 });
        const leg = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), skinMat);
        leg.rotation.z = -Math.PI * 0.5;
        leg.position.x = -0.05;
        leg.castShadow = true;
        leg.receiveShadow = true;
        grp.add(leg);

        const boneMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.45 });
        const boneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.3, 14), boneMat);
        boneShaft.rotation.z = -Math.PI * 0.5;
        boneShaft.position.x = 0.36;
        boneShaft.castShadow = true;
        grp.add(boneShaft);

        [-0.04, 0.04].forEach((kz) => {
          const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), boneMat);
          knuckle.position.set(0.51, 0, kz);
          knuckle.castShadow = true;
          grp.add(knuckle);
        });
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
        roughness: kind === "tomato" || kind === "pepper" || kind === "eggplant" ? 0.18 : 0.45
      });
      const sc = sliceScale || 1;
      const restTiltZ = -sideSign * Math.PI * 0.5;
      const isLongCyl = kind === "cucumber" || kind === "carrot" || kind === "corn" || kind === "eggplant";

      if (isMedallion) {
        // Real 3D flat slice/wedge for cuts 2..5 (round slices for veggies, triangular wedge for cheese)
        const r = (isLongCyl
          ? (kind === "cucumber" ? 0.23 : kind === "eggplant" ? 0.25 : 0.21) * Math.max(0.45, sc)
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
      } else if (isLongCyl) {
        // First cut: two horizontal half-cylinder segments lying naturally on the board
        const r = (kind === "cucumber" ? 0.23 : kind === "eggplant" ? 0.25 : 0.2) * Math.max(0.26, sc);
        const len = 0.44 * sc;
        const outerR = kind === "carrot"
          ? (sideSign > 0 ? r * 0.36 : r * 0.96)
          : kind === "eggplant"
          ? (sideSign > 0 ? r * 1.12 : r * 0.72)
          : r * 0.94;
        // Align radiusBottom (=r) at x=0 cut seam and radiusTop (=outerR) at outer tip
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(outerR, r, len, 22), skinMat);
        cyl.rotation.z = sideSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        cyl.position.x = sideSign * len * 0.5;
        cyl.castShadow = true;
        cyl.receiveShadow = true;
        grp.add(cyl);

        const cutCap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.99, 22), cutMat);
        cutCap.rotation.y = sideSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        cutCap.position.x = sideSign * 0.004;
        grp.add(cutCap);

        const endCap = new THREE.Mesh(new THREE.SphereGeometry(outerR, 16, 10), skinMat);
        endCap.position.x = sideSign * (len - 0.02);
        endCap.scale.set(kind === "carrot" && sideSign > 0 ? 1.4 : 0.65, 1, 1);
        grp.add(endCap);

        grp.userData.baseHalfH = Math.max(r, outerR);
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
      if (this.panMode) {
        const px = this.panCurX || 0;
        const pz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
        const d = Math.hypot(wx - px, wz - pz);
        return d <= 2.15 ? PAN_FLOOR_Y : COUNTER_TOP_Y;
      }
      return this.isPointOnBoard(wx, wz) ? BOARD_TOP_Y : COUNTER_TOP_Y;
    }

    toggleFryPan(items) {
      this.wakeRender(28);
      this.panMode = !this.panMode;
      this.knifeHeld = false;
      this.pendingVegDrag = null;
      this.draggedVegId = null;
      this.panCurX = 0;
      this.panCurZ = BOARD_CENTER_Z;
      this.panTargetX = 0;
      this.panTargetZ = BOARD_CENTER_Z;

      if (this.panMode) {
        this.panFlipTimer = 14;
        if (Array.isArray(items)) {
          const loose = items.filter((it) => !it.plating && !it.held && !it.thrownByMe);
          loose.forEach((it, idx) => {
            const ang = idx * 2.39996 + Math.random() * 0.45;
            const r = loose.length <= 1 ? 0.15 : 0.32 + (idx / Math.max(1, loose.length - 1)) * 0.95;
            const tx = Math.cos(ang) * r;
            const tz = BOARD_CENTER_Z + Math.sin(ang) * r;
            const entry = this.vegEntries.get(it.id);
            const flight = 18;
            if (entry && entry.pieces && (entry.pieces.length > 1 || !entry.pieces[0].isWhole)) {
              entry.pieces.forEach((hf, pi) => {
                const subAng = ang + (pi / Math.max(1, entry.pieces.length)) * 1.1;
                const subR = Math.min(PAN_CONTAIN_R - 0.15, r + (pi % 2) * 0.18);
                const ptx = Math.cos(subAng) * subR;
                const ptz = BOARD_CENTER_Z + Math.sin(subAng) * subR;
                hf.vx = (ptx - hf.mesh.position.x) / flight;
                hf.vz = (ptz - hf.mesh.position.z) / flight;
                hf.vy = 0.21 + Math.random() * 0.08;
              });
            } else {
              it.wvx = (tx - (it.wx || 0)) / flight;
              it.wvz = (tz - (it.wz || BOARD_CENTER_Z)) / flight;
              it.wvy = 0.24 + Math.random() * 0.07;
            }
          });
        }
      } else {
        // Hop ingredients softly back down onto the returning wooden cutting board
        this.panFlipTimer = 10;
        if (Array.isArray(items)) {
          items.forEach((it) => {
            if (it.plating || it.held || it.thrownByMe) return;
            const entry = this.vegEntries.get(it.id);
            if (entry && entry.pieces && (entry.pieces.length > 1 || !entry.pieces[0].isWhole)) {
              entry.pieces.forEach((hf) => {
                hf.vy = 0.12 + Math.random() * 0.04;
              });
            } else {
              it.wvy = 0.14 + Math.random() * 0.04;
            }
          });
        }
      }
      return this.panMode;
    }

    triggerPanToss(items) {
      if (!this.panMode || !Array.isArray(items)) return false;
      this.wakeRender(28);
      this.panFlipTimer = 20;
      const pcx = this.panCurX || 0;
      const pcz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
      const flipAxisBase = new THREE.Vector3(
        Math.sin(this.panHandleYaw || 0),
        0,
        Math.cos(this.panHandleYaw || 0)
      ).normalize();

      items.forEach((it) => {
        if (it.plating || it.held || it.thrownByMe) return;
        const entry = this.vegEntries.get(it.id);
        if (entry && entry.pieces && (entry.pieces.length > 1 || !entry.pieces[0].isWhole)) {
          entry.pieces.forEach((hf) => {
            const curY = hf.mesh.position.y;
            const headroom = Math.max(0, PAN_MAX_FLIP_Y - curY);
            if (headroom > 0.25) {
              const maxVy = Math.sqrt(2 * 0.014 * headroom);
              const desiredVy = 0.18 + Math.random() * 0.05;
              hf.vy = Math.max(hf.vy || 0, Math.min(desiredVy, maxVy));
              if (!hf.airFlipSpin) {
                hf.airFlipSpin = (Math.random() > 0.45 ? 1 : -1) * (0.28 + Math.random() * 0.14);
                hf.vryFlip = (Math.random() - 0.5) * 0.06;
              }
            }
            hf.vx += (pcx - hf.mesh.position.x) * 0.04 + (Math.random() - 0.5) * 0.035;
            hf.vz += (pcz - hf.mesh.position.z) * 0.04 + (Math.random() - 0.5) * 0.035;
          });
        } else {
          const curY = it.wy || PAN_FLOOR_Y;
          const headroom = Math.max(0, PAN_MAX_FLIP_Y - curY);
          if (headroom > 0.25) {
            const maxVy = Math.sqrt(2 * 0.017 * headroom);
            const desiredVy = 0.21 + Math.random() * 0.04;
            it.wvy = Math.max(it.wvy || 0, Math.min(desiredVy, maxVy));
            if (!it.airFlipSpin) {
              it.airFlipSpin = (Math.random() > 0.45 ? 1 : -1) * (0.28 + Math.random() * 0.12);
              it.airFlipAxis = flipAxisBase.clone().add(
                new THREE.Vector3((Math.random() - 0.5) * 0.45, 0, (Math.random() - 0.5) * 0.45)
              ).normalize();
            }
          }
          it.wvx = (it.wvx || 0) + (pcx - (it.wx || 0)) * 0.04 + (Math.random() - 0.5) * 0.035;
          it.wvz = (it.wvz || 0) + (pcz - (it.wz || pcz)) * 0.04 + (Math.random() - 0.5) * 0.035;
        }
      });

      for (let s = 0; s < 10; s++) {
        const ang = Math.random() * Math.PI * 2;
        this.spawnPanFireParticle(
          pcx + Math.cos(ang) * 2.36,
          0.16,
          pcz + Math.sin(ang) * 2.36,
          1.35,
          Math.cos(ang) * 0.035,
          Math.sin(ang) * 0.035,
          s % 2 === 0
        );
      }
      return true;
    }

    addCookingOil(items) {
      if (!this.panMode) return false;
      this.wakeRender(32);
      this.oilTarget = Math.min(1.0, (this.oilTarget || 0) + 0.55);
      this.oilPourTimer = 26;
      this.flameBoost = Math.min(1.8, (this.flameBoost || 0) + 1.15);

      const pcx = this.panCurX || 0;
      const pcz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
      // Golden oil droplets falling straight into the pan + hot sizzle sparks
      const oilDropMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        roughness: 0.1
      });
      const dropGeo = new THREE.SphereGeometry(0.06, 8, 8);
      // Immediate roaring ember + fire burst around the outer pan rim on pouring oil
      for (let f = 0; f < 24; f++) {
        const ang = (f / 24) * Math.PI * 2 + Math.random() * 0.25;
        this.spawnPanFireParticle(
          pcx + Math.cos(ang) * 2.38,
          0.16,
          pcz + Math.sin(ang) * 2.38,
          1.8,
          Math.cos(ang) * 0.045,
          Math.sin(ang) * 0.045,
          f % 3 === 0
        );
      }
      // Subtle sizzle hop on ingredients inside the oiled pan
      if (Array.isArray(items)) {
        items.forEach((it) => {
          if (it.plating || it.held || it.thrownByMe) return;
          const entry = this.vegEntries.get(it.id);
          if (entry && entry.pieces && (entry.pieces.length > 1 || !entry.pieces[0].isWhole)) {
            entry.pieces.forEach((hf) => {
              if ((hf.vy || 0) < 0.05) hf.vy = 0.06 + Math.random() * 0.04;
            });
          } else if ((it.wvy || 0) < 0.05) {
            it.wvy = 0.07 + Math.random() * 0.04;
          }
        });
      }
      return true;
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
          it.wy = typeof it.wy === "number" ? it.wy : surfY + cfg.halfH + 1.05;
          it.wvy = typeof it.wvy === "number" ? it.wvy : -0.02;
          it.wvx = typeof it.wvx === "number" ? it.wvx : (Math.random() - 0.5) * 0.045;
          it.wvz = typeof it.wvz === "number" ? it.wvz : (Math.random() - 0.5) * 0.035;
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
            if (it.thrownByMe || it.fromFriend) {
              this.stepItemBallistics(it, cfg.halfH);
              pc.mesh.position.set(it.wx, it.wy, it.wz);
              const spinSpeed = Math.max(-0.22, Math.min(0.22, -(it.vx3d || 0) * 0.45));
              if (Math.abs(spinSpeed) > 0.002) {
                pc.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), spinSpeed));
              }
            } else {
              const targetSurf = this.surfaceYAt(it.wx, it.wz) + cfg.halfH;
              it.wvx = typeof it.wvx === "number" ? it.wvx : 0;
              it.wvz = typeof it.wvz === "number" ? it.wvz : 0;
              it.wvy = (typeof it.wvy === "number" ? it.wvy : 0) - 0.017;

              const prevX = it.wx;
              const prevZ = it.wz;
              it.wx += it.wvx;
              it.wz += it.wvz;
              it.wy = (typeof it.wy === "number" ? it.wy : targetSurf + 0.6) + it.wvy;

              // Keep whole veggies comfortably within visible tabletop bounds
              if (it.wx < -4.4) {
                it.wx = -4.4;
                it.wvx = Math.abs(it.wvx) * 0.45;
              } else if (it.wx > 4.7) {
                it.wx = 4.7;
                it.wvx = -Math.abs(it.wvx) * 0.45;
              }
              if (it.wz < -1.85) {
                it.wz = -1.85;
                it.wvz = Math.abs(it.wvz) * 0.45;
              } else if (it.wz > 1.95) {
                it.wz = 1.95;
                it.wvz = -Math.abs(it.wvz) * 0.45;
              }

              const newSurf = this.surfaceYAt(it.wx, it.wz) + cfg.halfH;
              if (this.panMode && it.wy > PAN_MAX_FLIP_Y + cfg.halfH) {
                it.wy = PAN_MAX_FLIP_Y + cfg.halfH;
                if (it.wvy > 0) it.wvy = 0;
              }
              if (this.panMode) {
                // Keep ingredients cradled inside the moving curved skillet walls
                const pcx = this.panCurX || 0;
                const pcz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
                const pdx = it.wx - pcx;
                const pdz = it.wz - pcz;
                const pr = Math.hypot(pdx, pdz);
                if (pr > PAN_CONTAIN_R && pr < 2.35) {
                  const nx = pdx / pr;
                  const nz = pdz / pr;
                  it.wx = pcx + nx * PAN_CONTAIN_R;
                  it.wz = pcz + nz * PAN_CONTAIN_R;
                  const dot = it.wvx * nx + it.wvz * nz;
                  if (dot > 0) {
                    it.wvx -= 1.45 * dot * nx;
                    it.wvz -= 1.45 * dot * nz;
                  }
                }
              }
              const isRound = ROLLABLE_SPHERICAL.has(it.kind);
              const isCyl = ROLLABLE_CYLINDER.has(it.kind);
              const grounded = it.wy <= newSurf;

              if (grounded) {
                const impactVy = it.wvy;
                it.wy = newSurf;
                it.airFlipSpin = 0;
                const bounce = isRound ? 0.36 : isCyl ? 0.28 : 0.22;
                it.wvy = Math.abs(impactVy) > 0.036 ? -impactVy * bounce : 0;

                // Sizzle pop when cooking inside the hot pan
                const pcx = this.panCurX || 0;
                const pcz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
                if (this.panMode && Math.hypot(it.wx - pcx, it.wz - pcz) <= PAN_CONTAIN_R + 0.1 && Math.random() < 0.04) {
                  it.wvy = 0.025 + Math.random() * 0.02;
                }

                // Subtle real contact kick when hitting board vertically so round items roll naturally
                if (impactVy < -0.08 && Math.hypot(it.wvx, it.wvz) < 0.015 && (isRound || isCyl)) {
                  const kickAng = Math.random() * Math.PI * 2;
                  const kickSpd = 0.02 + Math.random() * 0.018;
                  it.wvx += Math.cos(kickAng) * kickSpd;
                  it.wvz += Math.sin(kickAng) * kickSpd;
                }

                const friction = isRound ? 0.952 : isCyl ? 0.942 : 0.78;
                it.wvx *= friction;
                it.wvz *= friction;
                if (Math.hypot(it.wvx, it.wvz) < 0.001) {
                  it.wvx = 0;
                  it.wvz = 0;
                }
              } else {
                // Mid-air skillet flip somersault when tossed in pan + light air drag
                if (it.airFlipSpin) {
                  const axis = it.airFlipAxis || new THREE.Vector3(1, 0, 0);
                  pc.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, it.airFlipSpin));
                }
                it.wvx *= 0.994;
                it.wvz *= 0.994;
              }

              const stepX = it.wx - prevX;
              const stepZ = it.wz - prevZ;
              const dist = Math.hypot(stepX, stepZ);
              if (dist > 0.0002) {
                if (isRound) {
                  const rollAxis = new THREE.Vector3(stepZ, 0, -stepX).normalize();
                  pc.mesh.quaternion.premultiply(
                    new THREE.Quaternion().setFromAxisAngle(rollAxis, dist / Math.max(0.18, cfg.halfH))
                  );
                } else if (isCyl) {
                  // Roll cylinder smoothly around its own barrel axis (never end-over-end headstands)
                  const axisX = new THREE.Vector3(1, 0, 0).applyQuaternion(pc.mesh.quaternion);
                  axisX.y = 0;
                  if (axisX.lengthSq() > 0.0005) {
                    axisX.normalize();
                    const perpDist = stepZ * axisX.x - stepX * axisX.z;
                    pc.mesh.quaternion.premultiply(
                      new THREE.Quaternion().setFromAxisAngle(axisX, perpDist / Math.max(0.16, cfg.halfH))
                    );
                  }
                }
              }

              pc.mesh.position.set(it.wx, it.wy, it.wz);
            }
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
              hf.vy -= this.panMode ? 0.014 : 0.011;
              hf.mesh.position.x += hf.vx;
              hf.mesh.position.y += hf.vy;
              hf.mesh.position.z += hf.vz;
              if (this.panMode && hf.mesh.position.y > PAN_MAX_FLIP_Y + restOffsetY) {
                hf.mesh.position.y = PAN_MAX_FLIP_Y + restOffsetY;
                if (hf.vy > 0) hf.vy = 0;
              }
              const sy = this.surfaceYAt(hf.mesh.position.x, hf.mesh.position.z) + restOffsetY;
              const isAirFlip = Math.abs(hf.airFlipSpin || 0) > 0.01 && hf.mesh.position.y > sy + 0.05;
              if (isAirFlip) {
                hf.mesh.rotation.x += hf.airFlipSpin;
                hf.mesh.rotation.y += hf.vryFlip || 0.03;
              } else {
                const cycles = Math.round(hf.mesh.rotation.x / (Math.PI * 2));
                const settledTrx = cycles * Math.PI * 2 + trx;
                hf.mesh.rotation.x += (settledTrx - hf.mesh.rotation.x) * 0.22;
                hf.mesh.rotation.z += (trz - hf.mesh.rotation.z) * 0.22;
              }
              if (this.panMode) {
                const pcx = this.panCurX || 0;
                const pcz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
                const pdx = hf.mesh.position.x - pcx;
                const pdz = hf.mesh.position.z - pcz;
                const pr = Math.hypot(pdx, pdz);
                if (pr > PAN_CONTAIN_R && pr < 2.35) {
                  const nx = pdx / pr;
                  const nz = pdz / pr;
                  hf.mesh.position.x = pcx + nx * PAN_CONTAIN_R;
                  hf.mesh.position.z = pcz + nz * PAN_CONTAIN_R;
                  const dot = hf.vx * nx + hf.vz * nz;
                  if (dot > 0) {
                    hf.vx -= 1.4 * dot * nx;
                    hf.vz -= 1.4 * dot * nz;
                  }
                }
              }
              if (hf.mesh.position.y <= sy) {
                hf.mesh.position.y = sy;
                hf.airFlipSpin = 0;
                hf.vy = Math.abs(hf.vy) > 0.032 ? -hf.vy * 0.24 : 0;
                hf.vx *= 0.72;
                hf.vz *= 0.72;
                const pcx = this.panCurX || 0;
                const pcz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
                if (this.panMode && Math.hypot(hf.mesh.position.x - pcx, hf.mesh.position.z - pcz) <= PAN_CONTAIN_R + 0.1 && Math.random() < 0.055) {
                  hf.vy = 0.02 + Math.random() * 0.02;
                }
                if (Math.hypot(hf.vx, hf.vz) < 0.001) {
                  hf.vx = 0;
                  hf.vz = 0;
                }
                if (Math.abs(hf.vy) < 0.01) {
                  const cycles = Math.round(hf.mesh.rotation.x / (Math.PI * 2));
                  hf.mesh.rotation.x += (cycles * Math.PI * 2 + trx - hf.mesh.rotation.x) * 0.35;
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
      const pGeo = this.sharedChopGeo || new THREE.SphereGeometry(0.055, 8, 8);
      for (let i = 0; i < 18; i++) {
        const mesh = new THREE.Mesh(pGeo, pMat);
        mesh.position.set(wx, wy + 0.15, wz);
        const a = Math.random() * Math.PI * 2;
        const spd = 0.04 + Math.random() * 0.12;
        this.scene.add(mesh);
        this.particles3D.push({
          mesh,
          disposeMat: i === 0,
          vx: Math.cos(a) * spd,
          vy: 0.07 + Math.random() * 0.13,
          vz: Math.sin(a) * spd,
          life: 32 + Math.floor(Math.random() * 14)
        });
      }
    }

    spawnPanSteamParticle(wx, wy, wz) {
      const puffMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        transparent: true,
        opacity: 0.42
      });
      const mesh = new THREE.Mesh(this.sharedSteamGeo || new THREE.SphereGeometry(0.085, 8, 8), puffMat);
      mesh.scale.setScalar(0.85 + Math.random() * 0.5);
      mesh.position.set(wx, wy + 0.08, wz);
      this.scene.add(mesh);
      this.particles3D.push({
        mesh,
        isSteam: true,
        disposeMat: true,
        vx: (Math.random() - 0.5) * 0.015,
        vy: 0.024 + Math.random() * 0.016,
        vz: (Math.random() - 0.5) * 0.015,
        life: 36 + Math.floor(Math.random() * 14)
      });
    }

    spawnPanFireParticle(wx, wy, wz, power, draftX, draftZ, isEmber) {
      if (this.particles3D.length > 95) return;
      const mat = new THREE.SpriteMaterial({
        map: this.textures.flame,
        color: isEmber ? 0xfef08a : 0xffedd5,
        transparent: true,
        opacity: isEmber ? 0.95 : 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(wx, wy, wz);
      const baseSize = isEmber ? (0.11 + Math.random() * 0.07) : (0.34 + Math.random() * 0.24) * Math.min(1.85, 0.75 + power * 0.45);
      sprite.scale.set(baseSize, baseSize * (isEmber ? 1 : 1.35), 1);
      this.scene.add(sprite);
      const maxLife = isEmber ? (24 + Math.floor(Math.random() * 16)) : (20 + Math.floor(Math.random() * 12));
      this.particles3D.push({
        mesh: sprite,
        isFire: !isEmber,
        isEmber: !!isEmber,
        disposeMat: true,
        baseSize,
        buoyancy: isEmber ? 0.0012 : (0.0024 + power * 0.0012),
        seed: Math.random() * Math.PI * 2,
        vx: (draftX || 0) + (Math.random() - 0.5) * (isEmber ? 0.045 : 0.025),
        vy: isEmber ? (0.055 + Math.random() * 0.055 * power) : (0.022 + Math.random() * 0.02 * power),
        vz: (draftZ || 0) + (Math.random() - 0.5) * (isEmber ? 0.045 : 0.025),
        life: maxLife,
        maxLife
      });
    }

    wakeRender(frames) {
      this.dirtyFrames = Math.max(this.dirtyFrames || 0, frames || 8);
    }

    isIdle(items) {
      if (!this.initialized || !this.active) return true;
      if (this.panMode || this.panAnim > 0.002 || this.knifeChopTimer > 0 || this.panFlipTimer > 0 || this.oilPourTimer > 0) return false;
      if (this.draggedVegId !== null || this.particles3D.length > 0 || this.dirtyFrames > 0) return false;
      if (this.knifeGroup) {
        const kx = Math.abs(this.knifeTargetPos.x - this.knifeGroup.position.x);
        const kz = Math.abs(this.knifeTargetPos.z - this.knifeGroup.position.z);
        const kyDiff = Math.abs((this.knifeHeld ? BOARD_TOP_Y + 0.44 : BOARD_TOP_Y + 0.68) - this.knifeGroup.position.y);
        if (kx > 0.003 || kz > 0.003 || kyDiff > 0.003) return false;
      }
      if (Array.isArray(items)) {
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (!this.vegEntries.has(it.id)) return false;
          if (it.plating || it.held || it.thrownByMe || it.fromFriend) return false;
          if (Math.abs(it.wvx || 0) > 0.001 || Math.abs(it.wvy || 0) > 0.001 || Math.abs(it.wvz || 0) > 0.001) return false;
          const entry = this.vegEntries.get(it.id);
          if (entry && entry.pieces) {
            for (let p = 0; p < entry.pieces.length; p++) {
              const pc = entry.pieces[p];
              if (Math.abs(pc.vx || 0) > 0.001 || Math.abs(pc.vy || 0) > 0.001 || Math.abs(pc.vz || 0) > 0.001) return false;
            }
          }
        }
      }
      return true;
    }

    updateAndRender(items, order, mode) {
      if (!this.initialized || !this.active) return;
      if (this.dirtyFrames > 0) this.dirtyFrames -= 1;
      if (this.isIdle(items)) return;

      // Animate smooth Chopping Board <-> Frying Pan swap + chef pan-toss flip
      const targetPan = this.panMode ? 1 : 0;
      this.panAnim += (targetPan - this.panAnim) * 0.16;
      if (Math.abs(targetPan - this.panAnim) < 0.002) this.panAnim = targetPan;

      if (this.boardGroup) {
        const tB = Math.max(0, 1 - this.panAnim * 1.65);
        this.boardGroup.visible = tB > 0.01;
        if (this.boardGroup.visible) {
          const easeB = tB * tB * (3 - 2 * tB);
          this.boardGroup.scale.setScalar(Math.max(0.02, easeB));
          this.boardGroup.position.y = -(1 - easeB) * 0.45;
          this.boardGroup.rotation.y = -(1 - easeB) * 0.42;
        }
      }

      if (this.panGroup) {
        const tP = Math.max(0, Math.min(1, (this.panAnim - 0.15) / 0.85));
        this.panGroup.visible = tP > 0.01;
        if (this.panGroup.visible) {
          // Elastic pop-in curve + smooth cursor-following sauté glide & handle aim
          const inv = 1 - tP;
          const elastic = 1 + 2.2 * Math.pow(-inv, 3) + 1.2 * Math.pow(-inv, 2);
          this.panGroup.scale.setScalar(Math.max(0.02, elastic));

          const prevPanX = this.panCurX;
          const prevPanZ = this.panCurZ;
          this.panCurX += (this.panTargetX - this.panCurX) * 0.18;
          this.panCurZ += (this.panTargetZ - this.panCurZ) * 0.18;
          const panDx = this.panCurX - prevPanX;
          const panDz = this.panCurZ - prevPanZ;
          this.panDragLagX += (-panDx * 3.4 - this.panDragLagX) * 0.22;
          this.panDragLagZ += (-panDz * 3.4 - this.panDragLagZ) * 0.22;

          // Sauté inertia: moving the pan nudges ingredients inside to glide with the skillet
          if (this.panMode && (Math.abs(panDx) > 0.002 || Math.abs(panDz) > 0.002) && Array.isArray(items)) {
            items.forEach((it) => {
              if (it.plating || it.held || it.thrownByMe) return;
              const entry = this.vegEntries.get(it.id);
              if (entry && entry.pieces && (entry.pieces.length > 1 || !entry.pieces[0].isWhole)) {
                entry.pieces.forEach((hf) => {
                  hf.vx += panDx * 0.45;
                  hf.vz += panDz * 0.45;
                });
              } else {
                it.wvx = (it.wvx || 0) + panDx * 0.45;
                it.wvz = (it.wvz || 0) + panDz * 0.45;
              }
            });
          }

          let flipY = -(1 - tP) * 0.42;
          let flipRotZ = Math.max(-0.14, Math.min(0.14, -panDx * 0.85));
          let flipRotX = Math.max(-0.12, Math.min(0.12, panDz * 0.85));
          if (this.panFlipTimer > 0) {
            this.panFlipTimer -= 1;
            const ph = this.panFlipTimer / 16;
            const arc = Math.sin(ph * Math.PI);
            flipY += arc * 0.22;
            flipRotZ += arc * -0.14;
            flipRotX += arc * 0.08;
          }
          const introYaw = (1 - tP) * 0.55;
          this.panGroup.position.set(this.panCurX, flipY, this.panCurZ);
          this.panGroup.rotation.set(flipRotX, introYaw, flipRotZ);

          if (this.panHandleGroup) {
            let yawDiff = this.panHandleTargetYaw - introYaw - this.panHandleYaw;
            while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
            while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
            this.panHandleYaw += yawDiff * 0.26;
            this.panHandleGroup.rotation.y = this.panHandleYaw;
          }
        }
      }

      if (this.panMode) {
        this.panSteamTick += 1;
        // Animate golden cooking oil pool inside pan
        if (this.oilPourTimer > 0) {
          this.oilPourTimer -= 1;
          if (this.oilPourTimer % 2 === 0) {
            const pcx = this.panCurX || 0;
            const pcz = typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z;
            const drop = new THREE.Mesh(
              this.sharedOilDropGeo || new THREE.SphereGeometry(0.055, 7, 7),
              new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.12 })
            );
            drop.position.set(pcx + (Math.random() - 0.5) * 0.2, 1.55, pcz + (Math.random() - 0.5) * 0.2);
            this.scene.add(drop);
            this.particles3D.push({
              mesh: drop,
              disposeMat: true,
              vx: (Math.random() - 0.5) * 0.02,
              vy: -0.07,
              vz: (Math.random() - 0.5) * 0.02,
              life: 24
            });
          }
        }
        this.oilLevel += (this.oilTarget - this.oilLevel) * 0.12;
        this.flameBoost = Math.max(0, this.flameBoost - 0.008);

        if (this.panOilMesh && this.panOilMat) {
          this.panOilMesh.visible = this.oilLevel > 0.01;
          if (this.panOilMesh.visible) {
            const scOil = 0.25 + this.oilLevel * 0.75 + Math.sin(this.panSteamTick * 0.25) * 0.02;
            this.panOilMesh.scale.setScalar(scOil);
            this.panOilMat.opacity = Math.min(0.76, 0.25 + this.oilLevel * 0.55);
          }
        }

        // Animate soft physics-driven gas plumes below pan + buoyant rising flames/embers around outer rim
        const flamePower = 0.65 + this.oilLevel * 0.68 + this.flameBoost * 0.98;
        const flipGust = this.panFlipTimer > 0 ? Math.sin((this.panFlipTimer / 20) * Math.PI) * 0.45 : 0;
        if (this.flameTongues && this.flameTongues.length) {
          this.flameTongues.forEach((ft, idx) => {
            const flick = 0.84 + Math.sin(this.panSteamTick * 0.44 + ft.phase) * 0.2 + Math.cos(this.panSteamTick * 0.72 + idx) * 0.12;
            const lagAlong = Math.cos(ft.ang) * this.panDragLagX + Math.sin(ft.ang) * this.panDragLagZ;
            const lagCross = -Math.sin(ft.ang) * this.panDragLagX + Math.cos(ft.ang) * this.panDragLagZ;
            const reachOut = Math.max(0.42, (flamePower + flipGust + lagAlong * 0.65) * ft.baseScale * flick);
            ft.wrap.scale.set(reachOut, 0.72, 0.82 + Math.min(0.65, flamePower * 0.3));
            ft.wrap.rotation.y = -ft.ang + Math.max(-0.45, Math.min(0.45, lagCross * 0.9));
          });
        }

        // Continuously emit buoyant rising fire wisps & sparks strictly outside skillet rim (r >= 2.34)
        const spawnCount = this.flameBoost > 0.25 ? 3 : (this.panSteamTick % 2 === 0 ? 1 : 0);
        for (let fp = 0; fp < spawnCount; fp++) {
          if (Math.random() < Math.min(0.95, 0.45 + flamePower * 0.45)) {
            const ang = Math.random() * Math.PI * 2;
            const spawnR = 2.32 + Math.random() * 0.14;
            const wx = (this.panCurX || 0) + Math.cos(ang) * spawnR;
            const wz = (typeof this.panCurZ === "number" ? this.panCurZ : BOARD_CENTER_Z) + Math.sin(ang) * spawnR;
            const isEmber = (this.flameBoost > 0.3 || this.oilLevel > 0.3) && Math.random() < 0.28;
            this.spawnPanFireParticle(
              wx,
              0.14 + Math.random() * 0.08,
              wz,
              flamePower + flipGust,
              Math.cos(ang) * 0.018 + this.panDragLagX * 0.08,
              Math.sin(ang) * 0.018 + this.panDragLagZ * 0.08,
              isEmber
            );
          }
        }
        if (this.panFireLight) {
          const lightFlicker = 0.92 + Math.sin(this.panSteamTick * 0.55) * 0.1;
          this.panFireLight.intensity = (0.35 + this.oilLevel * 0.9 + this.flameBoost * 1.85) * lightFlicker;
        }

        if (this.panSteamTick % 5 === 0 && Array.isArray(items)) {
          const inPan = items.filter((it) => !it.plating && Math.hypot((it.wx || 0) - this.panCurX, (it.wz || 0) - this.panCurZ) <= PAN_CONTAIN_R + 0.2);
          if (inPan.length) {
            const pick = inPan[Math.floor(Math.random() * inPan.length)];
            this.spawnPanSteamParticle((pick.wx || 0) + (Math.random() - 0.5) * 0.45, PAN_FLOOR_Y + 0.15, (pick.wz || BOARD_CENTER_Z) + (Math.random() - 0.5) * 0.45);
          }
        }
      } else if (this.panFireLight) {
        this.panFireLight.intensity = 0;
      }

      this.syncItems(items, order, mode);

      // Smoothly move 3D Chef Knife + run chop-down cutting animation (hidden while frying pan is active)
      if (this.knifeGroup) {
        this.knifeGroup.visible = !this.panMode && this.panAnim < 0.25 && (mode === "cut" || this.knifeHeld);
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
        if (p.isFire) {
          // Thermal buoyancy + turbulent curl vortex + pan-wake drag + cooling color gradient
          p.vy += p.buoyancy;
          p.vx = p.vx * 0.94 + Math.sin(this.panSteamTick * 0.22 + p.seed) * 0.0022 + (this.panDragLagX || 0) * 0.015;
          p.vz = p.vz * 0.94 + Math.cos(this.panSteamTick * 0.25 + p.seed * 1.3) * 0.0022 + (this.panDragLagZ || 0) * 0.015;
          p.mesh.position.x += p.vx;
          p.mesh.position.y += p.vy;
          p.mesh.position.z += p.vz;
          p.life -= 1;
          const lifeT = Math.max(0, p.life / p.maxLife);
          const sc = p.baseSize * (0.65 + (1 - lifeT) * 0.55) * Math.min(1, lifeT * 2.2);
          p.mesh.scale.set(sc, sc * (1.25 + (1 - lifeT) * 0.35), 1);
          if (p.mesh.material) {
            p.mesh.material.color.setRGB(1.0, 0.3 + lifeT * 0.65, Math.max(0, (lifeT - 0.55) * 1.7));
            p.mesh.material.opacity = Math.min(0.85, lifeT * 0.95);
          }
        } else if (p.isEmber) {
          // Spiraling glowing hot sparks rising in the heated updraft
          p.vy += p.buoyancy;
          p.vx = p.vx * 0.96 + Math.cos(this.panSteamTick * 0.35 + p.seed) * 0.003;
          p.vz = p.vz * 0.96 + Math.sin(this.panSteamTick * 0.35 + p.seed) * 0.003;
          p.mesh.position.x += p.vx;
          p.mesh.position.y += p.vy;
          p.mesh.position.z += p.vz;
          p.life -= 1;
          const lifeT = Math.max(0, p.life / p.maxLife);
          const sc = p.baseSize * Math.min(1, lifeT * 2.5);
          p.mesh.scale.set(sc, sc, 1);
          if (p.mesh.material) {
            p.mesh.material.color.setRGB(1.0, 0.45 + lifeT * 0.55, Math.max(0, (lifeT - 0.4) * 1.5));
            p.mesh.material.opacity = lifeT;
          }
        } else if (p.isSteam) {
          p.mesh.position.x += p.vx;
          p.mesh.position.y += p.vy;
          p.mesh.position.z += p.vz;
          p.mesh.scale.addScalar(0.035);
          p.life -= 1;
          if (p.mesh.material) p.mesh.material.opacity = Math.max(0, (p.life / 48) * 0.42);
        } else {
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
        }
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          if (p.disposeMat && p.mesh.material) p.mesh.material.dispose();
          this.particles3D.splice(i, 1);
        }
      }

      this.renderer.render(this.scene, this.camera);
    }

    rotateKnife(deltaRad) {
      this.userKnifeYaw = (this.userKnifeYaw || 2.38) + deltaRad;
      this.wakeRender(10);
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
      this.wakeRender(16);
      this.downScreenPos = { x: clientX, y: clientY };
      this.didDrag = false;
      this.pendingVegDrag = null;

      const pt = this.raycastPlane(clientX, clientY, BOARD_TOP_Y + 0.25);
      if (!pt) return { action: "none" };

      const hit = this.findClosestPieceHit(pt, items, 0.52);
      const hitItem = hit ? hit.item : null;

      if (this.panMode) {
        this.panDownPt = { x: pt.x, z: pt.z };
        // In pan mode: hold-and-drag picks up an ingredient to plate/pass; quick click anywhere on pan flips ALL ingredients!
        if (hitItem) {
          this.pendingVegDrag = {
            id: hitItem.id,
            offsetX: hitItem.wx - pt.x,
            offsetZ: hitItem.wz - pt.z
          };
        }
        return { action: "pan_press" };
      }

      // In toss mode or off-board items, grab hit item directly for dragging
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
      this.wakeRender(12);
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

      // Move knife OR swivel/glide Frying Pan handle to follow cursor smoothly!
      if (this.panMode) {
        const dx = pt.x - this.panCurX;
        const dz = pt.z - this.panCurZ;
        if (Math.hypot(dx, dz) > 0.2) {
          this.panHandleTargetYaw = Math.atan2(dz, -dx);
        }
        this.panTargetX = Math.max(-0.85, Math.min(0.85, pt.x * 0.26));
        this.panTargetZ = BOARD_CENTER_Z + Math.max(-0.62, Math.min(0.62, (pt.z - BOARD_CENTER_Z) * 0.26));
      } else {
        this.knifeTargetPos.set(
          Math.max(-5.2, Math.min(5.2, pt.x)),
          BOARD_TOP_Y + 0.44,
          Math.max(-2.4, Math.min(2.5, pt.z))
        );
      }
      return { action: "hover" };
    }

    handlePointerUp(items, mode) {
      this.wakeRender(20);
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
          it.wvx = Math.max(-0.14, Math.min(0.14, vx * 0.68));
          it.wvz = Math.max(-0.11, Math.min(0.11, vz * 0.68));
          it.wvy = -0.02;
          const entry = this.vegEntries.get(it.id);
          if (entry && entry.pieces && entry.pieces.length > 1) {
            entry.pieces.forEach((hf) => {
              hf.vx = it.wvx * (0.85 + Math.random() * 0.3);
              hf.vz = it.wvz * (0.85 + Math.random() * 0.3);
              hf.vy = -0.02;
            });
          }
          return { action: "drop_veg", item: it };
        }
      }

      // Quick click on the Frying Pan flips all ingredients in mid-air!
      if (wasClick && this.panMode) {
        const downPt = this.panDownPt;
        this.panDownPt = null;
        if (!downPt || Math.hypot(downPt.x - this.panCurX, downPt.z - this.panCurZ) <= 2.95) {
          if (this.triggerPanToss(items)) {
            return { action: "pan_toss" };
          }
        }
        return { action: "none" };
      }
      this.panDownPt = null;

      // Click-to-cut ONLY when clicking (not dragging) on the cutting board!
      if (wasClick && !this.panMode && (mode || this.knifeMode) === "cut") {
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
        this.panMode = false;
        this.panAnim = 0;
        this.panFlipTimer = 0;
        this.oilLevel = 0;
        this.oilTarget = 0;
        this.oilPourTimer = 0;
        this.flameBoost = 0;
        if (this.panOilMesh) {
          this.panOilMesh.visible = false;
          this.panOilMesh.scale.setScalar(0.01);
        }
        if (this.panFireLight) this.panFireLight.intensity = 0;
        if (this.boardGroup) {
          this.boardGroup.visible = true;
          this.boardGroup.scale.setScalar(1);
          this.boardGroup.position.y = 0;
          this.boardGroup.rotation.set(0, 0, 0);
        }
        if (this.panGroup) {
          this.panGroup.visible = false;
          this.panGroup.scale.setScalar(0.01);
        }
        this.vegEntries.forEach((entry) => {
          if (entry.pieces) entry.pieces.forEach((p) => this.scene.remove(p.mesh));
        });
        this.vegEntries.clear();
        this.plateMeshes.forEach((m) => this.scene.remove(m));
        this.plateMeshes = [];
        this.particles3D.forEach((p) => {
          this.scene.remove(p.mesh);
          if (p.disposeMat && p.mesh.material) p.mesh.material.dispose();
        });
        this.particles3D = [];
      } else {
        this.wakeRender(18);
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
      this.wakeRender(6);
    }

    destroy() {
      this.setActive(false);
      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => { if (m && m.dispose) m.dispose(); });
          }
        });
      }
      Object.keys(this.textures || {}).forEach((k) => {
        const val = this.textures[k];
        if (val && val.dispose) val.dispose();
        else if (val && typeof val === "object") {
          Object.keys(val).forEach((sub) => { if (val[sub] && val[sub].dispose) val[sub].dispose(); });
        }
      });
      if (this.renderer) {
        this.renderer.dispose();
        this.renderer = null;
      }
      this.initialized = false;
    }
  }

  window.QVFKitchen3D = ChaoticKitchen3D;
})();
