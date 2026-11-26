import { describe, expect, it } from "vitest";

import { hitTestMonitorUV } from "@/components/3d/monitor-ui";
import { getStudySection, STUDY_SECTIONS } from "@/lib/study-sections";

describe("3D Study Monitor & Sections", () => {
  it("exposes all 5 interactive study sections with valid routes", () => {
    expect(STUDY_SECTIONS.map((s) => s.id)).toEqual([
      "pdfs",
      "programming",
      "dsa",
      "aptitude",
      "resources",
    ]);
    expect(getStudySection("dsa").search).toEqual({ q: "DSA" });
    expect(getStudySection("pdfs").to).toBe("/documents");
  });

  it("maps UV coordinates on the 3D monitor screen to section cards and launch CTA", () => {
    // Card 0 (pdfs) spans x: 42..488 / 1440, y: 122..248 / 900 -> u ~ 0.18, v ~ 0.80
    expect(hitTestMonitorUV(0.18, 0.8)).toBe("pdfs");
    // Card 2 (dsa) spans y: 410..536 / 900 -> py=473 -> v = 1 - 473/900 ~ 0.474
    expect(hitTestMonitorUV(0.18, 0.47)).toBe("dsa");
    // Launch button spans x: 540..872 / 1440 (u ~ 0.49), y: 760..824 / 900 (v ~ 0.12)
    expect(hitTestMonitorUV(0.49, 0.12)).toBe("launch");
    // Empty area returns null
    expect(hitTestMonitorUV(0.95, 0.95)).toBeNull();
  });
});
