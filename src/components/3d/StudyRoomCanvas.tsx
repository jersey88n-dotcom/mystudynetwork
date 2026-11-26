import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { getStudySection, type StudySectionId } from "@/lib/study-sections";
import { useTheme } from "@/lib/theme";
import {
  createMonitorScreenController,
  hitTestMonitorUV,
  type MonitorScreenController,
} from "./monitor-ui";
import { createRoomTextures } from "./room-materials";
import { buildStudyRoomScene } from "./room-models";
import { useStudyScene, type CameraPreset } from "./StudySceneContext";

type CameraTarget = {
  pos: [number, number, number];
  look: [number, number, number];
};

const CAMERA_PRESETS: Record<CameraPreset, CameraTarget> = {
  hero: { pos: [-0.42, 2.02, 3.65], look: [0.08, 1.56, -0.55] },
  overview: { pos: [0, 2.55, 5.1], look: [0, 1.48, -0.95] },
  desk: { pos: [-0.26, 1.82, 2.38], look: [0, 1.48, -0.5] },
  monitor: { pos: [0, 1.72, 1.46], look: [0, 1.68, -0.57] },
  shelf: { pos: [-1.45, 2.15, 2.8], look: [-2.75, 1.85, -2.2] },
  coding: { pos: [0.16, 1.7, 1.78], look: [0, 1.66, -0.55] },
  notes: { pos: [1.1, 1.88, 2.4], look: [0.85, 1.42, -0.45] },
  media: { pos: [1.35, 1.75, 2.25], look: [0.65, 1.35, -0.45] },
  auth: { pos: [-0.75, 1.75, 3.1], look: [-0.1, 1.55, -0.55] },
  orbit: { pos: [0, 2.35, 4.7], look: [0, 1.48, -0.6] },
};

// Module-level preallocated helpers for zero GC in render loop
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0.08, 1.56, -0.55);
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function isInteractiveDomTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "a, button, input, textarea, select, [role='dialog'], [role='menu'], [data-interactive-ui='true']",
    ),
  );
}

export function StudyRoomCanvas() {
  const mountRef = useRef<HTMLDivElement>(null);
  const monitorControllerRef = useRef<MonitorScreenController | null>(null);
  const {
    preset,
    setManualPreset,
    cinemaMode,
    setHoveredPropLabel,
    activeSection,
    selectStudySection,
    hoveredMonitorTarget,
    setHoveredMonitorTarget,
    launchActiveSection,
  } = useStudyScene();
  const { theme } = useTheme();
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    preset,
    cinemaMode,
    theme,
    activeSection,
    hoveredMonitorTarget,
    pointerX: 0,
    pointerY: 0,
  });

  stateRef.current.preset = preset;
  stateRef.current.cinemaMode = cinemaMode;
  stateRef.current.theme = theme;
  stateRef.current.activeSection = activeSection;
  stateRef.current.hoveredMonitorTarget = hoveredMonitorTarget;

  const callbacksRef = useRef({
    setManualPreset,
    setHoveredPropLabel,
    selectStudySection,
    setHoveredMonitorTarget,
    launchActiveSection,
  });
  callbacksRef.current = {
    setManualPreset,
    setHoveredPropLabel,
    selectStudySection,
    setHoveredMonitorTarget,
    launchActiveSection,
  };

  // Re-render interactive 3D monitor texture whenever selected section or hover changes
  useEffect(() => {
    monitorControllerRef.current?.renderScreen(activeSection, hoveredMonitorTarget);
  }, [activeSection, hoveredMonitorTarget]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isMobile = window.innerWidth < 768;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReduced = reducedMotionQuery.matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2),
    );
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const dom = renderer.domElement;
    dom.style.display = "block";
    dom.style.width = "100%";
    dom.style.height = "100%";
    container.appendChild(dom);

    const scene = new THREE.Scene();
    const darkBg = new THREE.Color(0x060d1f);
    const lightBg = new THREE.Color(0xdbeafe);
    scene.background = darkBg.clone();
    scene.fog = new THREE.FogExp2(0x060d1f, 0.04);

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 56 : 46,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      40,
    );
    camera.position.set(-0.42, 2.15, 4.4);
    camera.lookAt(_currentLook);

    // Procedural Studio IBL
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm/Cool + Golden Architectural Lighting Rig (<= 3 shadow casters)
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x091229, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.55);
    keyLight.position.set(3.5, 5.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.92);
    rimLight.position.set(-4.5, 3.8, -3.5);
    scene.add(rimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createRoomTextures(maxAnisotropy);
    const monitorController = createMonitorScreenController(maxAnisotropy);
    monitorControllerRef.current = monitorController;
    monitorController.renderScreen(
      stateRef.current.activeSection,
      stateRef.current.hoveredMonitorTarget,
    );

    const bundle = buildStudyRoomScene(textures, monitorController.texture, {
      isSoftwareGl,
      isMobile,
    });
    bundle.lampLight.castShadow = !isSoftwareGl;
    scene.add(bundle.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster on layer 1 (interactive desktop monitor screen + floating props)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const interactiveMeshes: THREE.Object3D[] = [
      bundle.monitorScreenHitMesh,
      ...bundle.floatingProps.map((p) => p.hitMesh),
    ];
    let activeHoverPropId: string | null = null;
    let lastRaycast = 0;

    const clearHoverStates = () => {
      if (activeHoverPropId) {
        activeHoverPropId = null;
        callbacksRef.current.setHoveredPropLabel(null);
      }
      if (stateRef.current.hoveredMonitorTarget !== null) {
        callbacksRef.current.setHoveredMonitorTarget(null);
      }
      document.body.style.cursor = "";
    };

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      stateRef.current.pointerX = (e.clientX / w - 0.5) * 2;
      stateRef.current.pointerY = (e.clientY / h - 0.5) * 2;

      if (isInteractiveDomTarget(e.target)) {
        clearHoverStates();
        return;
      }

      const now = performance.now();
      if (now - lastRaycast < 45) return;
      lastRaycast = now;

      _pointerNdc.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);

      if (hits.length > 0) {
        const hit = hits[0]!;
        if (hit.object === bundle.monitorScreenHitMesh && hit.uv) {
          const monitorHit = hitTestMonitorUV(hit.uv.x, hit.uv.y);
          if (monitorHit !== stateRef.current.hoveredMonitorTarget) {
            callbacksRef.current.setHoveredMonitorTarget(monitorHit);
          }
          if (monitorHit === "launch") {
            const sec = getStudySection(stateRef.current.activeSection);
            callbacksRef.current.setHoveredPropLabel(`Open ${sec.title}`);
          } else if (monitorHit) {
            const sec = getStudySection(monitorHit);
            callbacksRef.current.setHoveredPropLabel(`${sec.title} · Click on screen`);
          } else {
            callbacksRef.current.setHoveredPropLabel(null);
          }
          activeHoverPropId = null;
          document.body.style.cursor = monitorHit ? "pointer" : "";
          return;
        }

        if (stateRef.current.cinemaMode) {
          const propId = String(hit.object.userData["propId"] ?? "");
          const label = String(hit.object.userData["label"] ?? "");
          if (propId !== activeHoverPropId) {
            activeHoverPropId = propId;
            callbacksRef.current.setHoveredPropLabel(label || null);
          }
          if (stateRef.current.hoveredMonitorTarget !== null) {
            callbacksRef.current.setHoveredMonitorTarget(null);
          }
          document.body.style.cursor = "pointer";
          return;
        }
      }

      clearHoverStates();
    };

    const onPointerClick = (e: MouseEvent) => {
      if (isInteractiveDomTarget(e.target)) return;

      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      _pointerNdc.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length === 0) return;

      const hit = hits[0]!;
      if (hit.object === bundle.monitorScreenHitMesh && hit.uv) {
        const target = hitTestMonitorUV(hit.uv.x, hit.uv.y);
        if (!target) {
          callbacksRef.current.setManualPreset("monitor");
          return;
        }
        if (target === "launch") {
          callbacksRef.current.launchActiveSection();
          return;
        }
        const clickedId: StudySectionId = target;
        if (clickedId === stateRef.current.activeSection && stateRef.current.preset === "monitor") {
          callbacksRef.current.launchActiveSection(clickedId);
        } else {
          callbacksRef.current.selectStudySection(clickedId, true);
        }
        return;
      }

      if (stateRef.current.cinemaMode) {
        const presetHit = hit.object.userData["preset"] as CameraPreset | undefined;
        if (presetHit) callbacksRef.current.setManualPreset(presetHit);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("click", onPointerClick);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = w < 768 ? 56 : 46;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const onMotionChange = (ev: MediaQueryListEvent) => {
      prefersReduced = ev.matches;
      if (prefersReduced) {
        renderer.render(scene, camera);
      }
    };
    reducedMotionQuery.addEventListener("change", onMotionChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    dom.addEventListener("webglcontextlost", onContextLost);
    dom.addEventListener("webglcontextrestored", onContextRestored);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateScene(delta: number, elapsed: number) {
      const {
        preset: p,
        cinemaMode: isCinema,
        theme: activeTheme,
        pointerX,
        pointerY,
      } = stateRef.current;
      const cfg = CAMERA_PRESETS[p] ?? CAMERA_PRESETS.hero;

      const isDark = activeTheme === "dark";
      const bgTarget = isDark ? darkBg : lightBg;
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(bgTarget, Math.min(1, delta * 3));
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(bgTarget, Math.min(1, delta * 3));
        scene.fog.density = isDark ? 0.04 : 0.025;
      }
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        isDark ? 0.78 : 1.18,
        3.5,
        delta,
      );
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        isDark ? 1.55 : 2.1,
        3.5,
        delta,
      );
      bundle.lampLight.intensity = THREE.MathUtils.damp(
        bundle.lampLight.intensity,
        isDark ? 5.4 : 2.5,
        3.5,
        delta,
      );

      if (p === "orbit") {
        const angle = elapsed * 0.22;
        _targetPos.set(
          Math.sin(angle) * 4.4,
          2.22 + Math.sin(elapsed * 0.4) * 0.22,
          Math.cos(angle) * 4.5,
        );
        _targetLook.set(0, 1.5, -0.65);
      } else {
        const parallaxScale = p === "monitor" ? 0.06 : isCinema ? 0.36 : 0.16;
        _targetPos.set(
          cfg.pos[0] + pointerX * parallaxScale,
          cfg.pos[1] - pointerY * (parallaxScale * 0.55),
          cfg.pos[2],
        );
        _targetLook.set(
          cfg.look[0] + pointerX * (p === "monitor" ? 0.02 : 0.05),
          cfg.look[1] - pointerY * (p === "monitor" ? 0.015 : 0.035),
          cfg.look[2],
        );
      }

      if (prefersReduced) {
        camera.position.copy(_targetPos);
        _currentLook.copy(_targetLook);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 3.6, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 3.6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 3.6, delta);

        _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _targetLook.x, 4.2, delta);
        _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _targetLook.y, 4.2, delta);
        _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _targetLook.z, 4.2, delta);
      }
      camera.lookAt(_currentLook);

      if (!prefersReduced) {
        for (let i = 0; i < bundle.floatingProps.length; i++) {
          const prop = bundle.floatingProps[i]!;
          const isHovered = activeHoverPropId === prop.id;
          const hoverBoost = isHovered ? 0.08 : 0;
          prop.group.position.y =
            prop.basePos.y + Math.sin(elapsed * prop.speed + prop.phase) * prop.amp + hoverBoost;
          prop.group.rotation.y = prop.baseRot.y + Math.sin(elapsed * 0.5 + prop.phase) * 0.18;
          prop.group.rotation.z = prop.baseRot.z + Math.cos(elapsed * 0.45 + prop.phase) * 0.06;
          const targetScale = isHovered ? 1.12 : 1.0;
          const nextScale = THREE.MathUtils.damp(prop.group.scale.x, targetScale, 8, delta);
          prop.group.scale.setScalar(nextScale);
        }

        bundle.particles.rotation.y = elapsed * 0.024;
        bundle.particles.position.y = Math.sin(elapsed * 0.35) * 0.08;
        bundle.goldParticles.rotation.y = -elapsed * 0.018;
        bundle.goldParticles.position.y = Math.cos(elapsed * 0.32) * 0.07;
      }
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      updateScene(delta, elapsed);
      renderer.render(scene, camera);

      if (prefersReduced) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (prefersReduced) {
      updateScene(0.016, 0);
      renderer.render(scene, camera);
    } else {
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onPointerClick);
      window.removeEventListener("resize", onResize);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      dom.removeEventListener("webglcontextlost", onContextLost);
      dom.removeEventListener("webglcontextrestored", onContextRestored);
      document.body.style.cursor = "";
      monitorControllerRef.current = null;
      monitorController.dispose();
      envTarget.dispose();
      bundle.dispose();
      textures.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, []);

  const clearView = cinemaMode || preset === "monitor";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {contextLost ? (
        <div
          className="size-full bg-cover bg-center opacity-30"
          style={{
            backgroundImage: "url('/src/assets/images/study_space_hero_1795488367436.jpg')",
          }}
        />
      ) : (
        <div ref={mountRef} className="size-full" />
      )}
      {/* Measured left-to-right & bottom edge contrast scrim so hero typography reads cleanly while the 3D desktop computer monitor stays luminous */}
      <div
        className={
          clearView
            ? "pointer-events-none absolute inset-0 bg-gradient-to-b from-background/20 via-transparent to-background/45 transition-opacity duration-500"
            : "pointer-events-none absolute inset-0 bg-gradient-to-r from-background/72 via-background/30 to-background/18 transition-opacity duration-500"
        }
      />
    </div>
  );
}
