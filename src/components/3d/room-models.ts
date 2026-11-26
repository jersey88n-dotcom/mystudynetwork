import * as THREE from "three";
import type { RoomTextureSet } from "./room-materials";

export type FloatingPropRef = {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  phase: number;
  amp: number;
  speed: number;
  id: "book" | "prism" | "notebook" | "code" | "media";
  label: string;
  preset: "shelf" | "coding" | "notes" | "media" | "desk";
};

export type StudyRoomSceneBundle = {
  root: THREE.Group;
  floatingProps: FloatingPropRef[];
  monitorScreenHitMesh: THREE.Mesh;
  particles: THREE.Points;
  goldParticles: THREE.Points;
  lampLight: THREE.SpotLight;
  coveLight: THREE.PointLight;
  dispose: () => void;
};

/**
 * Helper: builds a composite 3D hardcover book (cover, spine ridge, recessed pages, metallic bookmark band)
 * pivoted at bottom-center.
 */
function buildCompositeBook(options: {
  width: number;
  height: number;
  depth: number;
  coverColor: number;
  accentColor: number;
  roughness?: number;
}): THREE.Group {
  const { width, height, depth, coverColor, accentColor, roughness = 0.48 } = options;
  const group = new THREE.Group();

  const coverMat = new THREE.MeshStandardMaterial({
    color: coverColor,
    roughness,
    metalness: 0.14,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xeaf0f8,
    roughness: 0.85,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.25,
    metalness: 0.85,
  });

  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(depth * 0.52, depth * 0.52, height, 14),
    coverMat,
  );
  spine.position.set(-width * 0.5, height * 0.5, 0);
  spine.castShadow = true;
  spine.receiveShadow = true;
  group.add(spine);

  const boardGeo = new THREE.BoxGeometry(width, height, depth * 0.12);
  const frontBoard = new THREE.Mesh(boardGeo, coverMat);
  frontBoard.position.set(0, height * 0.5, depth * 0.44);
  frontBoard.castShadow = true;
  frontBoard.receiveShadow = true;
  group.add(frontBoard);

  const backBoard = new THREE.Mesh(boardGeo, coverMat);
  backBoard.position.set(0, height * 0.5, -depth * 0.44);
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;
  group.add(backBoard);

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, height * 0.94, depth * 0.76),
    pagesMat,
  );
  pages.position.set(width * 0.01, height * 0.5, 0);
  pages.castShadow = true;
  pages.receiveShadow = true;
  group.add(pages);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(depth * 0.55, depth * 0.55, height * 0.08, 14),
    trimMat,
  );
  band.position.set(-width * 0.5, height * 0.76, 0);
  group.add(band);

  return group;
}

/**
 * Twin architectural bookshelf (frame + shelves + golden & electric-blue trim + organic book clusters).
 */
function buildBookshelf(options: {
  mirrorSide: 1 | -1;
  woodMat: THREE.Material;
  metalMat: THREE.Material;
  goldMat: THREE.Material;
  emissiveStripMat: THREE.Material;
}): THREE.Group {
  const { mirrorSide, woodMat, metalMat, goldMat, emissiveStripMat } = options;
  const shelf = new THREE.Group();

  const W = 2.15;
  const H = 3.9;
  const D = 0.48;
  const thickness = 0.06;

  const sideGeo = new THREE.BoxGeometry(thickness, H, D);
  const leftSide = new THREE.Mesh(sideGeo, woodMat);
  leftSide.position.set(-W * 0.5, H * 0.5, 0);
  leftSide.castShadow = true;
  leftSide.receiveShadow = true;
  shelf.add(leftSide);

  const rightSide = new THREE.Mesh(sideGeo, woodMat);
  rightSide.position.set(W * 0.5, H * 0.5, 0);
  rightSide.castShadow = true;
  rightSide.receiveShadow = true;
  shelf.add(rightSide);

  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(W - thickness, H - thickness, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x071128, roughness: 0.75, metalness: 0.1 }),
  );
  backPanel.position.set(0, H * 0.5, -D * 0.46);
  backPanel.receiveShadow = true;
  shelf.add(backPanel);

  const shelfHeights = [0.16, 0.96, 1.78, 2.6, 3.4, 3.87];
  const plankGeo = new THREE.BoxGeometry(W - thickness, thickness * 0.85, D);
  const stripGeo = new THREE.BoxGeometry(W - thickness * 3, 0.015, 0.02);

  shelfHeights.forEach((sy, idx) => {
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    shelf.add(plank);

    if (idx > 0 && idx < 5) {
      const strip = new THREE.Mesh(stripGeo, emissiveStripMat);
      strip.position.set(0, sy - 0.032, D * 0.38);
      shelf.add(strip);
    }
  });

  const palette = [0x1d4ed8, 0x0f766e, 0x3b82f6, 0x6366f1, 0x1e3a8a, 0xd97706, 0x0284c7];
  const trimPalette = [0xfbbf24, 0x7dd3fc, 0xe2e8f0];

  [0.19, 0.99, 1.81, 2.63].forEach((baseY, rowIdx) => {
    const startX = mirrorSide === 1 ? -0.78 : -0.58;
    const count = rowIdx % 2 === 0 ? 7 : 5;
    let cursorX = startX;

    for (let i = 0; i < count; i++) {
      const bW = 0.24;
      const bH = 0.34 + ((i + rowIdx) % 3) * 0.055;
      const bD = 0.068 + ((i * 2 + rowIdx) % 3) * 0.014;
      const book = buildCompositeBook({
        width: bW,
        height: bH,
        depth: bD,
        coverColor: palette[(i + rowIdx * 2 + (mirrorSide === 1 ? 0 : 3)) % palette.length]!,
        accentColor: trimPalette[(i + rowIdx) % trimPalette.length]!,
      });
      book.rotation.y = Math.PI * 0.5;
      book.position.set(cursorX, baseY, 0.04);

      if (i === count - 1 && (rowIdx + (mirrorSide === 1 ? 0 : 1)) % 2 === 0) {
        book.rotation.z = mirrorSide * 0.18;
        book.position.x += mirrorSide * 0.04;
      }
      shelf.add(book);
      cursorX += bD + 0.015;
    }

    if (rowIdx === 2) {
      const ornament = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        mirrorSide === 1
          ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.85 })
          : goldMat,
      );
      ornament.position.set(mirrorSide * 0.58, baseY + 0.16, 0.04);
      ornament.castShadow = true;
      shelf.add(ornament);
    } else if (rowIdx === 1) {
      const brassPedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 0.04, 20),
        goldMat,
      );
      brassPedestal.position.set(mirrorSide * 0.54, baseY + 0.02, 0.04);
      shelf.add(brassPedestal);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 20, 16),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.28, metalness: 0.55 }),
      );
      globe.position.set(mirrorSide * 0.54, baseY + 0.17, 0.04);
      shelf.add(globe);
    }
  });

  // Top golden finial trim bar
  const topGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.014, 0.03), goldMat);
  topGoldTrim.position.set(0, H - 0.02, D * 0.44);
  shelf.add(topGoldTrim);

  void metalMat;
  return shelf;
}

/**
 * Composite 7-part Articulated Architect Desk Lamp + Warm SpotLight.
 */
function buildDeskLamp(): { lamp: THREE.Group; light: THREE.SpotLight } {
  const lamp = new THREE.Group();

  const navyMetal = new THREE.MeshStandardMaterial({
    color: 0x0f1f44,
    roughness: 0.35,
    metalness: 0.72,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.92,
  });
  const bulbGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffc857,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.032, 28), navyMetal);
  base.position.y = 0.016;
  base.castShadow = true;
  lamp.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.06, 20), brass);
  collar.position.y = 0.055;
  lamp.add(collar);

  const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.52, 12), navyMetal);
  lowerArm.position.set(-0.08, 0.3, -0.02);
  lowerArm.rotation.z = 0.32;
  lowerArm.castShadow = true;
  lamp.add(lowerArm);

  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), brass);
  elbow.position.set(-0.16, 0.54, -0.02);
  lamp.add(elbow);

  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.46, 12), navyMetal);
  upperArm.position.set(0.04, 0.67, 0.02);
  upperArm.rotation.z = -0.95;
  upperArm.castShadow = true;
  lamp.add(upperArm);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.18, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x10234d,
      roughness: 0.32,
      metalness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  shade.position.set(0.24, 0.72, 0.04);
  shade.rotation.z = 0.42;
  shade.castShadow = true;
  lamp.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), bulbGlow);
  bulb.position.set(0.26, 0.68, 0.04);
  lamp.add(bulb);

  const light = new THREE.SpotLight(0xffcf7d, 5.4, 6.8, Math.PI / 3.0, 0.6, 1.45);
  light.position.set(0.26, 0.68, 0.04);
  light.target.position.set(0.55, 0, 0.14);
  lamp.add(light);
  lamp.add(light.target);

  return { lamp, light };
}

/**
 * Modern Architectural Desktop Computer Monitor with Gold Beveled Stand & Interactive UV Screen Mesh.
 * Screen plane matches 16:10 (1.68m x 1.05m for 1440x900 CanvasTexture).
 */
function buildDesktopMonitor(
  monitorTexture: THREE.CanvasTexture,
  goldMat: THREE.Material,
): { group: THREE.Group; screenHitMesh: THREE.Mesh } {
  const monitor = new THREE.Group();

  const aluminumBodyMat = new THREE.MeshStandardMaterial({
    color: 0x111d3a,
    roughness: 0.28,
    metalness: 0.85,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x060d20,
    roughness: 0.35,
    metalness: 0.55,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    map: monitorTexture,
    emissiveMap: monitorTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.96,
    roughness: 0.15,
    metalness: 0.04,
  });

  // 1. Weighted Sculpted Stand Base Plate + Golden Perimeter Bevel
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.022, 0.34), aluminumBodyMat);
  basePlate.position.set(0, 0.011, 0);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  monitor.add(basePlate);

  const baseGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.008, 0.35), goldMat);
  baseGoldTrim.position.set(0, 0.004, 0);
  monitor.add(baseGoldTrim);

  // 2. Sculpted Vertical Column Neck
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.055), aluminumBodyMat);
  neck.position.set(0, 0.23, -0.06);
  neck.rotation.x = 0.09;
  neck.castShadow = true;
  monitor.add(neck);

  // 3. Brushed Gold VESA Hinge Collar
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 20), goldMat);
  hinge.rotation.z = Math.PI * 0.5;
  hinge.position.set(0, 0.44, -0.04);
  monitor.add(hinge);

  // 4. Display Assembly Head (subtle tilt upward for natural desk ergonomics)
  const head = new THREE.Group();
  head.position.set(0, 0.71, 0.02);
  head.rotation.x = -0.04;

  // Rear aluminum chassis
  const rearChassis = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.13, 0.036), aluminumBodyMat);
  rearChassis.position.set(0, 0, -0.022);
  rearChassis.castShadow = true;
  rearChassis.receiveShadow = true;
  head.add(rearChassis);

  // Inner dark frame bezel
  const bezelFrame = new THREE.Mesh(new THREE.BoxGeometry(1.73, 1.1, 0.02), bezelMat);
  bezelFrame.position.set(0, 0, -0.004);
  head.add(bezelFrame);

  // Brushed golden top & bottom hairline trims
  const topGoldBar = new THREE.Mesh(new THREE.BoxGeometry(1.762, 0.012, 0.042), goldMat);
  topGoldBar.position.set(0, 0.568, -0.012);
  head.add(topGoldBar);

  const chinGoldBar = new THREE.Mesh(new THREE.BoxGeometry(1.762, 0.016, 0.044), goldMat);
  chinGoldBar.position.set(0, -0.568, -0.012);
  head.add(chinGoldBar);

  // Front power/studio LED accent
  const chinLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.006, 0.008),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.6,
    }),
  );
  chinLed.position.set(0, -0.566, 0.012);
  head.add(chinLed);

  // Interactive Widescreen Display Panel (Layer 0 visible + Layer 1 raycast target)
  const screenHitMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 1.05), screenMat);
  screenHitMesh.position.set(0, 0.005, 0.009);
  screenHitMesh.layers.enable(1);
  screenHitMesh.userData["kind"] = "monitor-screen";
  head.add(screenHitMesh);

  monitor.add(head);

  return { group: monitor, screenHitMesh };
}

/**
 * Low-profile Mechanical Keyboard with Subtle Electric-Blue & Gold Glow.
 */
function buildMechanicalKeyboard(goldMat: THREE.Material): THREE.Group {
  const kb = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f1a36,
    roughness: 0.34,
    metalness: 0.78,
  });
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0x1b2d56,
    roughness: 0.5,
    metalness: 0.25,
    emissive: 0x1e40af,
    emissiveIntensity: 0.22,
  });
  const accentKeyMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.35,
    metalness: 0.45,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.022, 0.25), frameMat);
  chassis.position.y = 0.011;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  kb.add(chassis);

  // Golden front trim edge
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.724, 0.006, 0.008), goldMat);
  trim.position.set(0, 0.012, 0.126);
  kb.add(trim);

  // Keycap grid rows (4 clean sculpted bars + spacebar + golden Esc/Enter)
  const rowGeo = new THREE.BoxGeometry(0.66, 0.01, 0.036);
  [-0.075, -0.025, 0.025].forEach((rz) => {
    const row = new THREE.Mesh(rowGeo, keyMat);
    row.position.set(0, 0.025, rz);
    kb.add(row);
  });

  const spaceRow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.01, 0.036), keyMat);
  spaceRow.position.set(-0.02, 0.025, 0.075);
  kb.add(spaceRow);

  const escKey = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.036), accentKeyMat);
  escKey.position.set(-0.31, 0.026, -0.075);
  kb.add(escKey);

  const enterKey = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.012, 0.036), accentKeyMat);
  enterKey.position.set(0.29, 0.026, 0.025);
  kb.add(enterKey);

  return kb;
}

/**
 * Ergonomic Wireless Study Mouse with Golden Scroll Wheel.
 */
function buildErgonomicMouse(goldMat: THREE.Material): THREE.Group {
  const mouse = new THREE.Group();

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.038, 0.155),
    new THREE.MeshStandardMaterial({ color: 0x101e3f, roughness: 0.3, metalness: 0.6 }),
  );
  shell.position.y = 0.019;
  shell.castShadow = true;
  mouse.add(shell);

  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 14), goldMat);
  wheel.rotation.z = Math.PI * 0.5;
  wheel.position.set(0, 0.037, -0.032);
  mouse.add(wheel);

  return mouse;
}

/**
 * Sleek Desktop Studio Tower PC with Tempered Side Panel & Gold/Blue Architectural Light Fins.
 */
function buildStudioTowerPC(goldMat: THREE.Material): THREE.Group {
  const pc = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0b1633,
    roughness: 0.32,
    metalness: 0.82,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x102554,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
  });
  const blueFinMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  const goldFinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.52), bodyMat);
  chassis.position.y = 0.28;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  pc.add(chassis);

  // Smoked side glass panel facing desk center
  const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.46), glassMat);
  sideGlass.rotation.y = -Math.PI * 0.5;
  sideGlass.position.set(-0.142, 0.28, 0);
  pc.add(sideGlass);

  // Vertical architectural front accent fins (blue + gold)
  const blueFin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.48, 0.018), blueFinMat);
  blueFin.position.set(-0.075, 0.28, 0.262);
  pc.add(blueFin);

  const goldFin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.48, 0.018), goldFinMat);
  goldFin.position.set(0.075, 0.28, 0.262);
  pc.add(goldFin);

  // Brushed gold top perimeter frame
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.284, 0.012, 0.524), goldMat);
  topTrim.position.y = 0.564;
  pc.add(topTrim);

  return pc;
}

/**
 * Composite 4-part Secondary Reference Tablet on Aluminum Stand.
 */
function buildTabletStand(screenTex: THREE.CanvasTexture, goldMat: THREE.Material): THREE.Group {
  const tablet = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x2b3e6b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.84,
    roughness: 0.18,
  });

  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.2), metal);
  foot.position.y = 0.007;
  foot.castShadow = true;
  tablet.add(foot);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.02), goldMat);
  neck.position.set(0, 0.11, -0.045);
  neck.rotation.x = 0.25;
  tablet.add(neck);

  const holder = new THREE.Group();
  holder.position.set(0, 0.26, 0.01);
  holder.rotation.x = -0.22;

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.018), metal);
  bezel.castShadow = true;
  holder.add(bezel);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.46), screenMat);
  screen.position.z = 0.011;
  holder.add(screen);

  tablet.add(holder);
  return tablet;
}

/**
 * Assemble the complete Architectural 3D Study Room with Interactive Desktop Computer Desk.
 */
export function buildStudyRoomScene(
  textures: RoomTextureSet,
  monitorTexture: THREE.CanvasTexture,
  options: { isSoftwareGl: boolean; isMobile: boolean },
): StudyRoomSceneBundle {
  const { isSoftwareGl, isMobile } = options;
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const floatingProps: FloatingPropRef[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared Architectural Materials
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.floorWood,
      roughness: 0.62,
      metalness: 0.08,
    }),
  );
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.wallFluted,
      roughness: 0.78,
      metalness: 0.12,
    }),
  );
  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x142244,
      roughness: 0.42,
      metalness: 0.16,
    }),
  );
  const brushedSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x364a78,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.9,
    }),
  );
  const shelfStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );

  // 1. Room Floor & Architectural Back Wall
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 18)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  root.add(floor);

  const backWall = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 9)), wallMat);
  backWall.position.set(0, 4.5, -3.5);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Architectural trim rail & electric-blue ceiling cove accent + golden underline
  const coveRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(14, 0.06, 0.12)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
    ),
  );
  coveRail.position.set(0, 4.35, -3.4);
  root.add(coveRail);

  const coveGoldAccent = new THREE.Mesh(track(new THREE.BoxGeometry(14, 0.015, 0.14)), goldMat);
  coveGoldAccent.position.set(0, 4.29, -3.39);
  root.add(coveGoldAccent);

  const coveLight = new THREE.PointLight(0x38bdf8, 4.2, 12, 1.5);
  coveLight.position.set(0, 4.1, -2.6);
  root.add(coveLight);

  // Symmetrical architectural wall frame behind desk (navy + brushed gold + electric-blue halo)
  const wallFrame = new THREE.Group();
  wallFrame.position.set(0, 2.72, -3.44);
  const frameOuter = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 1.55, 0.05)), goldMat);
  wallFrame.add(frameOuter);
  const frameCanvas = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.26, 1.41, 0.06)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x091536,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.26,
        roughness: 0.45,
      }),
    ),
  );
  wallFrame.add(frameCanvas);
  const arcRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.42, 0.018, 12, 48)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    ),
  );
  arcRing.position.z = 0.04;
  wallFrame.add(arcRing);

  const innerGoldRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.28, 0.012, 10, 42)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
    ),
  );
  innerGoldRing.position.z = 0.045;
  wallFrame.add(innerGoldRing);
  root.add(wallFrame);

  // 2. Twin Flanking Architectural Bookshelves
  const leftShelf = buildBookshelf({
    mirrorSide: 1,
    woodMat: walnutMat,
    metalMat: brushedSteelMat,
    goldMat,
    emissiveStripMat: shelfStripMat,
  });
  leftShelf.position.set(-3.45, 0, -2.65);
  leftShelf.rotation.y = 0.24;
  root.add(leftShelf);

  const rightShelf = buildBookshelf({
    mirrorSide: -1,
    woodMat: walnutMat,
    metalMat: brushedSteelMat,
    goldMat,
    emissiveStripMat: shelfStripMat,
  });
  rightShelf.position.set(3.45, 0, -2.65);
  rightShelf.rotation.y = -0.24;
  root.add(rightShelf);

  // 3. Centerpiece Study Desk with Modern Interactive Desktop Computer
  const desk = new THREE.Group();
  desk.position.set(0, 0, -0.45);

  const deskShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.8, 2.7)),
    track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
      }),
    ),
  );
  deskShadow.rotation.x = -Math.PI * 0.5;
  deskShadow.position.y = 0.022;
  desk.add(deskShadow);

  const tableTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.45, 0.085, 1.48)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x162445,
        roughness: 0.34,
        metalness: 0.2,
      }),
    ),
  );
  tableTop.position.y = 0.92;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  desk.add(tableTop);

  // Golden & Electric-blue dual architectural desk rim
  const deskRimBlue = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.016, 0.04)), shelfStripMat);
  deskRimBlue.position.set(0, 0.87, 0.71);
  desk.add(deskRimBlue);

  const deskRimGold = new THREE.Mesh(track(new THREE.BoxGeometry(3.46, 0.012, 0.02)), goldMat);
  deskRimGold.position.set(0, 0.957, 0.735);
  desk.add(deskRimGold);

  // 4 brushed steel legs with gold foot collars
  const legGeo = track(new THREE.BoxGeometry(0.068, 0.9, 0.082));
  const collarGeo = track(new THREE.BoxGeometry(0.082, 0.06, 0.096));
  [
    [-1.54, 0.45, -0.56],
    [-1.54, 0.45, 0.56],
    [1.54, 0.45, -0.56],
    [1.54, 0.45, 0.56],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, brushedSteelMat);
    leg.position.set(lx!, ly!, lz!);
    leg.castShadow = true;
    desk.add(leg);

    const footCollar = new THREE.Mesh(collarGeo, goldMat);
    footCollar.position.set(lx!, 0.03, lz!);
    desk.add(footCollar);
  });

  // Gold-stitched midnight leather desk mat
  const mat = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.75, 0.01, 0.86)),
    track(
      new THREE.MeshStandardMaterial({ map: textures.deskMat, roughness: 0.72, metalness: 0.06 }),
    ),
  );
  mat.position.set(0, 0.968, 0.14);
  mat.receiveShadow = true;
  desk.add(mat);

  // Centerpiece Widescreen Interactive Desktop Monitor
  const { group: desktopMonitor, screenHitMesh: monitorScreenHitMesh } = buildDesktopMonitor(
    monitorTexture,
    goldMat,
  );
  desktopMonitor.position.set(0, 0.973, -0.14);
  desk.add(desktopMonitor);

  // Mechanical Keyboard + Ergonomic Mouse on Desk Mat
  const keyboard = buildMechanicalKeyboard(goldMat);
  keyboard.position.set(-0.08, 0.973, 0.25);
  desk.add(keyboard);

  const mouse = buildErgonomicMouse(goldMat);
  mouse.position.set(0.45, 0.973, 0.27);
  desk.add(mouse);

  // Sleek Studio Tower PC on right flank of desk
  const towerPc = buildStudioTowerPC(goldMat);
  towerPc.position.set(1.32, 0.965, -0.18);
  towerPc.rotation.y = -0.12;
  desk.add(towerPc);

  // Reference Tablet on left flank of desk (creative balance against Studio Tower PC)
  const tablet = buildTabletStand(textures.tabletScreen, goldMat);
  tablet.position.set(-1.02, 0.973, 0.02);
  tablet.rotation.y = 0.34;
  desk.add(tablet);

  // Articulated Warm Desk Lamp (far left of desk)
  const { lamp, light: lampLight } = buildDeskLamp();
  lamp.position.set(-1.38, 0.965, -0.38);
  lamp.rotation.y = -0.45;
  desk.add(lamp);

  // Stack of reference books on right foreground
  const deskBook1 = buildCompositeBook({
    width: 0.32,
    height: 0.44,
    depth: 0.052,
    coverColor: 0x1d4ed8,
    accentColor: 0xfbbf24,
  });
  deskBook1.rotation.set(Math.PI * 0.5, 0.14, 0);
  deskBook1.position.set(1.26, 0.992, 0.36);
  desk.add(deskBook1);

  const deskBook2 = buildCompositeBook({
    width: 0.29,
    height: 0.4,
    depth: 0.044,
    coverColor: 0x0f766e,
    accentColor: 0x7dd3fc,
  });
  deskBook2.rotation.set(Math.PI * 0.5, -0.08, 0);
  deskBook2.position.set(1.24, 1.038, 0.35);
  desk.add(deskBook2);

  // Ceramic Coffee Mug with gold rim
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.74, 0.97, 0.36);
  const mugBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.052, 0.046, 0.105, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.05 })),
  );
  mugBody.position.y = 0.052;
  mugBody.castShadow = true;
  mugGroup.add(mugBody);
  const mugGoldRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.052, 0.004, 8, 22)), goldMat);
  mugGoldRim.rotation.x = Math.PI * 0.5;
  mugGoldRim.position.y = 0.105;
  mugGroup.add(mugGoldRim);
  const mugCoffee = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.2 })),
  );
  mugCoffee.position.y = 0.098;
  mugGroup.add(mugCoffee);
  desk.add(mugGroup);

  root.add(desk);

  // 4. Floating Interactive 3D Educational Objects (framed around monitor without blocking center view)
  const addFloatingProp = (
    id: FloatingPropRef["id"],
    label: string,
    preset: FloatingPropRef["preset"],
    group: THREE.Group,
    pos: THREE.Vector3,
    rot: THREE.Euler,
    phase: number,
    amp: number,
    speed: number,
  ) => {
    group.position.copy(pos);
    group.rotation.copy(rot);
    const hitMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.6, 0.6, 0.6)),
      track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hitMesh.layers.set(1);
    hitMesh.userData["propId"] = id;
    hitMesh.userData["label"] = label;
    hitMesh.userData["preset"] = preset;
    group.add(hitMesh);

    root.add(group);
    floatingProps.push({
      group,
      hitMesh,
      basePos: pos.clone(),
      baseRot: rot.clone(),
      phase,
      amp,
      speed,
      id,
      label,
      preset,
    });
  };

  // Prop 1: Floating Hardcover Tome (upper-left arc)
  const floatBook = buildCompositeBook({
    width: 0.36,
    height: 0.48,
    depth: 0.08,
    coverColor: 0x2563eb,
    accentColor: 0xfbbf24,
    roughness: 0.3,
  });
  addFloatingProp(
    "book",
    "Documents & Notes Library",
    "shelf",
    floatBook,
    new THREE.Vector3(-2.05, 2.38, -0.05),
    new THREE.Euler(0.28, 0.55, -0.18),
    0.2,
    0.09,
    1.1,
  );

  // Prop 2: Floating Geometric Knowledge Prism (upper-right arc)
  const prismGroup = new THREE.Group();
  const prismOuterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      metalness: 0.08,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 1,
      ior: 1.55,
      thickness: 0.6,
      clearcoat: 1.0,
    }),
  );
  const prismOuter = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.22, 0)), prismOuterMat);
  prismGroup.add(prismOuter);
  const prismCore = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.1, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),
    ),
  );
  prismGroup.add(prismCore);
  const prismHalo = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.3, 0.012, 10, 40)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.1,
      }),
    ),
  );
  prismHalo.rotation.x = Math.PI * 0.36;
  prismGroup.add(prismHalo);
  addFloatingProp(
    "prism",
    "Aptitude & Logic Studio",
    "notes",
    prismGroup,
    new THREE.Vector3(2.05, 2.34, 0.05),
    new THREE.Euler(0.15, -0.4, 0.2),
    1.8,
    0.1,
    0.95,
  );

  // Prop 3: Floating Notebook & Stylus (mid-left foreground)
  const noteGroup = new THREE.Group();
  const pad = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.3, 0.4, 0.034)),
    track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })),
  );
  noteGroup.add(pad);
  const cover = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.31, 0.41, 0.012)),
    track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.25 })),
  );
  cover.position.z = -0.02;
  noteGroup.add(cover);
  const stylus = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.013, 0.009, 0.34, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.2 })),
  );
  stylus.position.set(0.21, 0.02, 0.05);
  stylus.rotation.z = -0.22;
  noteGroup.add(stylus);
  addFloatingProp(
    "notebook",
    "Study Notebook & Formulas",
    "desk",
    noteGroup,
    new THREE.Vector3(-2.22, 1.5, 0.52),
    new THREE.Euler(-0.18, 0.42, 0.14),
    3.1,
    0.075,
    1.2,
  );

  // Prop 4: Floating Algorithmic Code Cube Cluster (upper right-center)
  const codeGroup = new THREE.Group();
  const cMat1 = track(
    new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.25, metalness: 0.6 }),
  );
  const cMat2 = track(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.78 }),
  );
  const cubeA = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.16, 0.16)), cMat1);
  cubeA.position.set(-0.07, 0.05, 0);
  const cubeB = new THREE.Mesh(track(new THREE.BoxGeometry(0.13, 0.13, 0.13)), cMat2);
  cubeB.position.set(0.09, -0.05, 0.07);
  cubeB.rotation.set(0.4, 0.5, 0.2);
  const wireFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 0.32, 0.32)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
      }),
    ),
  );
  codeGroup.add(cubeA, cubeB, wireFrame);
  addFloatingProp(
    "code",
    "Programming & DSA Sandbox",
    "coding",
    codeGroup,
    new THREE.Vector3(1.38, 2.72, -0.62),
    new THREE.Euler(0.3, -0.5, 0.12),
    4.2,
    0.085,
    1.05,
  );

  // Prop 5: Floating Media Play Frame (mid-right foreground)
  const mediaGroup = new THREE.Group();
  const mediaRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.17, 0.022, 14, 36)), goldMat);
  const playTri = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.08, 0.125, 3)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    ),
  );
  playTri.rotation.z = -Math.PI * 0.5;
  playTri.position.x = 0.02;
  mediaGroup.add(mediaRing, playTri);
  addFloatingProp(
    "media",
    "Video Tutorials Library",
    "media",
    mediaGroup,
    new THREE.Vector3(2.22, 1.52, 0.48),
    new THREE.Euler(-0.1, -0.38, 0),
    5.4,
    0.08,
    1.15,
  );

  // 5. Dual Luminous Atmospheric Study Particles (Electric Blue + Warm Gold)
  const createParticleField = (
    count: number,
    map: THREE.CanvasTexture,
    size: number,
    seedOffset: number,
  ) => {
    const geo = track(new THREE.BufferGeometry());
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const k = i + seedOffset;
      pos[i * 3] = ((Math.sin(k * 12.9898) * 43758.5453) % 1) * 9 - 4.5;
      pos[i * 3 + 1] = 0.4 + Math.abs((Math.cos(k * 78.233) * 19234.12) % 1) * 3.8;
      pos[i * 3 + 2] = ((Math.sin(k * 39.123) * 91823.4) % 1) * 5.2 - 2.6;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = track(
      new THREE.PointsMaterial({
        size,
        map,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    root.add(pts);
    return pts;
  };

  const particles = createParticleField(isMobile ? 55 : 110, textures.particleGlow, 0.072, 1);
  const goldParticles = createParticleField(
    isMobile ? 35 : 70,
    textures.goldParticleGlow,
    0.068,
    300,
  );

  return {
    root,
    floatingProps,
    monitorScreenHitMesh,
    particles,
    goldParticles,
    lampLight,
    coveLight,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
