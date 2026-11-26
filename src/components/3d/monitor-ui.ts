import * as THREE from "three";

import { getStudySection, STUDY_SECTIONS, type StudySectionId } from "@/lib/study-sections";
import type { MonitorHitTarget } from "./StudySceneContext";

const WIDTH = 1440;
const HEIGHT = 900;

type Rect = { x: number; y: number; w: number; h: number };

const SECTION_CARD_RECTS: { id: StudySectionId; rect: Rect }[] = STUDY_SECTIONS.map((sec, idx) => ({
  id: sec.id,
  rect: {
    x: 42,
    y: 122 + idx * 144,
    w: 446,
    h: 126,
  },
}));

const LAUNCH_BUTTON_RECT: Rect = {
  x: 540,
  y: 760,
  w: 332,
  h: 64,
};

function insideRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function hitTestMonitorUV(u: number, v: number): MonitorHitTarget {
  const px = u * WIDTH;
  const py = (1 - v) * HEIGHT;

  for (const item of SECTION_CARD_RECTS) {
    if (insideRect(px, py, item.rect)) {
      return item.id;
    }
  }
  if (insideRect(px, py, LAUNCH_BUTTON_RECT)) {
    return "launch";
  }
  return null;
}

export type MonitorScreenController = {
  texture: THREE.CanvasTexture;
  renderScreen: (activeId: StudySectionId, hovered: MonitorHitTarget) => void;
  dispose: () => void;
};

export function createMonitorScreenController(maxAnisotropy: number): MonitorScreenController {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  let lastKey = "";

  function renderScreen(activeId: StudySectionId, hovered: MonitorHitTarget) {
    const key = `${activeId}:${hovered ?? "none"}`;
    if (key === lastKey) return;
    lastKey = key;

    const active = getStudySection(activeId);

    // 1. Deep Midnight Architectural OS Backdrop
    const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    bg.addColorStop(0, "#050b1d");
    bg.addColorStop(0.55, "#091636");
    bg.addColorStop(1, "#07112a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle radial ambient glow keyed to active section + gold rim
    const glow = ctx.createRadialGradient(960, 320, 30, 960, 320, 620);
    glow.addColorStop(0, active.accentSoft);
    glow.addColorStop(0.55, "rgba(251, 191, 36, 0.06)");
    glow.addColorStop(1, "rgba(5, 11, 29, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 2. Top Desktop OS Header Bar
    ctx.fillStyle = "rgba(13, 27, 62, 0.92)";
    ctx.fillRect(0, 0, WIDTH, 86);
    ctx.fillStyle = "rgba(251, 191, 36, 0.38)";
    ctx.fillRect(0, 84, WIDTH, 2);

    // Brand Mark & Title
    drawRoundedRect(ctx, 42, 22, 42, 42, 11);
    const brandGrad = ctx.createLinearGradient(42, 22, 84, 64);
    brandGrad.addColorStop(0, "#38bdf8");
    brandGrad.addColorStop(1, "#fbbf24");
    ctx.fillStyle = brandGrad;
    ctx.fill();

    ctx.fillStyle = "#061024";
    ctx.font = "800 22px sans-serif";
    ctx.fillText("M", 53, 51);

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "700 25px sans-serif";
    ctx.fillText("MyStudySpace", 100, 50);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("Interactive Study Monitor", 296, 50);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 17px sans-serif";
    ctx.fillText("Click a section on screen to preview or open", 990, 50);

    // 3. Left Rail: 5 Interactive Study Section Tiles
    STUDY_SECTIONS.forEach((sec, idx) => {
      const r = SECTION_CARD_RECTS[idx]!.rect;
      const isSelected = sec.id === activeId;
      const isHovered = hovered === sec.id;

      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 18);
      if (isSelected) {
        ctx.fillStyle = "rgba(22, 46, 102, 0.96)";
      } else if (isHovered) {
        ctx.fillStyle = "rgba(18, 37, 82, 0.9)";
      } else {
        ctx.fillStyle = "rgba(11, 24, 56, 0.78)";
      }
      ctx.fill();

      ctx.lineWidth = isSelected ? 3 : isHovered ? 2.2 : 1.4;
      ctx.strokeStyle = isSelected
        ? "#fbbf24"
        : isHovered
          ? sec.accentHex
          : "rgba(148, 163, 184, 0.24)";
      ctx.stroke();

      // Left color accent bar
      drawRoundedRect(ctx, r.x + 14, r.y + 22, 7, r.h - 44, 4);
      ctx.fillStyle = sec.accentHex;
      ctx.fill();

      // Title & Tagline
      ctx.fillStyle = isSelected ? "#ffffff" : "#e2e8f0";
      ctx.font = "700 24px sans-serif";
      ctx.fillText(sec.title, r.x + 36, r.y + 48);

      ctx.fillStyle = isSelected ? "#fbbf24" : "#9db4d8";
      ctx.font = "500 17px sans-serif";
      ctx.fillText(sec.tagline, r.x + 36, r.y + 82);

      // Subtle index marker on right
      ctx.fillStyle = isSelected ? "#fbbf24" : "rgba(148, 163, 184, 0.55)";
      ctx.font = "600 16px monospace";
      ctx.fillText(`0${idx + 1}`, r.x + r.w - 46, r.y + 46);
    });

    // 4. Right Detail Panel (Active Section Preview + Quick Items + Code/Formula Card)
    const panelX = 516;
    const panelY = 122;
    const panelW = 882;
    const panelH = 736;

    drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 22);
    ctx.fillStyle = "rgba(10, 22, 52, 0.88)";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(251, 191, 36, 0.34)";
    ctx.stroke();

    // Top golden accent line
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(panelX + 28, panelY, 180, 3);

    // Kicker & Main Heading
    ctx.fillStyle = active.accentHex;
    ctx.font = "700 17px sans-serif";
    ctx.fillText(active.screenPreviewTitle, panelX + 32, panelY + 46);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 38px sans-serif";
    ctx.fillText(active.title, panelX + 32, panelY + 96);

    ctx.fillStyle = "#b8cae6";
    ctx.font = "400 19px sans-serif";
    ctx.fillText(active.tagline, panelX + 32, panelY + 132);

    // Highlight chips inside panel (plain text tags on dark surface)
    let chipX = panelX + 32;
    active.highlights.forEach((h) => {
      ctx.font = "600 16px sans-serif";
      const tw = ctx.measureText(h).width + 32;
      drawRoundedRect(ctx, chipX, panelY + 154, tw, 36, 10);
      ctx.fillStyle = "rgba(251, 191, 36, 0.12)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(251, 191, 36, 0.42)";
      ctx.stroke();

      ctx.fillStyle = "#fde68a";
      ctx.fillText(h, chipX + 16, panelY + 178);
      chipX += tw + 12;
    });

    // 4 Interactive Preview Rows inside Monitor Screen
    active.screenItems.forEach((item, idx) => {
      const ry = panelY + 218 + idx * 82;
      drawRoundedRect(ctx, panelX + 32, ry, panelW - 64, 68, 14);
      ctx.fillStyle = "rgba(17, 35, 78, 0.85)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = idx === 0 ? active.accentHex : "rgba(148, 163, 184, 0.2)";
      ctx.stroke();

      ctx.fillStyle = active.accentHex;
      ctx.font = "700 18px monospace";
      ctx.fillText(`0${idx + 1}`, panelX + 54, ry + 41);

      ctx.fillStyle = "#f1f5f9";
      ctx.font = "600 21px sans-serif";
      ctx.fillText(item.label, panelX + 102, ry + 32);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 16px sans-serif";
      ctx.fillText(item.meta, panelX + 102, ry + 55);
    });

    // Code / Tip strip above CTA
    drawRoundedRect(ctx, panelX + 32, panelY + 556, panelW - 64, 58, 12);
    ctx.fillStyle = "rgba(6, 14, 34, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.26)";
    ctx.stroke();

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "500 17px monospace";
    const snippetBySection: Record<StudySectionId, string> = {
      pdfs: "vault.preview('Operating_Systems_Unit3.pdf')  ->  Instant Cloud & Offline Access",
      programming: "template <typename T> auto solve(vector<T>& arr)  // C, C++, Java & Python",
      dsa: "while (!pq.empty()) { relaxEdges(u, v); }  // Track Easy · Medium · Hard",
      aptitude: "P(A ∪ B) = P(A) + P(B) - P(A ∩ B)  |  STAR Behavioral Matrix",
      resources: "workspace.sync('videos', 'notes', 'backup.json')  // Ready across devices",
    };
    ctx.fillText(snippetBySection[activeId], panelX + 52, panelY + 591);

    // 5. Primary Clickable "Open <Section>" CTA Button inside Monitor
    const btnHovered = hovered === "launch";
    const btnGrad = ctx.createLinearGradient(
      LAUNCH_BUTTON_RECT.x,
      LAUNCH_BUTTON_RECT.y,
      LAUNCH_BUTTON_RECT.x + LAUNCH_BUTTON_RECT.w,
      LAUNCH_BUTTON_RECT.y + LAUNCH_BUTTON_RECT.h,
    );
    if (btnHovered) {
      btnGrad.addColorStop(0, "#fde68a");
      btnGrad.addColorStop(1, "#fbbf24");
    } else {
      btnGrad.addColorStop(0, "#fbbf24");
      btnGrad.addColorStop(1, "#38bdf8");
    }
    drawRoundedRect(
      ctx,
      LAUNCH_BUTTON_RECT.x,
      LAUNCH_BUTTON_RECT.y,
      LAUNCH_BUTTON_RECT.w,
      LAUNCH_BUTTON_RECT.h,
      14,
    );
    ctx.fillStyle = btnGrad;
    ctx.fill();

    ctx.fillStyle = "#061024";
    ctx.font = "800 22px sans-serif";
    ctx.fillText(`Open ${active.title}  ->`, LAUNCH_BUTTON_RECT.x + 28, LAUNCH_BUTTON_RECT.y + 40);

    // Secondary Workspace indicator text beside button
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 18px sans-serif";
    ctx.fillText(
      `Route: ${active.to}`,
      LAUNCH_BUTTON_RECT.x + LAUNCH_BUTTON_RECT.w + 26,
      LAUNCH_BUTTON_RECT.y + 40,
    );

    texture.needsUpdate = true;
  }

  renderScreen("programming", null);

  return {
    texture,
    renderScreen,
    dispose: () => {
      texture.dispose();
    },
  };
}
