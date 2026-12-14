const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const todayStr = (d = new Date()) => d.toISOString().slice(0, 10);
function daysBetween(dateStr) {
  if (!dateStr) return null;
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
  const weightsRaw = raw.weights || base.weights;
  const weights = {
    theory: clamp(Number(weightsRaw.theory) || 0, 0, 100),
    question: clamp(Number(weightsRaw.question) || 0, 0, 100),
    revision: clamp(Number(weightsRaw.revision) || 0, 0, 100),
  };
  return {
    ...base,
    ...raw,
    version: 5,
    weights,
    globalMinPerQ: Number(raw.globalMinPerQ) > 0 ? Number(raw.globalMinPerQ) : base.globalMinPerQ,
    sessionHistory: Array.isArray(raw.sessionHistory) ? raw.sessionHistory : [],
    tests: Array.isArray(raw.tests) ? raw.tests : [],
    dailyInput: {
      ...base.dailyInput,
      ...(raw.dailyInput || {}),
      hours: clamp(Number(raw.dailyInput?.hours ?? base.dailyInput.hours) || 0, 0, 18),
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
  fmtMin,
  timeAgo,
  fmtDate,
  buildInitialSubjects,
  defaultData,
  STORAGE_KEY,
};
