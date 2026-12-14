import { SUBJECT_META } from "../data/syllabus.js";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const todayStr = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const addDaysToDateStr = (dateStr, days) => {
  const date = new Date(`${dateStr || todayStr()}T00:00:00`);
  date.setDate(date.getDate() + days);
  return todayStr(date);
};
const isValidDateStr = (dateStr) => {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const date = new Date(`${dateStr}T00:00:00`);
  return !Number.isNaN(date.getTime()) && todayStr(date) === dateStr;
};
const safeStorage = {
  async get(key) {
    try {
      if (typeof window !== "undefined" && typeof window.storage?.get === "function") {
        const result = await window.storage.get(key, false);
        if (typeof result?.value === "string" && result.value.length > 0) return result.value;
      }
    } catch {
      // Try browser storage if host storage is unavailable.
    }
    try {
      return typeof window === "undefined" ? null : window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      if (typeof window !== "undefined" && typeof window.storage?.set === "function") {
        await window.storage.set(key, value, false);
      }
    } catch {
      // Try browser storage if host storage is unavailable.
    }
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(key, value);
    } catch {
      // Storage can be unavailable in private browsing or when quota is exhausted.
    }
  },
};
function daysBetween(dateStr) {
  if (!isValidDateStr(dateStr)) return null;
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
}
function fmtMin(m) {
  if (m == null || isNaN(m)) return "—";
  m = Math.round(m);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}
function timeAgo(ts) {
  if (!ts) return "Never";
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}
function fmtDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function buildInitialSubjects() {
  const subjects = {};
  for (const key of Object.keys(SUBJECT_META)) {
    const meta = SUBJECT_META[key];
    const chapters = [];
    for (const [unit, names] of meta.units) {
      for (const name of names) chapters.push({ id: `${key}-${slug(name)}`, name, unit, resources: [] });
    }
    subjects[key] = { chapters, minPerQ: meta.defaultMinPerQ, minPerPct: meta.defaultMinPerPct };
  }
  return subjects;
}

function defaultData() {
  return {
    version: 4,
    subjects: buildInitialSubjects(),
    weights: { theory: 34, question: 33, revision: 33 },
    globalMinPerQ: 1.5,
    sessionHistory: [],
    chapterMeta: { physics: {}, chemistry: {}, biology: {} },
    tests: [],
    dailyInput: { hours: 3, energy: "Medium", homework: "", manualMode: null },
    missionChecks: {},
    settings: { accent: "#7C6FEE", darkMode: true },
  };
}

const STORAGE_KEY = "study_os_v4";

export function normalizeData(raw) {
  const base = defaultData();
  if (!raw || typeof raw !== "object") return base;
  const subjects = {};
  for (const key of Object.keys(SUBJECT_META)) {
    const template = base.subjects[key];
    const incoming = raw.subjects?.[key];
    const incomingChapters = Array.isArray(incoming?.chapters) ? incoming.chapters : [];
    const savedById = new Map(incomingChapters.filter((chapter) => chapter?.id).map((chapter) => [chapter.id, chapter]));
    const normalizeChapter = (chapter, fallback) => ({
      ...fallback,
      id: chapter?.id || fallback.id,
      name: typeof chapter?.name === "string" && chapter.name ? chapter.name : fallback.name,
      unit: typeof chapter?.unit === "string" && chapter.unit ? chapter.unit : fallback.unit,
      resources: Array.isArray(chapter?.resources) ? chapter.resources.filter((r) => r && typeof r === "object").map((r) => {
        const priority = ["mandatory", "recommended", "mastery"].includes(r.priority) ? r.priority : "recommended";
        if (r.type === "question") {
          const totalQuestions = r.totalQuestions == null || r.totalQuestions === "" || !Number.isFinite(Number(r.totalQuestions))
            ? null
            : Math.max(1, Math.round(Number(r.totalQuestions)));
          return {
            id: r.id || uid(),
            name: typeof r.name === "string" && r.name ? r.name : "Untitled Resource",
            type: "question",
            priority,
            totalQuestions,
            completedQuestions: totalQuestions == null
              ? Math.max(0, Math.round(Number(r.completedQuestions) || 0))
              : clamp(Math.round(Number(r.completedQuestions) || 0), 0, totalQuestions),
            minPerQ: r.minPerQ == null || r.minPerQ === "" ? null : Math.max(0.1, Number(r.minPerQ) || 0.1),
            lastUpdated: r.lastUpdated || null,
          };
        }
        return {
          id: r.id || uid(),
          name: typeof r.name === "string" && r.name ? r.name : "Untitled Resource",
          type: "theory",
          category: r.category === "revision" ? "revision" : "theory",
          priority,
          studyProgress: clamp(Number(r.studyProgress) || 0, 0, 100),
          confidence: clamp(Number(r.confidence) || 0, 0, 100),
          minPerPct: r.minPerPct == null || r.minPerPct === "" ? null : Math.max(0.1, Number(r.minPerPct) || 0.1),
          lastUpdated: r.lastUpdated || null,
        };
      }) : [],
    });

    const chapters = template.chapters.map((chapter) => normalizeChapter(savedById.get(chapter.id), chapter));
    incomingChapters.filter((chapter) => chapter?.id && !chapters.some((known) => known.id === chapter.id))
      .forEach((chapter) => chapters.push(normalizeChapter(chapter, {
        id: chapter.id,
        name: "Custom Chapter",
        unit: "Custom Unit",
        resources: [],
      })));
    subjects[key] = {
      chapters,
      minPerQ: Math.max(0.1, Number(incoming?.minPerQ) || template.minPerQ),
      minPerPct: Math.max(0.1, Number(incoming?.minPerPct) || template.minPerPct),
    };
  }

  const weightsRaw = raw.weights || base.weights;
  const weights = {
    theory: clamp(Number(weightsRaw.theory ?? base.weights.theory) || 0, 0, 100),
    question: clamp(Number(weightsRaw.question ?? base.weights.question) || 0, 0, 100),
    revision: clamp(Number(weightsRaw.revision ?? base.weights.revision) || 0, 0, 100),
  };

  const chapterMeta = {};
  for (const key of Object.keys(SUBJECT_META)) {
    chapterMeta[key] = {};
    const savedMeta = raw.chapterMeta?.[key] || {};
    Object.entries(savedMeta).forEach(([chapterId, meta]) => {
      if (!meta || typeof meta !== "object") return;
      chapterMeta[key][chapterId] = {
        difficulty: ["Easy", "Medium", "Hard"].includes(meta.difficulty) ? meta.difficulty : "Medium",
        notes: {
          observations: typeof meta.notes?.observations === "string" ? meta.notes.observations : "",
          weakAreas: typeof meta.notes?.weakAreas === "string" ? meta.notes.weakAreas : "",
        },
        lastRevised: isValidDateStr(meta.lastRevised) ? meta.lastRevised : null,
        nextRevision: isValidDateStr(meta.nextRevision) ? meta.nextRevision : null,
        revisionHistory: Array.isArray(meta.revisionHistory) ? meta.revisionHistory.filter((entry) => Number.isFinite(Number(entry))) : [],
        completed: Boolean(meta.completed),
      };
    });
  }

  const tests = (Array.isArray(raw.tests) ? raw.tests : []).filter((test) => test && typeof test === "object").map((test) => {
    const chapters = (Array.isArray(test.chapters) ? test.chapters : []).filter((selection) =>
      selection && subjects[selection.subjectKey]?.chapters.some((chapter) => chapter.id === selection.chapterId)
    );
    return {
      ...test,
      id: test.id || uid(),
      name: typeof test.name === "string" ? test.name : "",
      date: isValidDateStr(test.date) ? test.date : "",
      notes: typeof test.notes === "string" ? test.notes : "",
      priority: ["Normal", "High", "Critical"].includes(test.priority) ? test.priority : "Normal",
      chapters,
      subjects: [...new Set(chapters.map((chapter) => chapter.subjectKey))],
    };
  });

  return {
    ...base,
    ...raw,
    version: 5,
    subjects,
    weights,
    globalMinPerQ: Number(raw.globalMinPerQ) > 0 ? Number(raw.globalMinPerQ) : base.globalMinPerQ,
    sessionHistory: Array.isArray(raw.sessionHistory) ? raw.sessionHistory : [],
    chapterMeta,
    tests,
    dailyInput: {
      ...base.dailyInput,
      ...(raw.dailyInput || {}),
      hours: clamp(Number(raw.dailyInput?.hours ?? base.dailyInput.hours) || 0, 0, 16),
      energy: ["Low", "Medium", "High"].includes(raw.dailyInput?.energy) ? raw.dailyInput.energy : base.dailyInput.energy,
      homework: typeof raw.dailyInput?.homework === "string" ? raw.dailyInput.homework : "",
      manualMode: ["Normal", "Catch-up", "Revision", "Mastery"].includes(raw.dailyInput?.manualMode) ? raw.dailyInput.manualMode : null,
    },
    missionChecks: raw.missionChecks && typeof raw.missionChecks === "object" ? raw.missionChecks : {},
    settings: { ...base.settings, ...(raw.settings || {}) },
  };
}

export {
  uid,
  slug,
  clamp,
  todayStr,
  daysBetween,
  addDaysToDateStr,
  isValidDateStr,
  safeStorage,
  fmtMin,
  timeAgo,
  fmtDate,
  buildInitialSubjects,
  defaultData,
  STORAGE_KEY,
};
