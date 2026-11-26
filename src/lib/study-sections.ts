export type StudySectionId = "pdfs" | "programming" | "dsa" | "aptitude" | "resources";

export type StudySectionConfig = {
  id: StudySectionId;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  to: "/documents" | "/programming" | "/aptitude" | "/videos" | "/dashboard";
  search?: { q: string };
  accentHex: string;
  accentSoft: string;
  cameraPreset: "desk" | "coding" | "notes" | "media" | "shelf";
  highlights: string[];
  screenPreviewTitle: string;
  screenItems: { label: string; meta: string }[];
};

export const STUDY_SECTIONS: StudySectionConfig[] = [
  {
    id: "pdfs",
    title: "PDFs & Notes",
    shortTitle: "PDFs & Notes",
    tagline: "Lecture slides, cheat sheets & textbooks",
    description:
      "Upload PDFs, PPT decks, Word docs, and revision notes with instant preview, category filters, and progress tracking.",
    to: "/documents",
    accentHex: "#38bdf8",
    accentSoft: "rgba(56, 189, 248, 0.16)",
    cameraPreset: "shelf",
    highlights: ["PDF Preview", "PPT & DOC", "Notes Sync"],
    screenPreviewTitle: "Private Document Vault",
    screenItems: [
      { label: "Operating_Systems_Unit3.pdf", meta: "PDF · 4.2 MB · Notes" },
      { label: "DBMS_Normalization_Summary.pdf", meta: "Cheat Sheet · 1.8 MB" },
      { label: "Computer_Networks_Slides.pptx", meta: "Lecture Slides · 6.4 MB" },
      { label: "Discrete_Math_Formulas.txt", meta: "Revision Note · Completed" },
    ],
  },
  {
    id: "programming",
    title: "Programming",
    shortTitle: "C / C++ / Java / Python",
    tagline: "Multi-language code solutions & notes",
    description:
      "Master C, C++, Java, and Python with syntax-clean code snippets, topic tags, complexity notes, and copy-ready answers.",
    to: "/programming",
    accentHex: "#34d399",
    accentSoft: "rgba(52, 211, 153, 0.16)",
    cameraPreset: "coding",
    highlights: ["C & C++", "Java", "Python"],
    screenPreviewTitle: "Language Track · C, C++, Java, Python",
    screenItems: [
      { label: "C · Dynamic Memory & Pointers", meta: "Easy · Completed" },
      { label: "C++ · STL Priority Queue & Maps", meta: "Medium · In Progress" },
      { label: "Java · Streams, OOP & Threads", meta: "Medium · Completed" },
      { label: "Python · Decorators & Generators", meta: "Easy · Review Again" },
    ],
  },
  {
    id: "dsa",
    title: "DSA Questions",
    shortTitle: "DSA Questions",
    tagline: "Arrays, Trees, Graphs & Dynamic Programming",
    description:
      "Drill classic interview patterns, track Easy/Medium/Hard difficulty levels, and revisit tricky edge cases before interviews.",
    to: "/programming",
    search: { q: "DSA" },
    accentHex: "#fbbf24",
    accentSoft: "rgba(251, 191, 36, 0.18)",
    cameraPreset: "coding",
    highlights: ["Graphs & DP", "Trees", "Difficulty Tags"],
    screenPreviewTitle: "DSA Problem Bank · 13 Core Topics",
    screenItems: [
      { label: "Dijkstra Shortest Path (Graph)", meta: "Hard · O((V+E) log V)" },
      { label: "0/1 Knapsack (Dynamic Prog.)", meta: "Medium · Tabulation" },
      { label: "LRU Cache Design (Hashing)", meta: "Medium · O(1) Lookup" },
      { label: "Lowest Common Ancestor (Tree)", meta: "Medium · DFS Recursion" },
    ],
  },
  {
    id: "aptitude",
    title: "Aptitude & Reasoning",
    shortTitle: "Aptitude & Logic",
    tagline: "Quantitative math, puzzles & HR interview",
    description:
      "Practice quantitative formulas, logical reasoning puzzles, and structured STAR behavioral interview answers side by side.",
    to: "/aptitude",
    accentHex: "#f59e0b",
    accentSoft: "rgba(245, 158, 11, 0.16)",
    cameraPreset: "notes",
    highlights: ["Quant Shortcuts", "Logical Puzzles", "HR STAR"],
    screenPreviewTitle: "Placement & Reasoning Studio",
    screenItems: [
      { label: "Time, Speed & Relative Motion", meta: "Aptitude · Formulas" },
      { label: "Permutations & Probability", meta: "Aptitude · In Progress" },
      { label: "Circular Seating & Syllogisms", meta: "Logical Reasoning" },
      { label: "Tell Me About a Challenge (STAR)", meta: "HR Interview · Ready" },
    ],
  },
  {
    id: "resources",
    title: "Study Resources",
    shortTitle: "Study Resources",
    tagline: "Video library, workspace & backup tools",
    description:
      "Watch YouTube lectures, save external course links, upload study recordings, and review your full workspace activity.",
    to: "/videos",
    accentHex: "#818cf8",
    accentSoft: "rgba(129, 140, 248, 0.16)",
    cameraPreset: "media",
    highlights: ["Video Player", "Course Links", "Workspace Sync"],
    screenPreviewTitle: "Video Library & Workspace Hub",
    screenItems: [
      { label: "Graph Algorithms Full Walkthrough", meta: "YouTube · 42 mins" },
      { label: "System Design Basics Lecture", meta: "Video Upload · Saved" },
      { label: "Overall Study Mastery & History", meta: "Dashboard Overview" },
      { label: "Export JSON Study Backup", meta: "Workspace Sync" },
    ],
  },
];

export function getStudySection(id: StudySectionId): StudySectionConfig {
  return STUDY_SECTIONS.find((s) => s.id === id) ?? STUDY_SECTIONS[0]!;
}
