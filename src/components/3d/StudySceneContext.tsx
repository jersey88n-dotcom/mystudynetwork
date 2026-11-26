import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  getStudySection,
  type StudySectionConfig,
  type StudySectionId,
} from "@/lib/study-sections";

export type CameraPreset =
  | "hero"
  | "overview"
  | "desk"
  | "monitor"
  | "shelf"
  | "coding"
  | "notes"
  | "media"
  | "auth"
  | "orbit";

export type MonitorHitTarget = StudySectionId | "launch" | null;

type StudySceneContextValue = {
  preset: CameraPreset;
  setManualPreset: (preset: CameraPreset | null) => void;
  routePreset: CameraPreset;
  setRoutePreset: (preset: CameraPreset) => void;
  cinemaMode: boolean;
  setCinemaMode: (on: boolean) => void;
  hoveredPropLabel: string | null;
  setHoveredPropLabel: (label: string | null) => void;
  activeSection: StudySectionId;
  selectStudySection: (id: StudySectionId, focusCamera?: boolean) => void;
  hoveredMonitorTarget: MonitorHitTarget;
  setHoveredMonitorTarget: (target: MonitorHitTarget) => void;
  registerLaunchHandler: (handler: ((section: StudySectionConfig) => void) | null) => void;
  launchActiveSection: (overrideId?: StudySectionId) => void;
};

const StudySceneContext = createContext<StudySceneContextValue | null>(null);

export function StudySceneProvider({ children }: { children: ReactNode }) {
  const [routePreset, setRoutePresetState] = useState<CameraPreset>("hero");
  const [manualPreset, setManualPreset] = useState<CameraPreset | null>(null);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [hoveredPropLabel, setHoveredPropLabel] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<StudySectionId>("programming");
  const [hoveredMonitorTarget, setHoveredMonitorTarget] = useState<MonitorHitTarget>(null);
  const launchHandlerRef = useRef<((section: StudySectionConfig) => void) | null>(null);

  const setRoutePreset = useCallback((next: CameraPreset) => {
    setRoutePresetState(next);
    setManualPreset(null);
    setCinemaMode(false);
  }, []);

  const selectStudySection = useCallback((id: StudySectionId, focusCamera = true) => {
    setActiveSection(id);
    if (focusCamera) {
      setManualPreset("monitor");
    }
  }, []);

  const registerLaunchHandler = useCallback(
    (handler: ((section: StudySectionConfig) => void) | null) => {
      launchHandlerRef.current = handler;
    },
    [],
  );

  const launchActiveSection = useCallback(
    (overrideId?: StudySectionId) => {
      const target = getStudySection(overrideId ?? activeSection);
      launchHandlerRef.current?.(target);
    },
    [activeSection],
  );

  const value = useMemo<StudySceneContextValue>(
    () => ({
      preset: manualPreset ?? routePreset,
      setManualPreset,
      routePreset,
      setRoutePreset,
      cinemaMode,
      setCinemaMode,
      hoveredPropLabel,
      setHoveredPropLabel,
      activeSection,
      selectStudySection,
      hoveredMonitorTarget,
      setHoveredMonitorTarget,
      registerLaunchHandler,
      launchActiveSection,
    }),
    [
      manualPreset,
      routePreset,
      setRoutePreset,
      cinemaMode,
      hoveredPropLabel,
      activeSection,
      selectStudySection,
      hoveredMonitorTarget,
      registerLaunchHandler,
      launchActiveSection,
    ],
  );

  return <StudySceneContext.Provider value={value}>{children}</StudySceneContext.Provider>;
}

export function useStudyScene() {
  const ctx = useContext(StudySceneContext);
  if (!ctx) {
    throw new Error("useStudyScene must be used inside StudySceneProvider");
  }
  return ctx;
}
