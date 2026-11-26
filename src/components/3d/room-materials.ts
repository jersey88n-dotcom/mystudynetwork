import * as THREE from "three";

/**
 * Procedural CanvasTextures & PBR material helpers for the 3D Architectural Study Room.
 * Zero external image/texture URLs — every surface is generated cleanly in memory.
 */

export type RoomTextureSet = {
  floorWood: THREE.CanvasTexture;
  wallFluted: THREE.CanvasTexture;
  tabletScreen: THREE.CanvasTexture;
  deskMat: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleGlow: THREE.CanvasTexture;
  goldParticleGlow: THREE.CanvasTexture;
  dispose: () => void;
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function createWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#162035";
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const toneOffset = ((row * 17) % 14) - 7;
    const r = 25 + toneOffset;
    const g = 35 + toneOffset;
    const b = 56 + toneOffset;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y + 1, 512, plankH - 2);

    ctx.strokeStyle = "rgba(8, 13, 28, 0.3)";
    ctx.lineWidth = 1;
    for (let s = 0; s < 14; s++) {
      const sy = y + 4 + ((s * 9 + row * 5) % (plankH - 8));
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(160, sy + 2, 340, sy - 2, 512, sy);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(4, 8, 18, 0.72)";
    ctx.fillRect(0, y, 512, 2);
    const splitX = ((row * 197 + 120) % 420) + 40;
    ctx.fillRect(splitX, y, 2, plankH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWallPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#081228";
  ctx.fillRect(0, 0, 512, 512);

  const slatW = 16;
  for (let x = 0; x < 512; x += slatW) {
    const grad = ctx.createLinearGradient(x, 0, x + slatW, 0);
    grad.addColorStop(0, "#050b1a");
    grad.addColorStop(0.25, "#0d1b3b");
    grad.addColorStop(0.75, "#0a1632");
    grad.addColorStop(1, "#050b1a");
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, slatW, 512);

    // Subtle golden brass architectural pinstripe every 4th slat
    if ((x / slatW) % 4 === 0) {
      ctx.fillStyle = "rgba(251, 191, 36, 0.14)";
      ctx.fillRect(x + slatW - 2, 0, 1.5, 512);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTabletScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 700);

  ctx.fillStyle = "#081430";
  ctx.fillRect(0, 0, 512, 700);

  // Header
  ctx.fillStyle = "#102454";
  ctx.fillRect(0, 0, 512, 74);
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(0, 72, 512, 2);
  ctx.fillStyle = "#eef4ff";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("Study Roadmap", 32, 46);

  const blocks = [
    { label: "Documents", val: "24 PDFs", color: "#38bdf8", pct: 0.78 },
    { label: "DSA & Code", val: "48 Solved", color: "#34d399", pct: 0.84 },
    { label: "Aptitude", val: "32 Ready", color: "#fbbf24", pct: 0.68 },
    { label: "Resources", val: "16 Saved", color: "#818cf8", pct: 0.72 },
  ];

  blocks.forEach((b, i) => {
    const y = 114 + i * 134;
    ctx.fillStyle = "rgba(18, 36, 80, 0.85)";
    ctx.fillRect(28, y, 456, 108);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, y, 456, 108);

    ctx.fillStyle = "#9db4d8";
    ctx.font = "600 18px sans-serif";
    ctx.fillText(b.label, 52, y + 36);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 26px sans-serif";
    ctx.fillText(b.val, 52, y + 74);

    ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
    ctx.fillRect(240, y + 58, 210, 12);
    ctx.fillStyle = b.color;
    ctx.fillRect(240, y + 58, 210 * b.pct, 12);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDeskMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = "#0b1630";
  ctx.fillRect(0, 0, 512, 256);

  // Subtle stitched golden outer border & electric blue inner keyline
  ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 18, 476, 220);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRadialTexture(inner: string, outer: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.55, inner);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoomTextures(maxAnisotropy: number): RoomTextureSet {
  const floorWood = createWoodTexture(maxAnisotropy);
  const wallFluted = createWallPanelTexture(maxAnisotropy);
  const tabletScreen = createTabletScreenTexture(maxAnisotropy);
  const deskMat = createDeskMatTexture(maxAnisotropy);
  const contactShadow = createRadialTexture("rgba(2, 6, 18, 0.58)", "rgba(2, 6, 18, 0)");
  const particleGlow = createRadialTexture("rgba(125, 211, 252, 0.95)", "rgba(56, 189, 248, 0)");
  const goldParticleGlow = createRadialTexture("rgba(253, 224, 71, 0.95)", "rgba(251, 191, 36, 0)");

  return {
    floorWood,
    wallFluted,
    tabletScreen,
    deskMat,
    contactShadow,
    particleGlow,
    goldParticleGlow,
    dispose: () => {
      floorWood.dispose();
      wallFluted.dispose();
      tabletScreen.dispose();
      deskMat.dispose();
      contactShadow.dispose();
      particleGlow.dispose();
      goldParticleGlow.dispose();
    },
  };
}
