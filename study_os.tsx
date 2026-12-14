import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  LayoutDashboard, Target, Atom, FlaskConical, Dna, History, BarChart3,
  Settings2, ChevronRight, X, Clock, Flame, TrendingUp,
  Download, Upload, RotateCcw, PanelLeft, CheckCircle2, Circle, Sparkles,
  ArrowRight, BookOpen, ListChecks, Trophy, CalendarClock, Loader2, Search,
  AlertTriangle, Pencil, Plus, Minus, StickyNote, CalendarPlus, Trash2,
  Gauge, Library, ClipboardList, Info, BatteryLow, BatteryMedium, BatteryFull, RefreshCcw
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  LineChart, Line, RadialBarChart, RadialBar, PolarAngleAxis
} from "recharts";

/* ============================== CHAPTER DATA (correctly classified) ============================== */

const PHYSICS_UNITS = [
  ["Mechanics", ["Units and Measurements", "Motion in a Straight Line", "Motion in a Plane", "Laws of Motion", "Work, Energy, and Power", "System of Particles and Rotational Motion", "Gravitation", "Mechanical Properties of Solids", "Mechanical Properties of Fluids"]],
  ["Thermal Physics", ["Thermal Properties of Matter", "Thermodynamics", "Kinetic Theory"]],
  ["Oscillations & Waves", ["Oscillations", "Waves"]],
  ["Electrostatics & Current Electricity", ["Electric Charges and Fields", "Electrostatic Potential and Capacitance", "Current Electricity"]],
  ["Magnetism & Electromagnetism", ["Moving Charges and Magnetism", "Magnetism and Matter", "Electromagnetic Induction", "Alternating Current", "Electromagnetic Waves"]],
  ["Optics", ["Ray Optics and Optical Instruments", "Wave Optics"]],
  ["Modern Physics", ["Dual Nature of Radiation and Matter", "Atoms", "Nuclei", "Semiconductor Electronics: Materials, Devices and Simple Circuits"]],
  ["Practical Skills", ["Experimental Skills (Includes Vernier Calipers, Screw Gauge, etc.)"]],
];

const CHEMISTRY_UNITS = [
  ["Physical Chemistry", ["Some Basic Concepts of Chemistry", "Structure of Atom", "Classification of Elements and Periodicity in Properties", "Chemical Bonding and Molecular Structure", "Chemical Thermodynamics", "Equilibrium", "Redox Reactions", "Solutions", "Electrochemistry", "Chemical Kinetics"]],
  ["Inorganic Chemistry", ["The d- and f-Block Elements", "Coordination Compounds"]],
  ["Organic Chemistry", ["Some Basic Principles of Organic Chemistry", "Hydrocarbons", "Purification and Characterisation of Organic Compounds", "Haloalkanes and Haloarenes", "Alcohols, Phenols and Ethers", "Aldehydes, Ketones and Carboxylic Acids", "Amines", "Biomolecules"]],
  ["Practical Chemistry", ["Principles Related to Practical Chemistry"]],
];

const BIOLOGY_UNITS = [
  ["Diversity in Living World", ["The Living World", "Biological Classification", "Plant Kingdom", "Animal Kingdom"]],
  ["Structural Organisation", ["Morphology of Flowering Plants", "Anatomy of Flowering Plants", "Structural Organisation in Animals"]],
  ["Cell Biology & Biomolecules", ["Cell: The Unit of Life", "Biomolecules", "Cell Cycle and Cell Division"]],
  ["Plant Physiology", ["Photosynthesis in Higher Plants", "Respiration in Plants", "Plant Growth and Development"]],
  ["Human Physiology", ["Breathing and Exchange of Gases", "Body Fluids and Circulation", "Excretory Products and their Elimination", "Locomotion and Movement", "Neural Control and Coordination", "Chemical Coordination and Integration"]],
  ["Reproduction", ["Sexual Reproduction in Flowering Plants", "Human Reproduction", "Reproductive Health"]],
  ["Genetics & Evolution", ["Principles of Inheritance and Variation", "Molecular Basis of Inheritance", "Evolution"]],
  ["Biology in Human Welfare", ["Human Health and Disease", "Microbes in Human Welfare"]],
  ["Biotechnology", ["Biotechnology: Principles and Processes", "Biotechnology and its Applications"]],
  ["Ecology", ["Organisms and Populations", "Ecosystem", "Biodiversity and Conservation"]],
];

const SUBJECT_META = {
  physics: { key: "physics", name: "Physics", icon: Atom, color: "#4FA8E0", units: PHYSICS_UNITS, defaultMinPerQ: 1.5, defaultMinPerPct: 2.5 },
  chemistry: { key: "chemistry", name: "Chemistry", icon: FlaskConical, color: "#E8B84B", units: CHEMISTRY_UNITS, defaultMinPerQ: 1.5, defaultMinPerPct: 3 },
  biology: { key: "biology", name: "Biology", icon: Dna, color: "#3ECF8E", units: BIOLOGY_UNITS, defaultMinPerQ: 1.2, defaultMinPerPct: 3 },
};
const SUBJECT_LIST = Object.values(SUBJECT_META);

const ACCENTS = [
  { name: "Violet", value: "#7C6FEE" }, { name: "Gold", value: "#E8B84B" },
  { name: "Emerald", value: "#3ECF8E" }, { name: "Sky", value: "#4FA8E0" }, { name: "Rose", value: "#E8618C" },
];

const STATUS_COLOR = {
  "Not Started": "#5C5C66", "Theory": "#4FA8E0", "Practice": "#E8B84B",
  "Revision": "#9A90F5", "Exam Ready": "#F0B24A", "Mastered": "#3ECF8E", "Completed": "#3ECF8E",
};

const MODE_INFO = {
  Normal: { color: "#4FA8E0", icon: Gauge, blurb: "Balanced pace across your started chapters." },
  "Catch-up": { color: "#F2665A", icon: Flame, blurb: "Homework and mandatory backlog take priority." },
  Revision: { color: "#9A90F5", icon: History, blurb: "A test is close — revision is the focus." },
  Mastery: { color: "#3ECF8E", icon: Trophy, blurb: "Core work is strong. Pushing confidence and mastery resources." },
};

const PRIORITY_WEIGHT = { mandatory: 3, recommended: 2, mastery: 1 };
const PRIORITY_COLOR = { mandatory: "#F2665A", recommended: "#F0B24A", mastery: "#3ECF8E" };
const PRIORITY_LABEL = { mandatory: "Mandatory", recommended: "Recommended", mastery: "Mastery" };
const PRIORITY_ORDER = ["mandatory", "recommended", "mastery"];

const ENERGY_CONFIG = {
  Low: { maxTasks: 3, sizeFactor: 0.55, allowMastery: false },
  Medium: { maxTasks: 5, sizeFactor: 1, allowMastery: false },
  High: { maxTasks: 8, sizeFactor: 1.6, allowMastery: true },
};
const ENERGY_ICON = { Low: BatteryLow, Medium: BatteryMedium, High: BatteryFull };

/* ============================== HELPERS & STORAGE ============================== */

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Local-timezone YYYY-MM-DD helper (avoids UTC day-shift near midnight)
const todayStr = (d = new Date()) => {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${yr}-${mo}-${da}`;
};

// Extract local YYYY-MM-DD from an ISO timestamp or YYYY-MM-DD string
const localDateFromIso = (isoStr) => {
  if (!isoStr) return "";
  if (isoStr.length === 10) return isoStr;
  return todayStr(new Date(isoStr));
};

function daysBetween(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
}

function fmtMin(m) {
  if (m == null || isNaN(m)) return "—";
  m = Math.round(m);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

function fmtTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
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

// Storage adapter: uses window.storage if available, falls back seamlessly to localStorage
const safeStorage = {
  async get(key) {
    try {
      if (typeof window !== "undefined" && window.storage && typeof window.storage.get === "function") {
        const res = await window.storage.get(key, false);
        if (res?.value) return res.value;
      }
    } catch (_) {
      // Fall through to localStorage
    }
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  },
  async set(key, value) {
    try {
      if (typeof window !== "undefined" && window.storage && typeof window.storage.set === "function") {
        await window.storage.set(key, value, false);
      }
    } catch (_) {
      // Fall through to localStorage
    }
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Ignore quota errors
    }
  },
};

/* ============================== DATA MODEL ============================== */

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

function getMeta(data, subjectKey, chapterId) {
  return data.chapterMeta?.[subjectKey]?.[chapterId] || {
    difficulty: "Medium", notes: { observations: "", weakAreas: "" },
    lastRevised: null, nextRevision: null, revisionHistory: [], completed: false,
  };
}

/* ---- progress math ---- */

function chapterStats(chapter, sessionHistory) {
  const theoryRes = chapter.resources.filter((r) => r.type === "theory" && r.category === "theory");
  const revisionRes = chapter.resources.filter((r) => r.type === "theory" && r.category === "revision");
  const questionRes = chapter.resources.filter((r) => r.type === "question");
  const confRes = chapter.resources.filter((r) => r.type === "theory");

  const avg = (arr, f) => (arr.length ? arr.reduce((s, r) => s + f(r), 0) / arr.length : null);

  const studyProgress = avg(theoryRes, (r) => r.studyProgress);
  const revisionProgress = avg(revisionRes, (r) => r.studyProgress);
  const questionProgress = avg(questionRes, (r) => (r.totalQuestions ? (r.completedQuestions / r.totalQuestions) * 100 : 0));
  const confidence = avg(confRes, (r) => r.confidence);

  const questionsSolved = questionRes.reduce((s, r) => s + (r.completedQuestions || 0), 0);
  const timeMin = sessionHistory.filter((s) => s.chapterId === chapter.id).reduce((s, e) => s + (e.actualMin || 0), 0);
  const lastUpdated = chapter.resources.reduce((max, r) => (r.lastUpdated && (!max || r.lastUpdated > max) ? r.lastUpdated : max), null);

  return {
    theoryPct: studyProgress,
    revisionPct: revisionProgress,
    questionPct: questionProgress,
    confidence,
    questionsSolved,
    timeMin,
    lastUpdated,
    hasResources: chapter.resources.length > 0,
  };
}

function chapterMastery(stats, weights) {
  const parts = [];
  if (stats.theoryPct != null) parts.push([stats.theoryPct, weights.theory]);
  if (stats.questionPct != null) parts.push([stats.questionPct, weights.question]);
  if (stats.revisionPct != null) parts.push([stats.revisionPct, weights.revision]);
  if (!parts.length) return null;
  const totalW = parts.reduce((s, [, w]) => s + w, 0);
  // Fallback to equal weight if user sets active component weights to 0
  if (totalW <= 0) {
    return parts.reduce((s, [v]) => s + v, 0) / parts.length;
  }
  return parts.reduce((s, [v, w]) => s + v * w, 0) / totalW;
}

function chapterMandatoryPct(chapter) {
  const mand = chapter.resources.filter((r) => (r.priority || "recommended") === "mandatory");
  if (!mand.length) return null;
  const vals = mand.map((r) => (r.type === "question" ? (r.totalQuestions ? (r.completedQuestions / r.totalQuestions) * 100 : 0) : r.studyProgress));
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function chapterStatus(stats, mastery, meta) {
  if (meta?.completed) return "Completed";
  if (!stats.hasResources) return "Not Started";
  if (mastery == null) return "Not Started";
  if (mastery >= 95) return "Mastered";
  if ((stats.revisionPct ?? 0) > 0 && (stats.revisionPct ?? 0) < 100) return "Revision";
  if ((stats.questionPct ?? 0) > 0 || (stats.theoryPct ?? 0) >= 80) return "Practice";
  return "Theory";
}

function subjectOverall(subjectKey, subjects, sessionHistory, weights) {
  const chapters = subjects[subjectKey].chapters;
  const withRes = chapters.map((c) => {
    const stats = chapterStats(c, sessionHistory);
    return { c, stats, mastery: chapterMastery(stats, weights) };
  }).filter((x) => x.stats.hasResources);
  const avg = (f) => { const v = withRes.map(f).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  return {
    overall: avg((x) => x.mastery), theory: avg((x) => x.stats.theoryPct), question: avg((x) => x.stats.questionPct),
    revision: avg((x) => x.stats.revisionPct), confidence: avg((x) => x.stats.confidence),
    questionsSolved: withRes.reduce((s, x) => s + x.stats.questionsSolved, 0),
    timeMin: withRes.reduce((s, x) => s + x.stats.timeMin, 0),
    count: withRes.length, total: chapters.length,
  };
}

function nearestTest(tests) {
  const upcoming = (tests || []).map((t) => ({ ...t, days: daysBetween(t.date) })).filter((t) => t.days !== null && t.days >= 0);
  upcoming.sort((a, b) => a.days - b.days);
  return upcoming[0] || null;
}

function testStatusLabel(days) {
  if (days == null) return "Past";
  if (days < 0) return "Past";
  if (days === 0) return "Today";
  if (days <= 3) return "Soon";
  return "Upcoming";
}

function preparedness(test, data) {
  const vals = [];
  test.chapters.forEach(({ subjectKey, chapterId }) => {
    const chapter = data.subjects[subjectKey]?.chapters.find((c) => c.id === chapterId);
    if (!chapter) return;
    const stats = chapterStats(chapter, data.sessionHistory);
    if (!stats.hasResources) return;
    const mastery = chapterMastery(stats, data.weights);
    const mandatory = chapterMandatoryPct(chapter);
    const conf = stats.confidence;
    let score = 0;
    if (mastery != null) score += mastery * 0.4;
    if (conf != null) score += conf * 0.3;
    if (mandatory != null) score += mandatory * 0.3;
    else if (mastery != null) score += mastery * 0.3;
    vals.push(score);
  });
  if (!vals.length) return { score: 0, label: "Needs Work" };
  const score = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  const label = score >= 80 ? "Exam Ready" : score >= 50 ? "On Track" : "Needs Work";
  return { score, label };
}

/* ---- resource library (aggregated by name across chapters) ---- */

function buildResourceLibrary(subjectKey, subjects) {
  const map = {};
  subjects[subjectKey].chapters.forEach((chapter) => {
    chapter.resources.forEach((r) => {
      const key = `${r.type}::${r.category || ""}::${r.name}`;
      if (!map[key]) map[key] = { key, name: r.name, type: r.type, category: r.category, priority: r.priority || "recommended", totalQ: 0, doneQ: 0, sumPct: 0, n: 0, chapters: [] };
      const e = map[key];
      if (r.type === "question") {
        e.totalQ += r.totalQuestions || 0; e.doneQ += r.completedQuestions || 0;
        e.chapters.push({ name: chapter.name, pct: r.totalQuestions ? Math.round((r.completedQuestions / r.totalQuestions) * 100) : 0 });
      } else {
        e.sumPct += r.studyProgress; e.n += 1;
        e.chapters.push({ name: chapter.name, pct: Math.round(r.studyProgress) });
      }
    });
  });
  return Object.values(map).map((e) => ({
    ...e, pct: e.type === "question" ? (e.totalQ ? Math.round((e.doneQ / e.totalQ) * 100) : 0) : (e.n ? Math.round(e.sumPct / e.n) : 0),
  }));
}

/* ---- test urgency & chapter-test mapping ---- */

function testUrgency(days) {
  if (days == null) return { mult: 1, phase: "none" };
  if (days <= 1) return { mult: 3.5, phase: "pure-revision" };
  if (days <= 3) return { mult: 2.6, phase: "focus-tested" };
  if (days <= 7) return { mult: 1.9, phase: "revision-heavy" };
  if (days <= 14) return { mult: 1.4, phase: "elevated" };
  return { mult: 1.05, phase: "normal" };
}

function buildChapterTestMap(tests) {
  const map = {};
  (tests || []).forEach((t) => {
    const days = daysBetween(t.date);
    if (days == null || days < 0) return;
    (t.chapters || []).forEach(({ subjectKey, chapterId }) => {
      const key = `${subjectKey}:${chapterId}`;
      if (!map[key] || days < map[key].days) map[key] = { days, name: t.name };
    });
  });
  return map;
}

/* ---- study mode determination (auto, with manual override) ---- */

function determineMode(data) {
  if (data.dailyInput.manualMode) return { mode: data.dailyInput.manualMode, manual: true };
  const homeworkGiven = (data.dailyInput.homework || "").trim().length > 0;
  if (homeworkGiven) return { mode: "Catch-up", manual: false };
  const test = nearestTest(data.tests);
  if (test && test.days <= 7) return { mode: "Revision", manual: false };

  const started = [];
  SUBJECT_LIST.forEach((s) => data.subjects[s.key].chapters.forEach((c) => {
    const st = chapterStats(c, data.sessionHistory);
    if (st.hasResources) started.push({ st, mastery: chapterMastery(st, data.weights), mandatory: chapterMandatoryPct(c) });
  }));
  const mandVals = started.map((x) => x.mandatory).filter((v) => v != null);
  const avgMandatory = mandVals.length ? mandVals.reduce((a, b) => a + b, 0) / mandVals.length : null;
  if (avgMandatory != null && avgMandatory < 55) return { mode: "Catch-up", manual: false };

  const masteryVals = started.map((x) => x.mastery).filter((v) => v != null);
  const avgMastery = masteryVals.length ? masteryVals.reduce((a, b) => a + b, 0) / masteryVals.length : 0;
  const revisionDone = started.every((x) => x.st.revisionPct == null || x.st.revisionPct >= 90);
  if (started.length > 0 && avgMastery >= 85 && revisionDone) return { mode: "Mastery", manual: false };

  return { mode: "Normal", manual: false };
}

/* ---- AI mission planner: pure function of live data, deterministic task ids ---- */

function generatePlan(data) {
  const { mode, manual } = determineMode(data);
  const energyKey = data.dailyInput.energy || "Medium";
  const energy = ENERGY_CONFIG[energyKey] || ENERGY_CONFIG.Medium;
  const hoursBudget = Math.max(0, Number(data.dailyInput.hours) || 0) * 60;
  const homeworkGiven = (data.dailyInput.homework || "").trim().length > 0;
  const testMap = buildChapterTestMap(data.tests);
  const nearest = nearestTest(data.tests);

  let restrictSet = null, restrictPhase = null;
  if (nearest && nearest.days <= 3) {
    restrictPhase = nearest.days <= 1 ? "pure-revision" : "focus-tested";
    restrictSet = new Set(nearest.chapters.map((c) => `${c.subjectKey}:${c.chapterId}`));
  }

  const cap = energy.maxTasks + (homeworkGiven ? 1 : 0);
  const tasks = []; let usedMin = 0; const idsSeen = new Set();
  const pushTask = (t) => {
    if (idsSeen.has(t.id)) return false;
    if (tasks.length >= cap) return false;
    if (usedMin + t.estMin > hoursBudget && tasks.length > 0) return false;
    tasks.push(t); usedMin += t.estMin; idsSeen.add(t.id); return true;
  };

  if (homeworkGiven) {
    pushTask({
      id: `homework:${todayStr()}`, subjectKey: null, chapterId: null, subject: "General", chapter: "Homework",
      resource: data.dailyInput.homework.slice(0, 90), kind: "homework",
      estMin: Math.round(Math.min(90, Math.max(30, hoursBudget * 0.5) || 45)), priority: "High", reason: "Homework given today",
    });
  }

  const candidates = [];
  SUBJECT_LIST.forEach((subject) => {
    data.subjects[subject.key].chapters.forEach((chapter) => {
      const key = `${subject.key}:${chapter.id}`;
      if (restrictSet && !restrictSet.has(key)) return;
      const stats = chapterStats(chapter, data.sessionHistory);
      if (!stats.hasResources) return;
      const testInfo = testMap[key];
      const urgency = testInfo ? testUrgency(testInfo.days) : { mult: 1, phase: "none" };
      const lowConf = stats.confidence != null && stats.confidence < 50;

      chapter.resources.forEach((r) => {
        const priority = r.priority || "recommended";
        if (priority === "mastery" && !energy.allowMastery) return;
        if (mode === "Catch-up" && priority !== "mandatory") return;
        if (restrictPhase === "pure-revision" && !(r.type === "theory" && r.category === "revision")) return;

        let score = (PRIORITY_WEIGHT[priority] || 1) * urgency.mult * (lowConf ? 1.3 : 1);
        if (mode === "Revision" && r.type === "theory" && r.category === "revision") score *= 1.6;

        const testReason = testInfo ? `Test in ${testInfo.days}d — ${testInfo.name}` : (lowConf ? "Low confidence chapter" : null);

        if (r.type === "question") {
          const remaining = (r.totalQuestions || 0) - (r.completedQuestions || 0);
          if (!r.totalQuestions || remaining <= 0) return;
          const rate = r.minPerQ ?? data.subjects[subject.key].minPerQ ?? data.globalMinPerQ;
          const chunk = Math.max(5, Math.round(20 * energy.sizeFactor));
          const suggested = (mode === "Catch-up" || restrictPhase) ? remaining : Math.min(remaining, chunk);
          candidates.push({
            id: `${key}:${r.id}`, subjectKey: subject.key, chapterId: chapter.id, subject: subject.name, chapter: chapter.name,
            resource: r.name, kind: "question", remaining, suggested, estMin: Math.max(1, Math.round(suggested * rate)),
            score, priority: PRIORITY_LABEL[priority], reason: testReason || "Question practice gap",
          });
        } else {
          if (r.studyProgress >= 100) return;
          const rate = r.minPerPct ?? data.subjects[subject.key].minPerPct;
          const increment = Math.max(10, Math.round((r.category === "revision" ? 30 : 20) * energy.sizeFactor));
          const target = Math.min(100, r.studyProgress + increment);
          const work = target - r.studyProgress;
          candidates.push({
            id: `${key}:${r.id}`, subjectKey: subject.key, chapterId: chapter.id, subject: subject.name, chapter: chapter.name,
            resource: r.name, kind: "theory", target, currentPct: Math.round(r.studyProgress), estMin: Math.max(1, Math.round(work * rate)),
            score, priority: PRIORITY_LABEL[priority], reason: testReason || (r.category === "revision" ? "Revision due" : "Theory reading gap"),
          });
        }
      });
    });
  });

  candidates.sort((a, b) => b.score - a.score);

  // mission balancing: round-robin across subjects to avoid one subject dominating
  const bySubject = {};
  candidates.forEach((c) => { (bySubject[c.subjectKey] = bySubject[c.subjectKey] || []).push(c); });
  const subjectKeys = Object.keys(bySubject);
  const balanced = [];
  let guard = 0;
  while (subjectKeys.some((k) => bySubject[k].length) && guard < candidates.length + 10) {
    for (const k of subjectKeys) { if (bySubject[k].length) balanced.push(bySubject[k].shift()); }
    guard++;
  }

  balanced.forEach((c) => pushTask(c));

  const warnings = [];
  if (homeworkGiven && hoursBudget > 0 && hoursBudget < 60) warnings.push({ id: "hw", text: "Not enough hours today to comfortably finish the homework." });
  if (nearest) {
    const testChapters = nearest.chapters.map(({ subjectKey, chapterId }) => data.subjects[subjectKey]?.chapters.find((c) => c.id === chapterId)).filter(Boolean);
    const lowMastery = testChapters.filter((c) => (chapterMastery(chapterStats(c, data.sessionHistory), data.weights) ?? 0) < 70);
    if (nearest.days <= 7 && lowMastery.length) warnings.push({ id: "mast", text: `${lowMastery.length} chapter(s) for "${nearest.name}" (in ${nearest.days}d) are below 70% mastery.` });
  }
  const overdue = [];
  SUBJECT_LIST.forEach((s) => data.subjects[s.key].chapters.forEach((c) => { const meta = getMeta(data, s.key, c.id); if (meta.nextRevision && daysBetween(meta.nextRevision) < 0) overdue.push(c); }));
  if (overdue.length) warnings.push({ id: "rev", text: `${overdue.length} chapter${overdue.length > 1 ? "s" : ""} overdue for revision.` });

  return { mode, manual, energy: energyKey, tasks, warnings, restrictPhase };
}

/* ============================== GLOBAL STYLE ============================== */

function GlobalStyle({ accent, dark }) {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');
      .study-os { --accent: ${accent};
        --bg: ${dark ? "#0A0A0E" : "#F3F3F6"};
        --surface: ${dark ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.03)"};
        --surface-solid: ${dark ? "#131318" : "#FFFFFF"};
        --surface-2: ${dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"};
        --border: ${dark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.08)"};
        --text: ${dark ? "#F2F2F5" : "#17171B"};
        --text-dim: ${dark ? "#8C8C98" : "#6B6B76"};
        --text-dimmer: ${dark ? "#5C5C66" : "#9A9AA2"};
        font-family: 'Inter', sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; width: 100%;
      }
      .study-os .font-display { font-family: 'Space Grotesk', sans-serif; }
      .study-os .font-mono { font-family: 'JetBrains Mono', monospace; }
      .study-os .glass { background: var(--surface); border: 1px solid var(--border); backdrop-filter: blur(20px); }
      .study-os .glass-solid { background: var(--surface-solid); border: 1px solid var(--border); }
      .study-os ::-webkit-scrollbar { width: 8px; height: 8px; }
      .study-os ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 8px; }
      .study-os ::-webkit-scrollbar-track { background: transparent; }
      .study-os .accent-bg { background: var(--accent); }
      .study-os .accent-text { color: var(--accent); }
      .study-os button, .study-os [role="button"] { cursor: pointer; }
      .study-os input, .study-os select, .study-os textarea { font-family: inherit; color: var(--text); }
      .study-os .nav-item { transition: background .15s ease, color .15s ease; }
      .study-os .fade-in { animation: sosFadeIn .35s ease both; }
      @keyframes sosFadeIn { from { opacity:0; transform: translateY(6px);} to {opacity:1; transform:none;} }
      .study-os .check-pop { transition: transform .15s ease; }
      .study-os .check-pop:active { transform: scale(0.88); }
      .study-os .bar-fill { transition: width .5s cubic-bezier(.4,0,.2,1); }
      .study-os input[type=checkbox] { accent-color: var(--accent); }
      .study-os input[type=range] { accent-color: var(--accent); }
      .study-os .hover-lift { transition: background .15s ease; }
      .study-os .hover-lift:hover { background: var(--surface-2); }
      @media (prefers-reduced-motion: reduce) { .study-os .fade-in, .study-os .bar-fill, .study-os .check-pop { animation: none !important; transition: none !important; } }
    `}</style>
  );
}

/* ============================== ATOMS ============================== */

function ProgressBar({ pct, color, height = 6 }) {
  return (
    <div style={{ height, borderRadius: 999, background: "var(--surface-2)", overflow: "hidden" }}>
      <div className="bar-fill" style={{ width: `${clamp(pct || 0, 0, 100)}%`, height: "100%", borderRadius: 999, background: color || "var(--accent)" }} />
    </div>
  );
}

function Ring({ pct, color, size = 64, stroke = 7 }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-2)" strokeWidth={stroke} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
        strokeDasharray={c} strokeDashoffset={c - (clamp(pct || 0, 0, 100) / 100) * c} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset .6s cubic-bezier(.4,0,.2,1)" }} />
    </svg>
  );
}

function MiniRing({ pct, color, label, size = 66 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <Ring pct={pct ?? 0} color={color} size={size} stroke={6} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span className="font-mono" style={{ fontSize: 13, fontWeight: 700 }}>{pct != null ? Math.round(pct) : "—"}%</span>
        </div>
      </div>
      <span style={{ fontSize: 10.5, color: "var(--text-dim)" }}>{label}</span>
    </div>
  );
}

function StatChip({ icon: Icon, label, value }) {
  return (
    <div className="glass" style={{ borderRadius: 14, padding: "12px 14px", flex: 1, minWidth: 130 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-dim)", fontSize: 12, marginBottom: 6 }}><Icon size={13} /> {label}</div>
      <div className="font-mono font-display" style={{ fontSize: 22, fontWeight: 600 }}>{value}</div>
    </div>
  );
}

function WarningCard({ text }) {
  return (
    <div className="glass" style={{ borderRadius: 14, padding: "12px 14px", display: "flex", alignItems: "flex-start", gap: 10, border: "1px solid rgba(242,102,90,0.3)" }}>
      <AlertTriangle size={15} color="#F2665A" style={{ flexShrink: 0, marginTop: 1 }} /><span style={{ fontSize: 12.5 }}>{text}</span>
    </div>
  );
}

function ModeBadge({ mode, manual }) {
  const info = MODE_INFO[mode] || MODE_INFO.Normal; const Icon = info.icon;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 600, color: info.color, background: `${info.color}1c`, padding: "6px 12px", borderRadius: 999 }}>
      <Icon size={13} /> {mode} Mode{manual ? " · Manual" : ""}
    </span>
  );
}

function StatusBadge({ status }) {
  const color = STATUS_COLOR[status];
  return <span style={{ fontSize: 10.5, fontWeight: 600, padding: "4px 9px", borderRadius: 999, color, background: `${color}20`, whiteSpace: "nowrap" }}>{status}</span>;
}

function PriorityBadge({ priority, onClick }) {
  const p = priority || "recommended";
  const color = PRIORITY_COLOR[p];
  return (
    <button onClick={onClick} title={onClick ? "Click to change priority" : undefined} style={{ fontSize: 10, fontWeight: 600, padding: "3px 8px", borderRadius: 999, color, background: `${color}1c`, border: "none", cursor: onClick ? "pointer" : "default" }}>
      {PRIORITY_LABEL[p]}
    </button>
  );
}

function PreparednessBadge({ label }) {
  const color = label === "Exam Ready" ? "#3ECF8E" : label === "On Track" ? "#F0B24A" : "#F2665A";
  return <span style={{ fontSize: 10.5, fontWeight: 600, padding: "4px 9px", borderRadius: 999, color, background: `${color}20`, whiteSpace: "nowrap" }}>{label}</span>;
}

function NumberStepper({ value, onChange, min = 0, max = 9999, step = 1 }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <button onClick={() => onChange(clamp(value - step, min, max))} style={circleBtn}><Minus size={14} /></button>
      <div className="font-mono" style={{ minWidth: 56, textAlign: "center", fontWeight: 700, fontSize: 17 }}>{value}</div>
      <button onClick={() => onChange(clamp(value + step, min, max))} style={circleBtn}><Plus size={14} /></button>
    </div>
  );
}

function LiveSessionTimer({ startedAt }) {
  const [elapsedSec, setElapsedSec] = useState(() => (startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0));
  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => setElapsedSec(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  return (
    <div className="glass" style={{ borderRadius: 12, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
      <span style={{ fontSize: 12, color: "var(--text-dim)", display: "flex", alignItems: "center", gap: 6 }}>
        <Clock size={14} className="accent-text" /> Live Session Timer
      </span>
      <span className="font-mono font-display" style={{ fontSize: 20, fontWeight: 700, color: "var(--accent)" }}>
        {fmtTimer(elapsedSec)}
      </span>
    </div>
  );
}

const circleBtn = { width: 32, height: 32, borderRadius: "50%", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text)", display: "flex", alignItems: "center", justifyContent: "center" };
const primaryBtn = { background: "var(--accent)", color: "#0A0A0E", border: "none", borderRadius: 10, padding: "10px 18px", fontWeight: 600, cursor: "pointer", fontSize: 13.5 };
const ghostBtn = { background: "var(--surface-2)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 18px", fontWeight: 600, cursor: "pointer", fontSize: 13.5 };
const lbl = { display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-dim)", marginBottom: 6, marginTop: 10 };
const inputStyle = { width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", fontSize: 13.5, background: "var(--surface-2)", boxSizing: "border-box" };

function Modal({ children, onClose, width = 440 }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass-solid fade-in" style={{ borderRadius: 18, padding: 22, width, maxWidth: "100%", maxHeight: "88vh", overflowY: "auto" }}>
        {children}
      </div>
    </div>
  );
}

/* ============================== SEARCH ============================== */

function useSearchIndex(subjects, tests) {
  return useMemo(() => {
    const idx = [];
    SUBJECT_LIST.forEach((subject) => {
      subjects[subject.key].chapters.forEach((chapter) => {
        idx.push({ type: "Chapter", label: chapter.name, sub: subject.name, subjectKey: subject.key, chapterId: chapter.id, color: subject.color });
        chapter.resources.forEach((r) => idx.push({ type: "Resource", label: r.name, sub: `${subject.name} · ${chapter.name}`, subjectKey: subject.key, chapterId: chapter.id, color: subject.color }));
      });
    });
    (tests || []).forEach((t) => idx.push({ type: "Test", label: t.name, sub: fmtDate(t.date), testId: t.id, color: "#E8618C" }));
    return idx;
  }, [subjects, tests]);
}

function GlobalSearch({ index, onNavigate }) {
  const [q, setQ] = useState(""); const [open, setOpen] = useState(false);
  const results = useMemo(() => { if (!q.trim()) return []; const s = q.trim().toLowerCase(); return index.filter((r) => r.label.toLowerCase().includes(s)).slice(0, 8); }, [q, index]);
  return (
    <div style={{ position: "relative", width: 260 }}>
      <div className="glass" style={{ display: "flex", alignItems: "center", gap: 8, borderRadius: 12, padding: "8px 12px" }}>
        <Search size={14} color="var(--text-dimmer)" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search chapters, resources, tests…" style={{ background: "transparent", border: "none", outline: "none", fontSize: 12.5, flex: 1 }} />
      </div>
      {open && results.length > 0 && (
        <div className="glass-solid fade-in" style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, borderRadius: 12, padding: 6, zIndex: 40, maxHeight: 300, overflowY: "auto" }}>
          {results.map((r, i) => (
            <button key={i} onMouseDown={() => { onNavigate(r); setQ(""); setOpen(false); }} className="hover-lift" style={{ width: "100%", textAlign: "left", padding: "9px 10px", borderRadius: 8, border: "none", background: "transparent", display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: r.color, flexShrink: 0 }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</div>
                <div style={{ fontSize: 10.5, color: "var(--text-dimmer)" }}>{r.sub}</div>
              </span>
              <span style={{ fontSize: 9.5, color: "var(--text-dimmer)", flexShrink: 0 }}>{r.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================== SIDEBAR / TOPBAR ============================== */

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "mission", label: "Today's Mission", icon: Target },
  { key: "physics", label: "Physics", icon: Atom },
  { key: "chemistry", label: "Chemistry", icon: FlaskConical },
  { key: "biology", label: "Biology", icon: Dna },
  { key: "revision", label: "Revision", icon: History },
  { key: "tests", label: "Tests", icon: ClipboardList },
  { key: "resources", label: "Resource Library", icon: Library },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "settings", label: "Settings", icon: Settings2 },
];

function Sidebar({ page, setPage, collapsed, setCollapsed }) {
  return (
    <div className="glass-solid" style={{ width: collapsed ? 76 : 236, flexShrink: 0, display: "flex", flexDirection: "column", borderRight: "1px solid var(--border)", transition: "width .2s ease", height: "100vh", position: "sticky", top: 0 }}>
      <div style={{ padding: collapsed ? "20px 14px" : "22px 20px", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid var(--border)" }}>
        <div className="accent-bg" style={{ width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Sparkles size={15} color="#0A0A0E" /></div>
        {!collapsed && <div style={{ overflow: "hidden" }}>
          <div className="font-display" style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.1, whiteSpace: "nowrap" }}>Study OS</div>
          <div style={{ fontSize: 10, color: "var(--text-dimmer)", whiteSpace: "nowrap" }}>Adaptive Execution System</div>
        </div>}
      </div>
      <div style={{ flex: 1, padding: "12px 10px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" }}>
        {NAV_ITEMS.map((item) => {
          const active = page === item.key; const Icon = item.icon;
          return (
            <button key={item.key} onClick={() => setPage(item.key)} className="nav-item" style={{
              display: "flex", alignItems: "center", gap: 11, padding: collapsed ? "11px" : "10px 12px", borderRadius: 10, border: "none",
              background: active ? "var(--surface-2)" : "transparent", color: active ? "var(--text)" : "var(--text-dim)",
              fontSize: 13.5, fontWeight: active ? 600 : 500, justifyContent: collapsed ? "center" : "flex-start", width: "100%", textAlign: "left",
            }}>
              <Icon size={16} color={active ? "var(--accent)" : undefined} style={{ flexShrink: 0 }} />
              {!collapsed && <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</span>}
            </button>
          );
        })}
      </div>
      <div style={{ padding: 10, borderTop: "1px solid var(--border)" }}>
        <button onClick={() => setCollapsed(!collapsed)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: "9px", borderRadius: 10, border: "1px solid var(--border)", background: "transparent", color: "var(--text-dim)", fontSize: 12 }}>
          {collapsed ? <ChevronRight size={14} /> : <><PanelLeft size={14} /> Collapse</>}
        </button>
      </div>
    </div>
  );
}

function TopBar({ title, subtitle, searchIndex, onNavigate, right }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 26, flexWrap: "wrap", gap: 12 }}>
      <div>
        <h1 className="font-display fade-in" style={{ fontSize: 26, fontWeight: 700, margin: 0 }}>{title}</h1>
        {subtitle && <p style={{ color: "var(--text-dim)", fontSize: 13.5, marginTop: 4 }}>{subtitle}</p>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>{right}{searchIndex && <GlobalSearch index={searchIndex} onNavigate={onNavigate} />}</div>
    </div>
  );
}

/* ============================== DASHBOARD ============================== */

function Dashboard({ data, setPage, setOpenChapter, searchIndex, onNavigate }) {
  const physics = subjectOverall("physics", data.subjects, data.sessionHistory, data.weights);
  const chemistry = subjectOverall("chemistry", data.subjects, data.sessionHistory, data.weights);
  const biology = subjectOverall("biology", data.subjects, data.sessionHistory, data.weights);
  const overallProgress = Math.round((physics.overall + chemistry.overall + biology.overall) / 3);

  const mission = useMemo(() => generatePlan(data), [data]);

  const last7 = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = todayStr(d);
      const minutes = data.sessionHistory.filter((s) => localDateFromIso(s.date) === key).reduce((s, e) => s + (e.actualMin || 0), 0);
      arr.push({ day: d.toLocaleDateString(undefined, { weekday: "short" }), minutes: Math.round(minutes) });
    }
    return arr;
  }, [data.sessionHistory]);
  const consistency = Math.round((last7.filter((d) => d.minutes > 0).length / 7) * 100);

  const recent = useMemo(() => {
    const events = [];
    SUBJECT_LIST.forEach((subject) => {
      data.subjects[subject.key].chapters.forEach((chapter) => {
        const stats = chapterStats(chapter, data.sessionHistory);
        if (stats.lastUpdated) events.push({ subject, chapter, ts: stats.lastUpdated });
      });
    });
    return events.sort((a, b) => b.ts - a.ts).slice(0, 5);
  }, [data.subjects, data.sessionHistory]);
  const lastTouched = recent[0];

  const test = nearestTest(data.tests);
  const prep = useMemo(() => (test ? preparedness(test, data) : null), [test, data]);

  const activeChapters = useMemo(() => {
    const list = [];
    SUBJECT_LIST.forEach((subject) => data.subjects[subject.key].chapters.forEach((chapter) => {
      const stats = chapterStats(chapter, data.sessionHistory);
      if (!stats.hasResources) return;
      const mastery = chapterMastery(stats, data.weights);
      const meta = getMeta(data, subject.key, chapter.id);
      const status = chapterStatus(stats, mastery, meta);
      if (["Theory", "Practice", "Revision"].includes(status)) list.push({ subject, chapter, status, mastery: mastery || 0 });
    }));
    return list.sort((a, b) => b.mastery - a.mastery).slice(0, 5);
  }, [data]);

  const dueTasks = (mission.tasks || []).filter((t) => !data.missionChecks[t.id]).slice(0, 4);

  return (
    <div className="fade-in">
      <TopBar title="Dashboard" subtitle="Your command center for exam prep" searchIndex={searchIndex} onNavigate={onNavigate} />

      {mission.warnings?.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10, marginBottom: 16 }}>
          {mission.warnings.map((w) => <WarningCard key={w.id} text={w.text} />)}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 16 }}>
        <div className="glass" style={{ borderRadius: 20, padding: 24, display: "flex", alignItems: "center", gap: 28, flexWrap: "wrap" }}>
          <div style={{ position: "relative", width: 130, height: 130, flexShrink: 0 }}>
            <div style={{ position: "absolute", inset: 0 }}><Ring pct={physics.overall} color={SUBJECT_META.physics.color} size={130} stroke={9} /></div>
            <div style={{ position: "absolute", inset: 13 }}><Ring pct={chemistry.overall} color={SUBJECT_META.chemistry.color} size={104} stroke={9} /></div>
            <div style={{ position: "absolute", inset: 26 }}><Ring pct={biology.overall} color={SUBJECT_META.biology.color} size={78} stroke={9} /></div>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div className="font-mono font-display" style={{ fontSize: 22, fontWeight: 700 }}>{overallProgress}%</div>
              <div style={{ fontSize: 9.5, color: "var(--text-dim)" }}>MASTERY</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minWidth: 160 }}>
            {[["Physics", physics, SUBJECT_META.physics.color], ["Chemistry", chemistry, SUBJECT_META.chemistry.color], ["Biology", biology, SUBJECT_META.biology.color]].map(([name, s, color]) => (
              <div key={name}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 999, background: color }} />{name}</span>
                  <span className="font-mono" style={{ color: "var(--text-dim)" }}>{Math.round(s.overall)}%</span>
                </div>
                <ProgressBar pct={s.overall} color={color} />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="glass" style={{ borderRadius: 20, padding: 20, flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>Today's Consistency</div>
              <div className="font-mono font-display" style={{ fontSize: 30, fontWeight: 700 }}>{consistency}%</div>
              <div style={{ fontSize: 11.5, color: "var(--text-dimmer)", marginTop: 2 }}>active days this week</div>
            </div>
            <div style={{ display: "flex", gap: 4, marginTop: 14 }}>
              {last7.map((d, i) => <div key={i} style={{ flex: 1, height: 26, borderRadius: 6, background: d.minutes > 0 ? "var(--accent)" : "var(--surface-2)", opacity: d.minutes > 0 ? Math.min(1, 0.35 + d.minutes / 120) : 1 }} title={`${d.day}: ${d.minutes}m`} />)}
            </div>
          </div>
          <button onClick={() => { if (lastTouched) { setPage(lastTouched.subject.key); setOpenChapter(lastTouched.chapter.id); } else setPage("physics"); }}
            className="glass" style={{ borderRadius: 20, padding: 18, textAlign: "left", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginBottom: 3 }}>Quick Continue</div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>{lastTouched ? lastTouched.chapter.name : "Start your first chapter"}</div>
              {lastTouched && <div style={{ fontSize: 11.5, color: "var(--text-dimmer)", marginTop: 2 }}>{lastTouched.subject.name} · {timeAgo(lastTouched.ts)}</div>}
            </div>
            <ArrowRight size={18} className="accent-text" />
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <StatChip icon={Trophy} label="Overall Mastery" value={`${overallProgress}%`} />
        <StatChip icon={ListChecks} label="Questions Solved" value={physics.questionsSolved + chemistry.questionsSolved + biology.questionsSolved} />
        <StatChip icon={Clock} label="Time Invested" value={fmtMin(physics.timeMin + chemistry.timeMin + biology.timeMin)} />
        <div className="glass" style={{ borderRadius: 14, padding: "12px 14px", flex: 1, minWidth: 160, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
          <div style={{ fontSize: 12, color: "var(--text-dim)" }}>Current Study Mode</div>
          <ModeBadge mode={mission.mode} manual={mission.manual} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 16 }}>
        <div className="glass" style={{ borderRadius: 20, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div className="font-display" style={{ fontWeight: 600, fontSize: 15 }}>Weekly Study Time</div><TrendingUp size={15} color="var(--text-dim)" />
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={last7}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="day" stroke="var(--text-dimmer)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-dimmer)" fontSize={11} tickLine={false} axisLine={false} width={30} />
              <Tooltip contentStyle={{ background: "var(--surface-solid)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} labelStyle={{ color: "var(--text)" }} />
              <Bar dataKey="minutes" fill={data.settings.accent} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="glass" style={{ borderRadius: 20, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>Nearest Test</div>
          {test ? (
            <button onClick={() => setPage("tests")} style={{ background: "transparent", border: "none", textAlign: "left", width: "100%" }}>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>{test.name}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-dim)", margin: "4px 0 10px" }}>{fmtDate(test.date)}</div>
              <div className="font-mono font-display" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent)" }}>{test.days}d</div>
              <div style={{ fontSize: 11, color: "var(--text-dimmer)", marginBottom: 10 }}>remaining</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <div style={{ flex: 1 }}><ProgressBar pct={prep?.score || 0} color={prep?.label === "Exam Ready" ? "#3ECF8E" : prep?.label === "On Track" ? "#F0B24A" : "#F2665A"} /></div>
                <span className="font-mono" style={{ fontSize: 12 }}>{prep?.score || 0}%</span>
              </div>
              {prep && <PreparednessBadge label={prep.label} />}
            </button>
          ) : <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>No upcoming tests scheduled. Add one from the Tests page.</div>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
        <div className="glass" style={{ borderRadius: 20, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>Active Chapters</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {activeChapters.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>No active chapters yet.</div>}
            {activeChapters.map(({ subject, chapter, status }) => (
              <button key={chapter.id} onClick={() => { setPage(subject.key); setOpenChapter(chapter.id); }} className="hover-lift" style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, background: "transparent", border: "none", padding: "6px 4px", borderRadius: 8, textAlign: "left" }}>
                <span style={{ width: 7, height: 7, borderRadius: 999, background: subject.color, flexShrink: 0 }} />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{chapter.name}</span>
                <StatusBadge status={status} />
              </button>
            ))}
          </div>
        </div>
        <div className="glass" style={{ borderRadius: 20, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>Tasks Due Today</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {dueTasks.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>Set your hours and energy on the Mission page to see today's tasks.</div>}
            {dueTasks.map((t) => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5 }}>
                <Circle size={14} color="var(--text-dimmer)" style={{ flexShrink: 0 }} />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.chapter} — {t.resource}</span>
                <span className="font-mono" style={{ color: "var(--text-dimmer)", flexShrink: 0 }}>{t.estMin}m</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================== SUBJECT PAGE ============================== */

function ChapterCard({ subject, chapter, stats, mastery, meta, onOpen, onEdit, onComplete }) {
  const status = chapterStatus(stats, mastery, meta);
  return (
    <div className="glass fade-in" style={{ borderRadius: 18, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
      <button onClick={onOpen} style={{ background: "transparent", border: "none", textAlign: "left", display: "flex", flexDirection: "column", gap: 12, padding: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.3 }}>{chapter.name}</div>
          <div className="font-mono" style={{ fontSize: 13, color: subject.color, fontWeight: 600, flexShrink: 0 }}>{mastery != null ? `${Math.round(mastery)}%` : "—"}</div>
        </div>
        <ProgressBar pct={mastery || 0} color={subject.color} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 10.5, color: "var(--text-dim)" }}>
          <span>Theory {stats.theoryPct != null ? Math.round(stats.theoryPct) : "—"}%</span>
          <span>Questions {stats.questionPct != null ? Math.round(stats.questionPct) : "—"}%</span>
          <span>Revision {stats.revisionPct != null ? Math.round(stats.revisionPct) : "—"}%</span>
          <span>Confidence {stats.confidence != null ? Math.round(stats.confidence) : "—"}%</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <StatusBadge status={status} /><span style={{ fontSize: 10, color: "var(--text-dimmer)" }}>{timeAgo(stats.lastUpdated)}</span>
        </div>
      </button>
      <div style={{ display: "flex", gap: 6, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
        <button onClick={onOpen} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, padding: "7px 8px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "var(--text-dim)", fontSize: 11 }}><ArrowRight size={12} /> Continue</button>
        <button onClick={onEdit} style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "7px 9px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "var(--text-dim)" }} title="Notes"><Pencil size={12} /></button>
        <button onClick={onComplete} style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "7px 9px", borderRadius: 8, border: "1px solid var(--border)", background: meta.completed ? "rgba(62,207,142,0.15)" : "transparent", color: meta.completed ? "#3ECF8E" : "var(--text-dim)" }} title="Mark complete"><CheckCircle2 size={12} /></button>
      </div>
    </div>
  );
}

const STATUS_FILTERS = ["All", "Not Started", "Theory", "Practice", "Revision", "Mastered", "Completed"];

function SubjectPage({ subjectKey, data, openChapterId, setOpenChapter, initialTab, setInitialTab, updateMeta, actions, searchIndex, onNavigate }) {
  const subject = SUBJECT_META[subjectKey];
  const subjData = data.subjects[subjectKey];
  const chapter = subjData.chapters.find((c) => c.id === openChapterId);
  const agg = subjectOverall(subjectKey, data.subjects, data.sessionHistory, data.weights);
  const [statusFilter, setStatusFilter] = useState("All");
  const units = [...new Set(subjData.chapters.map((c) => c.unit))];

  return (
    <div className="fade-in">
      <TopBar title={subject.name} subtitle={`${subjData.chapters.length} chapters · ${Math.round(agg.overall)}% mastery · ${fmtMin(agg.timeMin)} invested`} searchIndex={searchIndex} onNavigate={onNavigate} />
      <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="glass" style={{ borderRadius: 10, padding: "8px 12px", fontSize: 12, border: "1px solid var(--border)", background: "var(--surface-solid)" }}>
          {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s === "All" ? "All statuses" : s}</option>)}
        </select>
      </div>

      {units.map((unit) => {
        const chapters = subjData.chapters.filter((c) => c.unit === unit).filter((c) => {
          if (statusFilter === "All") return true;
          const stats = chapterStats(c, data.sessionHistory);
          const mastery = chapterMastery(stats, data.weights);
          const meta = getMeta(data, subjectKey, c.id);
          return chapterStatus(stats, mastery, meta) === statusFilter;
        });
        if (chapters.length === 0) return null;
        return (
          <div key={unit} style={{ marginBottom: 22 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: subject.color, marginBottom: 10 }}>{unit} <span style={{ color: "var(--text-dimmer)", fontWeight: 400, fontSize: 11.5 }}>({chapters.length})</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
              {chapters.map((c) => {
                const stats = chapterStats(c, data.sessionHistory);
                const mastery = chapterMastery(stats, data.weights);
                const meta = getMeta(data, subjectKey, c.id);
                return (
                  <ChapterCard key={c.id} subject={subject} chapter={c} stats={stats} mastery={mastery} meta={meta}
                    onOpen={() => { setInitialTab("overview"); setOpenChapter(c.id); }}
                    onEdit={() => { setInitialTab("notes"); setOpenChapter(c.id); }}
                    onComplete={() => updateMeta(subjectKey, c.id, { ...meta, completed: !meta.completed })} />
                );
              })}
            </div>
          </div>
        );
      })}

      {chapter && (
        <ChapterModal subjectKey={subjectKey} subject={subject} chapter={chapter} data={data} meta={getMeta(data, subjectKey, chapter.id)}
          initialTab={initialTab} onClose={() => setOpenChapter(null)} updateMeta={updateMeta} actions={actions} />
      )}
    </div>
  );
}

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "theory", label: "Theory", icon: BookOpen },
  { key: "questions", label: "Questions", icon: ListChecks },
  { key: "revision", label: "Revision", icon: History },
  { key: "notes", label: "Notes", icon: StickyNote },
];

function ChapterModal({ subjectKey, subject, chapter, data, meta, initialTab, onClose, updateMeta, actions }) {
  const [tab, setTab] = useState(initialTab || "overview");
  useEffect(() => { setTab(initialTab || "overview"); }, [chapter.id, initialTab]);
  const stats = chapterStats(chapter, data.sessionHistory);
  const mastery = chapterMastery(stats, data.weights);
  const status = chapterStatus(stats, mastery, meta);
  const subj = data.subjects[subjectKey];

  const theoryRes = chapter.resources.filter((r) => r.type === "theory" && r.category === "theory");
  const revisionRes = chapter.resources.filter((r) => r.type === "theory" && r.category === "revision");
  const questionRes = chapter.resources.filter((r) => r.type === "question");

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", zIndex: 55, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass-solid fade-in" style={{ borderRadius: 22, width: "100%", maxWidth: 680, maxHeight: "88vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ padding: "20px 22px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 11.5, color: subject.color, marginBottom: 4, display: "flex", alignItems: "center", gap: 5 }}><subject.icon size={12} /> {subject.name}</div>
            <div className="font-display" style={{ fontSize: 19, fontWeight: 700 }}>{chapter.name}</div>
            <div style={{ display: "flex", gap: 10, marginTop: 6, alignItems: "center", flexWrap: "wrap" }}>
              <StatusBadge status={status} />
              <span style={{ fontSize: 11, color: "var(--text-dim)" }}>{fmtMin(stats.timeMin)} invested</span>
              <span style={{ fontSize: 11, color: "var(--text-dim)" }}>{stats.questionsSolved} questions solved</span>
              <span style={{ fontSize: 11, color: "var(--text-dim)" }}>Updated {timeAgo(stats.lastUpdated)}</span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "var(--surface-2)", border: "none", borderRadius: 10, padding: 8 }}><X size={15} /></button>
        </div>

        <div style={{ display: "flex", gap: 4, padding: "12px 22px 0", borderBottom: "1px solid var(--border)", overflowX: "auto" }}>
          {TABS.map((t) => {
            const Icon = t.icon; const active = tab === t.key;
            return (
              <button key={t.key} onClick={() => setTab(t.key)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 11px", fontSize: 12.5, fontWeight: active ? 600 : 500, whiteSpace: "nowrap", background: "transparent", border: "none", borderBottom: active ? "2px solid var(--accent)" : "2px solid transparent", color: active ? "var(--text)" : "var(--text-dim)", marginBottom: -1 }}>
                <Icon size={13} /> {t.label}
              </button>
            );
          })}
        </div>

        <div style={{ padding: 20, overflowY: "auto", flex: 1 }}>
          {tab === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "space-around" }}>
                <MiniRing pct={stats.theoryPct} color="#4FA8E0" label="Theory" />
                <MiniRing pct={stats.questionPct} color="#F0B24A" label="Questions" />
                <MiniRing pct={stats.revisionPct} color="#9A90F5" label="Revision" />
                <MiniRing pct={stats.confidence} color="#E8618C" label="Confidence" />
                <MiniRing pct={mastery} color="#3ECF8E" label="Mastery" />
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginBottom: 8 }}>Difficulty</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {["Easy", "Medium", "Hard"].map((d) => (
                    <button key={d} onClick={() => updateMeta(subjectKey, chapter.id, { ...meta, difficulty: d })} style={{ flex: 1, padding: "7px 0", borderRadius: 9, fontSize: 11.5, border: meta.difficulty === d ? "1px solid var(--accent)" : "1px solid var(--border)", background: meta.difficulty === d ? "var(--surface-2)" : "transparent", color: "var(--text)" }}>{d}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "theory" && (
            <ResourceList kind="theory" category="theory" items={theoryRes} subjectKey={subjectKey} subj={subj} chapter={chapter} actions={actions} emptyText="No theory resources yet — add NCERT, class notes, or a textbook." />
          )}
          {tab === "questions" && (
            <ResourceList kind="question" items={questionRes} subjectKey={subjectKey} subj={subj} chapter={chapter} actions={actions} emptyText="No question resources yet — add an exercise, module, or question bank." />
          )}
          {tab === "revision" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <ResourceList kind="theory" category="revision" items={revisionRes} subjectKey={subjectKey} subj={subj} chapter={chapter} actions={actions} emptyText="No revision resources yet — add a formula sheet, mind map, or revision notes." />
              <div>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Revision Log</div>
                {(!meta.revisionHistory || meta.revisionHistory.length === 0) ? (
                  <div style={{ fontSize: 12, color: "var(--text-dimmer)" }}>No revisions logged yet.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {meta.revisionHistory.slice().reverse().map((ts, i) => (
                      <div key={i} style={{ fontSize: 12, color: "var(--text-dim)", display: "flex", alignItems: "center", gap: 8 }}><History size={12} /> {new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</div>
                    ))}
                  </div>
                )}
                <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
                  <div>
                    <div style={{ fontSize: 10.5, color: "var(--text-dim)" }}>Next Revision</div>
                    <input type="date" value={meta.nextRevision || ""} onChange={(e) => updateMeta(subjectKey, chapter.id, { ...meta, nextRevision: e.target.value })} style={{ background: "transparent", border: "1px solid var(--border)", borderRadius: 8, padding: "5px 8px", fontSize: 12, marginTop: 4 }} />
                  </div>
                  <button onClick={() => updateMeta(subjectKey, chapter.id, { ...meta, revisionHistory: [...(meta.revisionHistory || []), Date.now()], lastRevised: todayStr() })}
                    style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 9, border: "1px solid var(--border)", background: "transparent", color: "var(--text)", fontSize: 12 }}>
                    <CalendarClock size={13} /> Log a revision today
                  </button>
                </div>
              </div>
            </div>
          )}
          {tab === "notes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>Observations</div>
                <textarea value={meta.notes?.observations || ""} onChange={(e) => updateMeta(subjectKey, chapter.id, { ...meta, notes: { ...meta.notes, observations: e.target.value } })}
                  rows={5} placeholder="Anything worth remembering about this chapter…" style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 12, padding: 12, fontSize: 13, resize: "vertical" }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>Weak areas</div>
                <textarea value={meta.notes?.weakAreas || ""} onChange={(e) => updateMeta(subjectKey, chapter.id, { ...meta, notes: { ...meta.notes, weakAreas: e.target.value } })}
                  rows={4} placeholder="Concepts or question types that need extra attention…" style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 12, padding: 12, fontSize: 13, resize: "vertical" }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResourceList({ kind, category, items, subjectKey, subj, chapter, actions, emptyText }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {items.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>{emptyText}</div>}
      {items.map((r) => (
        <ResourceRow key={r.id} r={r} subj={subj}
          onQuestion={() => actions.openQuestionFlow(subjectKey, chapter.id, r)}
          onTheory={() => actions.openTheoryFlow(subjectKey, chapter.id, r)}
          onDelete={() => actions.deleteResource(subjectKey, chapter.id, r.id)}
          onRate={(field, val) => actions.setResourceRate(subjectKey, chapter.id, r.id, field, val)}
          onPriority={() => actions.cyclePriority(subjectKey, chapter.id, r.id)} />
      ))}
      <button onClick={() => actions.openAddResource(subjectKey, chapter.id, kind, category)} style={{ ...ghostBtn, display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, alignSelf: "flex-start" }}>
        <Plus size={14} /> Add Resource
      </button>
    </div>
  );
}

function ResourceRow({ r, subj, onQuestion, onTheory, onDelete, onRate, onPriority }) {
  if (r.type === "question") {
    const pct = r.totalQuestions ? (r.completedQuestions / r.totalQuestions) * 100 : 0;
    return (
      <div className="glass" style={{ borderRadius: 14, padding: "13px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 7 }}><ListChecks size={14} color="#F0B24A" /> {r.name}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <PriorityBadge priority={r.priority} onClick={onPriority} />
            <button onClick={onDelete} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-dimmer)" }}><Trash2 size={14} /></button>
          </div>
        </div>
        {r.totalQuestions == null ? (
          <div style={{ fontSize: 12, color: "var(--text-dimmer)", marginBottom: 8 }}>Total questions not set yet.</div>
        ) : (
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 6 }}>{r.completedQuestions} / {r.totalQuestions} done · {Math.round(pct)}%</div>
        )}
        <ProgressBar pct={pct} color="#F0B24A" />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
          <label style={{ fontSize: 11, color: "var(--text-dimmer)" }}>min/question:
            <input type="number" step="0.1" value={r.minPerQ ?? ""} placeholder={subj.minPerQ}
              onChange={(e) => onRate("minPerQ", e.target.value)}
              style={{ width: 48, marginLeft: 5, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text)", borderRadius: 6, padding: "3px 5px" }} />
          </label>
          <button onClick={onQuestion} style={{ ...primaryBtn, padding: "7px 14px", fontSize: 12.5 }}>Study</button>
        </div>
      </div>
    );
  }
  return (
    <div className="glass" style={{ borderRadius: 14, padding: "13px 14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 7 }}>
          <BookOpen size={14} color={r.category === "revision" ? "#9A90F5" : "#4FA8E0"} /> {r.name}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <PriorityBadge priority={r.priority} onClick={onPriority} />
          <button onClick={onDelete} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-dimmer)" }}><Trash2 size={14} /></button>
        </div>
      </div>
      <div style={{ fontSize: 10.5, color: "var(--text-dimmer)", marginBottom: 3 }}>Study Progress</div>
      <ProgressBar pct={r.studyProgress} color={r.category === "revision" ? "#9A90F5" : "#4FA8E0"} />
      <div style={{ fontSize: 10.5, color: "var(--text-dimmer)", margin: "8px 0 3px" }}>Confidence</div>
      <ProgressBar pct={r.confidence} color="#E8618C" />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
        <label style={{ fontSize: 11, color: "var(--text-dimmer)" }}>min/%:
          <input type="number" step="0.1" value={r.minPerPct ?? ""} placeholder={subj.minPerPct}
            onChange={(e) => onRate("minPerPct", e.target.value)}
            style={{ width: 48, marginLeft: 5, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text)", borderRadius: 6, padding: "3px 5px" }} />
        </label>
        <button onClick={onTheory} style={{ ...primaryBtn, padding: "7px 14px", fontSize: 12.5 }}>Continue</button>
      </div>
    </div>
  );
}

/* ============================== MISSION PAGE ============================== */

function MissionPage({ data, updateDailyInput, setManualMode, toggleMission, setPage, setOpenChapter }) {
  const [local, setLocal] = useState(data.dailyInput);
  useEffect(() => { setLocal(data.dailyInput); }, [data.dailyInput.hours, data.dailyInput.energy, data.dailyInput.homework, data.dailyInput.manualMode]);
  const mission = useMemo(() => generatePlan(data), [data]);

  const commitHours = (v) => { const next = { ...local, hours: v }; setLocal(next); updateDailyInput(next); };
  const commitHomework = (v) => { const next = { ...local, homework: v }; setLocal(next); updateDailyInput(next); };
  const commitEnergy = (v) => { const next = { ...local, energy: v }; setLocal(next); updateDailyInput(next); };

  return (
    <div className="fade-in">
      <TopBar title="Today's Mission" subtitle="Recalculated automatically from your hours, energy, tests, and live progress" />

      <div className="glass" style={{ borderRadius: 20, padding: 20, marginBottom: 20 }}>
        <div className="font-display" style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>Daily Input</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 6 }}>Available study hours today</div>
            <input type="number" min={0} max={16} step={0.5} value={local.hours} onChange={(e) => commitHours(e.target.value)}
              style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: "8px 10px", fontSize: 13 }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 6 }}>How much energy do you have today?</div>
            <div style={{ display: "flex", gap: 6 }}>
              {["Low", "Medium", "High"].map((e) => {
                const Icon = ENERGY_ICON[e];
                return (
                  <button key={e} onClick={() => commitEnergy(e)} style={{
                    flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, padding: "8px 0", borderRadius: 9, fontSize: 12,
                    border: local.energy === e ? "1px solid var(--accent)" : "1px solid var(--border)",
                    background: local.energy === e ? "var(--surface-2)" : "transparent", color: "var(--text)",
                  }}><Icon size={13} /> {e}</button>
                );
              })}
            </div>
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 6 }}>Homework received today (optional)</div>
          <textarea value={local.homework} onChange={(e) => setLocal({ ...local, homework: e.target.value })} onBlur={(e) => commitHomework(e.target.value)} rows={2}
            placeholder="e.g. Allen Exercise 2, Q31–60" style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: 10, fontSize: 12.5, resize: "vertical" }} />
        </div>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
          <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 8 }}>Study Mode</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {["Normal", "Catch-up", "Revision", "Mastery"].map((m) => {
              const ModeIcon = MODE_INFO[m].icon;
              return (
                <button key={m} onClick={() => setManualMode(data.dailyInput.manualMode === m ? null : m)} style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 9, fontSize: 12,
                  border: mission.mode === m ? `1px solid ${MODE_INFO[m].color}` : "1px solid var(--border)",
                  background: mission.mode === m ? `${MODE_INFO[m].color}18` : "transparent", color: "var(--text)",
                }}><ModeIcon size={13} color={MODE_INFO[m].color} />{m}</button>
              );
            })}
          </div>
          {mission.manual ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12, color: "var(--text-dim)" }}>Manual Mode Override active</span>
              <button onClick={() => setManualMode(null)} style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "var(--text)", fontSize: 11.5 }}><RefreshCcw size={12} /> Return to Automatic</button>
            </div>
          ) : (
            <span style={{ fontSize: 11.5, color: "var(--text-dimmer)" }}>Mode is automatic — click a mode above to override it.</span>
          )}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <ModeBadge mode={mission.mode} manual={mission.manual} /><span style={{ fontSize: 12, color: "var(--text-dim)" }}>{MODE_INFO[mission.mode]?.blurb}</span>
      </div>

      {mission.warnings?.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10, marginBottom: 20 }}>
          {mission.warnings.map((w) => <WarningCard key={w.id} text={w.text} />)}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {mission.tasks.length === 0 && (
          <div className="glass" style={{ borderRadius: 16, padding: 20, fontSize: 12.5, color: "var(--text-dimmer)", textAlign: "center" }}>
            <Info size={16} style={{ marginBottom: 6 }} /><br />No resources to plan yet — add resources to your chapters, or check your available hours.
          </div>
        )}
        {mission.tasks.map((t) => {
          const done = !!data.missionChecks[t.id];
          const detail = t.kind === "question" ? `Remaining ${t.remaining} · Suggested ${t.suggested} today` : t.kind === "theory" ? `${t.currentPct}% → ${t.target}%` : "";
          return (
            <div key={t.id} className="glass" style={{ borderRadius: 16, padding: "14px 16px", display: "flex", alignItems: "center", gap: 14, opacity: done ? 0.55 : 1, flexWrap: "wrap" }}>
              <button onClick={() => toggleMission(t.id)} className="check-pop" style={{ background: "none", border: "none", flexShrink: 0 }}>
                {done ? <CheckCircle2 size={22} className="accent-text" /> : <Circle size={22} color="var(--text-dimmer)" />}
              </button>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, textDecoration: done ? "line-through" : "none" }}>{t.chapter} — {t.resource}</div>
                <div style={{ fontSize: 11, color: "var(--text-dim)", marginTop: 2 }}>{t.subject}{detail ? ` · ${detail}` : ""} · {t.estMin} min · {t.reason}</div>
              </div>
              <span style={{ fontSize: 10.5, fontWeight: 600, padding: "4px 9px", borderRadius: 999, color: t.priority === "High" ? "#F2665A" : t.priority === "Mandatory" ? "#F2665A" : t.priority === "Recommended" ? "#F0B24A" : "#3ECF8E", background: `${t.priority === "High" || t.priority === "Mandatory" ? "#F2665A" : t.priority === "Recommended" ? "#F0B24A" : "#3ECF8E"}20`, flexShrink: 0 }}>{t.priority}</span>
              {t.subjectKey && (
                <button onClick={() => { setPage(t.subjectKey); setOpenChapter(t.chapterId); }} style={{ ...ghostBtn, padding: "7px 12px", fontSize: 11.5, flexShrink: 0 }}>Go</button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================== TESTS PAGE ============================== */

const TEST_PRIORITIES = ["Normal", "High", "Critical"];

function TestModal({ data, existing, onClose, onSave }) {
  const [name, setName] = useState(existing?.name || "");
  const [date, setDate] = useState(existing?.date || "");
  const [notes, setNotes] = useState(existing?.notes || "");
  const [priority, setPriority] = useState(existing?.priority || "Normal");
  const [sel, setSel] = useState(() => {
    const init = {};
    (existing?.chapters || []).forEach((c) => { init[`${c.subjectKey}:${c.chapterId}`] = true; });
    return init;
  });
  const toggle = (subjectKey, chapterId) => { const key = `${subjectKey}:${chapterId}`; setSel((prev) => ({ ...prev, [key]: !prev[key] })); };
  const save = () => {
    if (!name.trim() || !date) return;
    const chapters = Object.keys(sel).filter((k) => sel[k]).map((k) => { const [subjectKey, chapterId] = k.split(":"); return { subjectKey, chapterId }; });
    const subjects = [...new Set(chapters.map((c) => c.subjectKey))];
    onSave({ id: existing?.id || uid(), name: name.trim(), date, chapters, subjects, notes, priority, status: "auto", createdAt: existing?.createdAt || Date.now() });
    onClose();
  };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", zIndex: 55, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass-solid fade-in" style={{ borderRadius: 22, width: "100%", maxWidth: 540, maxHeight: "85vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="font-display" style={{ fontWeight: 700, fontSize: 16 }}>{existing ? "Edit Test" : "Add Test"}</div>
          <button onClick={onClose} style={{ background: "var(--surface-2)", border: "none", borderRadius: 10, padding: 8 }}><X size={15} /></button>
        </div>
        <div style={{ padding: 20, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 6 }}>Test Name</div>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekly Test 12" style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: "9px 10px", fontSize: 13 }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 6 }}>Date</div>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: "9px 10px", fontSize: 13 }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 6 }}>Priority</div>
              <div style={{ display: "flex", gap: 4 }}>
                {TEST_PRIORITIES.map((p) => (
                  <button key={p} onClick={() => setPriority(p)} style={{ flex: 1, padding: "8px 0", borderRadius: 8, fontSize: 11, border: priority === p ? "1px solid var(--accent)" : "1px solid var(--border)", background: priority === p ? "var(--surface-2)" : "transparent", color: "var(--text)" }}>{p}</button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 6 }}>Notes</div>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Syllabus notes, weightage, anything worth remembering…"
              style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: 10, fontSize: 12.5, resize: "vertical" }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 8 }}>Chapters Included</div>
            {SUBJECT_LIST.map((subject) => (
              <div key={subject.key} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11.5, color: subject.color, marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}><subject.icon size={12} /> {subject.name}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
                  {data.subjects[subject.key].chapters.map((c) => (
                    <label key={c.id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, padding: "4px 2px" }}>
                      <input type="checkbox" checked={!!sel[`${subject.key}:${c.id}`]} onChange={() => toggle(subject.key, c.id)} /> {c.name}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ padding: 16, borderTop: "1px solid var(--border)" }}>
          <button onClick={save} className="accent-bg" style={{ width: "100%", padding: "10px 0", borderRadius: 10, border: "none", color: "#0A0A0E", fontWeight: 600, fontSize: 13 }}>Save Test</button>
        </div>
      </div>
    </div>
  );
}

function TestsPage({ data, addOrUpdateTest, removeTest }) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const tests = (data.tests || []).map((t) => ({ ...t, days: daysBetween(t.date) })).sort((a, b) => a.days - b.days);

  return (
    <div className="fade-in">
      <TopBar title="Tests" subtitle="Plan around what's coming next" right={
        <button onClick={() => { setEditing(null); setShowModal(true); }} className="accent-bg" style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 10, border: "none", color: "#0A0A0E", fontWeight: 600, fontSize: 12.5 }}><CalendarPlus size={14} /> Add Test</button>
      } />
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {tests.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>No tests yet. Add your next test to see a live countdown and preparedness score.</div>}
        {tests.map((t) => {
          const prep = preparedness(t, data);
          const status = testStatusLabel(t.days);
          const statusColor = t.days < 0 ? "#5C5C66" : t.days <= 3 ? "#F2665A" : "#4FA8E0";
          return (
            <div key={t.id} className="glass" style={{ borderRadius: 18, padding: 18, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
              <div style={{ minWidth: 70, textAlign: "center" }}>
                <div className="font-mono font-display" style={{ fontSize: 26, fontWeight: 700, color: statusColor }}>{t.days < 0 ? "—" : `${t.days}d`}</div>
                <div style={{ fontSize: 9.5, color: "var(--text-dimmer)" }}>{status}</div>
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 600 }}>{t.name}</div>
                  {t.priority && t.priority !== "Normal" && <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 999, color: t.priority === "Critical" ? "#F2665A" : "#F0B24A", background: t.priority === "Critical" ? "#F2665A20" : "#F0B24A20" }}>{t.priority}</span>}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--text-dim)", margin: "3px 0 8px" }}>{fmtDate(t.date)} · {t.chapters.length} chapters{t.notes ? ` · ${t.notes.slice(0, 60)}` : ""}</div>
                <ProgressBar pct={prep.score} color={prep.label === "Exam Ready" ? "#3ECF8E" : prep.label === "On Track" ? "#F0B24A" : "#F2665A"} />
              </div>
              <div style={{ textAlign: "center", minWidth: 90 }}>
                <div className="font-mono" style={{ fontSize: 15, fontWeight: 700 }}>{prep.score}%</div>
                <PreparednessBadge label={prep.label} />
              </div>
              <button onClick={() => { setEditing(t); setShowModal(true); }} style={{ background: "transparent", border: "1px solid var(--border)", borderRadius: 9, padding: 8, color: "var(--text-dimmer)" }}><Pencil size={13} /></button>
              <button onClick={() => removeTest(t.id)} style={{ background: "transparent", border: "1px solid var(--border)", borderRadius: 9, padding: 8, color: "var(--text-dimmer)" }}><Trash2 size={13} /></button>
            </div>
          );
        })}
      </div>
      {showModal && <TestModal data={data} existing={editing} onClose={() => setShowModal(false)} onSave={addOrUpdateTest} />}
    </div>
  );
}

/* ============================== RESOURCE LIBRARY ============================== */

function ResourceLibraryPage({ data, searchIndex, onNavigate }) {
  const [subjectKey, setSubjectKey] = useState("physics");
  const subject = SUBJECT_META[subjectKey];
  const resources = useMemo(() => buildResourceLibrary(subjectKey, data.subjects), [subjectKey, data.subjects]);

  return (
    <div className="fade-in">
      <TopBar title="Resource Library" subtitle="Every resource, aggregated across chapters" searchIndex={searchIndex} onNavigate={onNavigate} />
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {SUBJECT_LIST.map((s) => (
          <button key={s.key} onClick={() => setSubjectKey(s.key)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, fontSize: 12.5, border: subjectKey === s.key ? `1px solid ${s.color}` : "1px solid var(--border)", background: subjectKey === s.key ? `${s.color}18` : "transparent", color: "var(--text)" }}>
            <s.icon size={13} color={s.color} /> {s.name}
          </button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
        {resources.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>No resources added yet for {subject.name}.</div>}
        {resources.map((r) => (
          <div key={r.key} className="glass" style={{ borderRadius: 16, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8, gap: 8 }}>
              <div className="font-display" style={{ fontSize: 14, fontWeight: 600 }}>{r.name}</div>
              <PriorityBadge priority={r.priority} />
            </div>
            <ProgressBar pct={r.pct} color={subject.color} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: "var(--text-dim)", marginTop: 8 }}>
              <span>{r.type === "question" ? `${r.doneQ} / ${r.totalQ} questions` : `${r.chapters.length} chapters`}</span>
              <span className="font-mono">{r.pct}%</span>
            </div>
            <div style={{ fontSize: 10, color: "var(--text-dimmer)", marginTop: 8 }}>Used in {r.chapters.length} chapter{r.chapters.length !== 1 ? "s" : ""}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================== REVISION PAGE ============================== */

function RevisionPage({ data }) {
  const all = useMemo(() => {
    const list = [];
    SUBJECT_LIST.forEach((subject) => {
      data.subjects[subject.key].chapters.forEach((chapter) => {
        const revisionRes = chapter.resources.filter((r) => r.type === "theory" && r.category === "revision");
        if (revisionRes.length === 0) return;
        const avgPct = revisionRes.reduce((s, r) => s + r.studyProgress, 0) / revisionRes.length;
        const meta = getMeta(data, subject.key, chapter.id);
        list.push({ subject, chapter, avgPct, complete: avgPct >= 100, meta, revisionRes });
      });
    });
    return list;
  }, [data]);

  const overdue = all.filter((r) => r.meta.nextRevision && daysBetween(r.meta.nextRevision) < 0);
  const upcoming = all.filter((r) => !r.complete && !overdue.includes(r)).sort((a, b) => b.avgPct - a.avgPct);
  const completed = all.filter((r) => r.complete);

  const Row = ({ r }) => (
    <div className="glass" style={{ borderRadius: 14, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <span style={{ width: 8, height: 8, borderRadius: 999, background: r.subject.color, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 140 }}>
        <div style={{ fontSize: 13, fontWeight: 500 }}>{r.chapter.name}</div>
        <div style={{ fontSize: 10.5, color: "var(--text-dim)" }}>{r.subject.name} · Next: {fmtDate(r.meta.nextRevision)}</div>
      </div>
      <div style={{ width: 100 }}><ProgressBar pct={r.avgPct} color="#9A90F5" /></div>
      <span className="font-mono" style={{ fontSize: 11, color: "var(--text-dimmer)", width: 36, textAlign: "right" }}>{Math.round(r.avgPct)}%</span>
    </div>
  );

  return (
    <div className="fade-in">
      <TopBar title="Revision" subtitle="Spaced revision status across every chapter with revision resources" />
      {overdue.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 10, color: "#F2665A" }}>⚠ OVERDUE ({overdue.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{overdue.map((r) => <Row key={r.chapter.id + r.subject.key} r={r} />)}</div>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
        <div>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 10, display: "flex", alignItems: "center", gap: 6, color: "var(--text-dim)" }}><CalendarClock size={14} /> UPCOMING ({upcoming.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {upcoming.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>Nothing pending — add revision resources to chapters to track this.</div>}
            {upcoming.map((r) => <Row key={r.chapter.id + r.subject.key} r={r} />)}
          </div>
        </div>
        <div>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 10, display: "flex", alignItems: "center", gap: 6, color: "var(--text-dim)" }}><CheckCircle2 size={14} /> COMPLETED ({completed.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {completed.length === 0 && <div style={{ fontSize: 12.5, color: "var(--text-dimmer)" }}>No chapters fully revised yet.</div>}
            {completed.map((r) => <Row key={r.chapter.id + r.subject.key} r={r} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================== ANALYTICS PAGE ============================== */

function AnalyticsPage({ data }) {
  const physics = subjectOverall("physics", data.subjects, data.sessionHistory, data.weights);
  const chemistry = subjectOverall("chemistry", data.subjects, data.sessionHistory, data.weights);
  const biology = subjectOverall("biology", data.subjects, data.sessionHistory, data.weights);

  const radialData = [
    { name: "Physics", value: Math.round(physics.overall), fill: SUBJECT_META.physics.color },
    { name: "Chemistry", value: Math.round(chemistry.overall), fill: SUBJECT_META.chemistry.color },
    { name: "Biology", value: Math.round(biology.overall), fill: SUBJECT_META.biology.color },
  ];

  const weeklyConsistency = useMemo(() => {
    const weeks = [];
    for (let w = 3; w >= 0; w--) {
      let active = 0;
      for (let d = 0; d < 7; d++) {
        const day = new Date(); day.setDate(day.getDate() - w * 7 - d);
        const key = todayStr(day);
        if (data.sessionHistory.some((s) => localDateFromIso(s.date) === key)) active++;
      }
      weeks.push({ week: w === 0 ? "This wk" : `-${w}w`, pct: Math.round((active / 7) * 100) });
    }
    return weeks;
  }, [data.sessionHistory]);

  const totalQ = physics.questionsSolved + chemistry.questionsSolved + biology.questionsSolved;
  const totalMin = physics.timeMin + chemistry.timeMin + biology.timeMin;
  const avgMastery = Math.round((physics.overall + chemistry.overall + biology.overall) / 3);
  const avgTheory = Math.round((physics.theory + chemistry.theory + biology.theory) / 3);
  const avgQuestion = Math.round((physics.question + chemistry.question + biology.question) / 3);
  const avgRevision = Math.round((physics.revision + chemistry.revision + biology.revision) / 3);
  const avgConfidence = Math.round((physics.confidence + chemistry.confidence + biology.confidence) / 3);

  return (
    <div className="fade-in">
      <TopBar title="Analytics" subtitle="How your preparation is trending" />
      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <StatChip icon={ListChecks} label="Questions Solved" value={totalQ} />
        <StatChip icon={Clock} label="Study Hours" value={fmtMin(totalMin)} />
        <StatChip icon={Trophy} label="Mastery %" value={`${avgMastery}%`} />
        <StatChip icon={Target} label="Confidence %" value={`${avgConfidence}%`} />
      </div>
      <div style={{ display: "flex", gap: 18, marginBottom: 16, flexWrap: "wrap" }}>
        <MiniRing pct={avgTheory} color="#4FA8E0" label="Theory" />
        <MiniRing pct={avgQuestion} color="#F0B24A" label="Questions" />
        <MiniRing pct={avgRevision} color="#9A90F5" label="Revision" />
        <MiniRing pct={avgConfidence} color="#E8618C" label="Confidence" />
        <MiniRing pct={avgMastery} color="#3ECF8E" label="Mastery" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
        <div className="glass" style={{ borderRadius: 20, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>Subject Mastery</div>
          <ResponsiveContainer width="100%" height={220}>
            <RadialBarChart innerRadius="30%" outerRadius="100%" data={radialData} startAngle={90} endAngle={-270}>
              <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
              <RadialBar background={{ fill: "var(--surface-2)" }} dataKey="value" cornerRadius={8} />
              <Tooltip contentStyle={{ background: "var(--surface-solid)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 4, flexWrap: "wrap" }}>
            {radialData.map((d) => <span key={d.name} style={{ fontSize: 11, color: "var(--text-dim)", display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 7, height: 7, borderRadius: 999, background: d.fill }} /> {d.name} {d.value}%</span>)}
          </div>
        </div>
        <div className="glass" style={{ borderRadius: 20, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>Weekly Consistency</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={weeklyConsistency}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="week" stroke="var(--text-dimmer)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-dimmer)" fontSize={11} tickLine={false} axisLine={false} width={30} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: "var(--surface-solid)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
              <Line type="monotone" dataKey="pct" stroke={data.settings.accent} strokeWidth={2.5} dot={{ r: 4, fill: data.settings.accent }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginTop: 16 }}>
        {[["Physics", physics, SUBJECT_META.physics.color], ["Chemistry", chemistry, SUBJECT_META.chemistry.color], ["Biology", biology, SUBJECT_META.biology.color]].map(([name, s, color]) => (
          <div key={name} className="glass" style={{ borderRadius: 18, padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}><span style={{ width: 9, height: 9, borderRadius: 999, background: color }} /><div className="font-display" style={{ fontWeight: 600, fontSize: 14 }}>{name}</div></div>
            <div style={{ fontSize: 11, color: "var(--text-dim)", display: "flex", flexDirection: "column", gap: 5 }}>
              <span>Mastery: <b className="font-mono" style={{ color: "var(--text)" }}>{Math.round(s.overall)}%</b></span>
              <span>Confidence: <b className="font-mono" style={{ color: "var(--text)" }}>{Math.round(s.confidence)}%</b></span>
              <span>Questions solved: <b className="font-mono" style={{ color: "var(--text)" }}>{s.questionsSolved}</b></span>
              <span>Time invested: <b className="font-mono" style={{ color: "var(--text)" }}>{fmtMin(s.timeMin)}</b></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================== SETTINGS PAGE ============================== */

function SettingsPage({ data, updateSettings, updateWeights, updateSubjectRate, updateGlobalMinPerQ, onReset, onExport, onImport }) {
  const fileRef = useRef(null);
  const weightSum = (data.weights.theory || 0) + (data.weights.question || 0) + (data.weights.revision || 0);

  return (
    <div className="fade-in">
      <TopBar title="Settings" subtitle="Personalize Study OS and manage your data" />
      <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 620 }}>
        <div className="glass" style={{ borderRadius: 18, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Dark Mode</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 12 }}>Switch between the dark and light interface.</div>
          <button onClick={() => updateSettings({ ...data.settings, darkMode: !data.settings.darkMode })} style={{ width: 46, height: 26, borderRadius: 999, background: data.settings.darkMode ? "var(--accent)" : "var(--surface-2)", border: "none", position: "relative", transition: "background .2s" }}>
            <span style={{ position: "absolute", top: 3, left: data.settings.darkMode ? 23 : 3, width: 20, height: 20, borderRadius: 999, background: "#fff", transition: "left .2s" }} />
          </button>
        </div>

        <div className="glass" style={{ borderRadius: 18, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Accent Color</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 14 }}>Applied across buttons, progress bars, and charts.</div>
          <div style={{ display: "flex", gap: 10 }}>
            {ACCENTS.map((a) => (
              <button key={a.value} onClick={() => updateSettings({ ...data.settings, accent: a.value })} title={a.name} style={{ width: 34, height: 34, borderRadius: 999, background: a.value, border: data.settings.accent === a.value ? "2px solid var(--text)" : "2px solid transparent", outline: data.settings.accent === a.value ? `2px solid ${a.value}` : "none", outlineOffset: 2 }} />
            ))}
          </div>
        </div>

        <div className="glass" style={{ borderRadius: 18, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Global Default</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 10 }}>Minutes per Question fallback, used when a resource has no rate set.</div>
          <input type="number" step="0.1" value={data.globalMinPerQ} onChange={(e) => updateGlobalMinPerQ(Number(e.target.value) || 0)} style={inputStyle} />
        </div>

        <div className="glass" style={{ borderRadius: 18, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 10 }}>Per-Subject Defaults</div>
          {SUBJECT_LIST.map((s) => (
            <div key={s.key} style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10 }}>
              <div style={{ width: 90, fontSize: 13, fontWeight: 600 }}>{s.name}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10.5, color: "var(--text-dimmer)" }}>min/question</div>
                <input type="number" step="0.1" value={data.subjects[s.key].minPerQ} onChange={(e) => updateSubjectRate(s.key, "minPerQ", Number(e.target.value) || 0)} style={{ ...inputStyle, marginTop: 3 }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10.5, color: "var(--text-dimmer)" }}>min/%</div>
                <input type="number" step="0.1" value={data.subjects[s.key].minPerPct} onChange={(e) => updateSubjectRate(s.key, "minPerPct", Number(e.target.value) || 0)} style={{ ...inputStyle, marginTop: 3 }} />
              </div>
            </div>
          ))}
        </div>

        <div className="glass" style={{ borderRadius: 18, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <div className="font-display" style={{ fontWeight: 600, fontSize: 14 }}>Mastery Weights</div>
            <span className="font-mono" style={{ fontSize: 11.5, color: weightSum === 0 ? "#F2665A" : "var(--text-dim)" }}>
              Total: {weightSum} {weightSum === 0 ? "(equal fallback active)" : ""}
            </span>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 12 }}>Confidence is never part of Mastery — only Theory / Question / Revision progress.</div>
          {["theory", "question", "revision"].map((f) => (
            <div key={f} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11.5, color: "var(--text-dim)", marginBottom: 4 }}>{f === "theory" ? "Study Progress" : f === "question" ? "Question Progress" : "Revision Progress"} weight — <b className="font-mono">{data.weights[f]}</b></div>
              <input type="range" min={0} max={100} value={data.weights[f]} onChange={(e) => updateWeights({ ...data.weights, [f]: Number(e.target.value) })} style={{ width: "100%" }} />
            </div>
          ))}
        </div>

        <div className="glass" style={{ borderRadius: 18, padding: 20 }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Data</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 14 }}>Export a backup, restore from a file, or start fresh.</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button onClick={onExport} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 14px", borderRadius: 10, border: "1px solid var(--border)", background: "transparent", color: "var(--text)", fontSize: 12.5 }}><Download size={14} /> Export Data</button>
            <button onClick={() => fileRef.current?.click()} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 14px", borderRadius: 10, border: "1px solid var(--border)", background: "transparent", color: "var(--text)", fontSize: 12.5 }}><Upload size={14} /> Import Data</button>
            <input ref={fileRef} type="file" accept="application/json" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ""; }} />
          </div>
        </div>

        <div className="glass" style={{ borderRadius: 18, padding: 20, border: "1px solid rgba(242,102,90,0.3)" }}>
          <div className="font-display" style={{ fontWeight: 600, fontSize: 14, marginBottom: 4, color: "#F2665A" }}>Reset Progress</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 14 }}>Clears every resource, test, and session log. This can't be undone.</div>
          <button onClick={onReset} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 14px", borderRadius: 10, border: "1px solid #F2665A", background: "rgba(242,102,90,0.08)", color: "#F2665A", fontSize: 12.5 }}><RotateCcw size={14} /> Reset Progress</button>
        </div>
      </div>
    </div>
  );
}

/* ============================== APP ROOT ============================== */

export default function App() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(defaultData());
  const [page, setPage] = useState("dashboard");
  const [openChapter, setOpenChapter] = useState(null);
  const [initialTab, setInitialTab] = useState("overview");
  const [collapsed, setCollapsed] = useState(false);
  const [modal, setModal] = useState(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await safeStorage.get(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setData({ ...defaultData(), ...parsed, dailyInput: { ...defaultData().dailyInput, ...(parsed.dailyInput || {}) }, settings: { ...defaultData().settings, ...(parsed.settings || {}) } });
        }
      } catch (e) { /* nothing saved yet */ }
      setLoading(false);
    })();
  }, []);

  const persist = useCallback((next) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { safeStorage.set(STORAGE_KEY, JSON.stringify(next)); }, 300);
  }, []);

  const updateData = useCallback((updater) => {
    setData((prev) => { const next = typeof updater === "function" ? updater(prev) : updater; persist(next); return next; });
  }, [persist]);

  const getChapter = (d, subjectKey, chapterId) => d.subjects[subjectKey].chapters.find((c) => c.id === chapterId);

  const addResource = useCallback((subjectKey, chapterId, { name, type, category, priority }) => {
    updateData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const ch = getChapter(next, subjectKey, chapterId);
      const res = { id: uid(), name, type, category: type === "theory" ? category : undefined, priority: priority || "recommended", lastUpdated: null };
      if (type === "question") { res.totalQuestions = null; res.completedQuestions = 0; res.minPerQ = null; }
      else { res.studyProgress = 0; res.confidence = 0; res.minPerPct = null; }
      ch.resources.push(res);
      return next;
    });
  }, [updateData]);

  const deleteResource = useCallback((subjectKey, chapterId, resourceId) => {
    updateData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const ch = getChapter(next, subjectKey, chapterId);
      ch.resources = ch.resources.filter((r) => r.id !== resourceId);
      return next;
    });
  }, [updateData]);

  const setResourceRate = useCallback((subjectKey, chapterId, resourceId, field, value) => {
    updateData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const ch = getChapter(next, subjectKey, chapterId);
      const r = ch.resources.find((r) => r.id === resourceId);
      r[field] = value === "" ? null : Number(value);
      return next;
    });
  }, [updateData]);

  const cyclePriority = useCallback((subjectKey, chapterId, resourceId) => {
    updateData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const ch = getChapter(next, subjectKey, chapterId);
      const r = ch.resources.find((r) => r.id === resourceId);
      const cur = r.priority || "recommended";
      const idx = PRIORITY_ORDER.indexOf(cur);
      r.priority = PRIORITY_ORDER[(idx + 1) % PRIORITY_ORDER.length];
      return next;
    });
  }, [updateData]);

  const finishQuestionSession = useCallback((subjectKey, chapterId, resourceId, { count, estMin, actualMin }) => {
    updateData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const ch = getChapter(next, subjectKey, chapterId);
      const r = ch.resources.find((r) => r.id === resourceId);
      r.completedQuestions = clamp(r.completedQuestions + count, 0, r.totalQuestions);
      r.lastUpdated = Date.now();
      next.sessionHistory.unshift({ id: uid(), kind: "question", subjectKey, chapterId, subject: SUBJECT_META[subjectKey].name, chapter: ch.name, resource: r.name, questionsCompleted: count, estMin, actualMin, date: new Date().toISOString() });
      return next;
    });
  }, [updateData]);

  const finishTheorySession = useCallback((subjectKey, chapterId, resourceId, { prevPct, targetPct, confidence, estMin, actualMin }) => {
    updateData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const ch = getChapter(next, subjectKey, chapterId);
      const r = ch.resources.find((r) => r.id === resourceId);
      r.studyProgress = targetPct; r.confidence = confidence; r.lastUpdated = Date.now();
      next.sessionHistory.unshift({ id: uid(), kind: "reading", subjectKey, chapterId, subject: SUBJECT_META[subjectKey].name, chapter: ch.name, resource: r.name, prevPct, currentPct: targetPct, estMin, actualMin, date: new Date().toISOString() });
      return next;
    });
  }, [updateData]);

  const updateMeta = useCallback((subjectKey, chapterId, patch) => {
    updateData((prev) => ({ ...prev, chapterMeta: { ...prev.chapterMeta, [subjectKey]: { ...prev.chapterMeta[subjectKey], [chapterId]: { ...getMeta(prev, subjectKey, chapterId), ...patch } } } }));
  }, [updateData]);

  const toggleMission = useCallback((id) => { updateData((prev) => ({ ...prev, missionChecks: { ...prev.missionChecks, [id]: !prev.missionChecks[id] } })); }, [updateData]);
  const updateDailyInput = useCallback((input) => { updateData((prev) => ({ ...prev, dailyInput: { ...prev.dailyInput, ...input } })); }, [updateData]);
  const setManualMode = useCallback((mode) => { updateData((prev) => ({ ...prev, dailyInput: { ...prev.dailyInput, manualMode: mode } })); }, [updateData]);
  const addOrUpdateTest = useCallback((test) => {
    updateData((prev) => {
      const exists = (prev.tests || []).some((t) => t.id === test.id);
      const tests = exists ? prev.tests.map((t) => (t.id === test.id ? test : t)) : [...(prev.tests || []), test];
      return { ...prev, tests };
    });
  }, [updateData]);
  const removeTest = useCallback((id) => { updateData((prev) => ({ ...prev, tests: (prev.tests || []).filter((t) => t.id !== id) })); }, [updateData]);
  const updateSettings = useCallback((settings) => { updateData((prev) => ({ ...prev, settings })); }, [updateData]);
  const updateWeights = useCallback((weights) => { updateData((prev) => ({ ...prev, weights })); }, [updateData]);
  const updateSubjectRate = useCallback((subjectKey, field, value) => { updateData((prev) => { const next = JSON.parse(JSON.stringify(prev)); next.subjects[subjectKey][field] = value; return next; }); }, [updateData]);
  const updateGlobalMinPerQ = useCallback((value) => { updateData((prev) => ({ ...prev, globalMinPerQ: value })); }, [updateData]);

  const onReset = useCallback(() => {
    setModal({ kind: "confirm-reset" });
  }, []);

  const onExport = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "study-os-backup.json"; a.click(); URL.revokeObjectURL(url);
  }, [data]);

  const onImport = useCallback((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        updateData({ ...defaultData(), ...parsed, dailyInput: { ...defaultData().dailyInput, ...(parsed.dailyInput || {}) }, settings: { ...defaultData().settings, ...(parsed.settings || {}) } });
        setModal({ kind: "notice", title: "Backup Restored", message: "Your Study OS data has been imported successfully." });
      } catch (e) {
        setModal({ kind: "notice", title: "Import Failed", message: "That file couldn't be read as valid Study OS JSON data." });
      }
    };
    reader.readAsText(file);
  }, [updateData]);

  // ---- session flow modals ----
  function openAddResource(subjectKey, chapterId, kind, category) {
    setModal({ kind: "add", subjectKey, chapterId, name: "", type: kind, category: category || "theory", priority: "recommended" });
  }
  function openQuestionFlow(subjectKey, chapterId, resource) {
    if (resource.totalQuestions == null) setModal({ kind: "q-total", subjectKey, chapterId, resourceId: resource.id, total: 50 });
    else { const remaining = resource.totalQuestions - resource.completedQuestions; setModal({ kind: "q-count", subjectKey, chapterId, resourceId: resource.id, count: Math.min(20, Math.max(1, remaining)) }); }
  }
  function openTheoryFlow(subjectKey, chapterId, resource) {
    const target = clamp(resource.studyProgress + 15, resource.studyProgress, 100);
    setModal({ kind: "t-target", subjectKey, chapterId, resourceId: resource.id, target });
  }
  function currentResource() {
    if (!modal || !modal.subjectKey) return null;
    const ch = getChapter(data, modal.subjectKey, modal.chapterId);
    return ch?.resources.find((r) => r.id === modal.resourceId);
  }

  const actions = { openAddResource, openQuestionFlow, openTheoryFlow, deleteResource, setResourceRate, cyclePriority };
  const searchIndex = useSearchIndex(data.subjects, data.tests);
  const onNavigate = useCallback((result) => {
    if (result.type === "Test") { setPage("tests"); return; }
    setPage(result.subjectKey); setOpenChapter(result.chapterId); setInitialTab("overview");
  }, []);

  const accent = data.settings.accent; const dark = data.settings.darkMode;

  if (loading) {
    return (
      <div className="study-os" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
        <GlobalStyle accent={accent} dark={dark} /><Loader2 size={22} style={{ color: accent }} />
      </div>
    );
  }

  const subjectPageProps = { data, openChapterId: openChapter, setOpenChapter, initialTab, setInitialTab, updateMeta, actions, searchIndex, onNavigate };

  return (
    <div className="study-os">
      <GlobalStyle accent={accent} dark={dark} />
      <div style={{ display: "flex" }}>
        <Sidebar page={page} setPage={(p) => { setPage(p); setOpenChapter(null); }} collapsed={collapsed} setCollapsed={setCollapsed} />
        <div style={{ flex: 1, padding: "28px 32px", maxWidth: 1180, margin: "0 auto", width: "100%", minWidth: 0 }}>
          {page === "dashboard" && <Dashboard data={data} setPage={setPage} setOpenChapter={setOpenChapter} searchIndex={searchIndex} onNavigate={onNavigate} />}
          {page === "mission" && <MissionPage data={data} updateDailyInput={updateDailyInput} setManualMode={setManualMode} toggleMission={toggleMission} setPage={setPage} setOpenChapter={setOpenChapter} />}
          {page === "physics" && <SubjectPage subjectKey="physics" {...subjectPageProps} />}
          {page === "chemistry" && <SubjectPage subjectKey="chemistry" {...subjectPageProps} />}
          {page === "biology" && <SubjectPage subjectKey="biology" {...subjectPageProps} />}
          {page === "revision" && <RevisionPage data={data} />}
          {page === "tests" && <TestsPage data={data} addOrUpdateTest={addOrUpdateTest} removeTest={removeTest} />}
          {page === "resources" && <ResourceLibraryPage data={data} searchIndex={searchIndex} onNavigate={onNavigate} />}
          {page === "analytics" && <AnalyticsPage data={data} />}
          {page === "settings" && <SettingsPage data={data} updateSettings={updateSettings} updateWeights={updateWeights} updateSubjectRate={updateSubjectRate} updateGlobalMinPerQ={updateGlobalMinPerQ} onReset={onReset} onExport={onExport} onImport={onImport} />}
        </div>
      </div>

      {/* ---- Custom confirmation & notice modals ---- */}
      {modal?.kind === "confirm-reset" && (
        <Modal onClose={() => setModal(null)}>
          <h3 className="font-display" style={{ marginTop: 0, color: "#F2665A" }}>Reset all progress?</h3>
          <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 18 }}>
            This will permanently clear every resource, test, and session log. Your theme and accent color will be kept.
          </p>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
            <button style={{ ...primaryBtn, background: "#F2665A", color: "#fff" }} onClick={() => {
              updateData((prev) => ({ ...defaultData(), settings: prev.settings }));
              setModal(null);
            }}>Reset Everything</button>
          </div>
        </Modal>
      )}

      {modal?.kind === "notice" && (
        <Modal onClose={() => setModal(null)}>
          <h3 className="font-display" style={{ marginTop: 0 }}>{modal.title}</h3>
          <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginBottom: 18 }}>{modal.message}</p>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button style={primaryBtn} onClick={() => setModal(null)}>OK</button>
          </div>
        </Modal>
      )}

      {/* ---- Session flow modals ---- */}
      {modal?.kind === "add" && (
        <Modal onClose={() => setModal(null)}>
          <h3 className="font-display" style={{ marginTop: 0 }}>Add Resource</h3>
          <label style={lbl}>Resource name</label>
          <input autoFocus value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} placeholder="e.g. NCERT, Allen Exercise 1" style={inputStyle} />
          <label style={lbl}>Type</label>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {["theory", "question"].map((t) => (
              <button key={t} onClick={() => setModal({ ...modal, type: t })} style={{ ...ghostBtn, flex: 1, background: modal.type === t ? "var(--accent)" : "var(--surface-2)", color: modal.type === t ? "#0A0A0E" : "var(--text)" }}>
                {t === "theory" ? "Theory / Revision" : "Question-based"}
              </button>
            ))}
          </div>
          {modal.type === "theory" && (
            <>
              <label style={lbl}>Category</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                {["theory", "revision"].map((c) => (
                  <button key={c} onClick={() => setModal({ ...modal, category: c })} style={{ ...ghostBtn, flex: 1, background: modal.category === c ? "var(--accent)" : "var(--surface-2)", color: modal.category === c ? "#0A0A0E" : "var(--text)" }}>
                    {c === "theory" ? "Main Study" : "Revision / Notes"}
                  </button>
                ))}
              </div>
            </>
          )}
          <label style={lbl}>Priority</label>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {PRIORITY_ORDER.map((p) => (
              <button key={p} onClick={() => setModal({ ...modal, priority: p })} style={{ ...ghostBtn, flex: 1, padding: "8px 6px", fontSize: 12, background: modal.priority === p ? PRIORITY_COLOR[p] : "var(--surface-2)", color: modal.priority === p ? "#0A0A0E" : "var(--text)", border: "none" }}>
                {PRIORITY_LABEL[p]}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 10 }}>
            <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
            <button style={primaryBtn} disabled={!modal.name.trim()} onClick={() => { addResource(modal.subjectKey, modal.chapterId, { name: modal.name.trim(), type: modal.type, category: modal.category, priority: modal.priority }); setModal(null); }}>Add</button>
          </div>
        </Modal>
      )}

      {modal?.kind === "q-total" && (
        <Modal onClose={() => setModal(null)}>
          <h3 className="font-display" style={{ marginTop: 0 }}>How many total questions does this resource contain?</h3>
          <div style={{ display: "flex", justifyContent: "center", padding: "14px 0" }}>
            <NumberStepper value={modal.total} onChange={(v) => setModal({ ...modal, total: v })} min={1} step={5} />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
            <button style={primaryBtn} onClick={() => {
              updateData((prev) => { const next = JSON.parse(JSON.stringify(prev)); const ch = getChapter(next, modal.subjectKey, modal.chapterId); const r = ch.resources.find((r) => r.id === modal.resourceId); r.totalQuestions = modal.total; return next; });
              setModal({ kind: "q-count", subjectKey: modal.subjectKey, chapterId: modal.chapterId, resourceId: modal.resourceId, count: Math.min(20, modal.total) });
            }}>Save & Continue</button>
          </div>
        </Modal>
      )}

      {modal?.kind === "q-count" && (() => {
        const r = currentResource(); if (!r) return null;
        const subj = data.subjects[modal.subjectKey];
        const rate = r.minPerQ ?? subj.minPerQ ?? data.globalMinPerQ;
        const remaining = r.totalQuestions - r.completedQuestions;
        const estMin = modal.count * rate;
        return (
          <Modal onClose={() => setModal(null)}>
            <h3 className="font-display" style={{ marginTop: 0 }}>{r.name}</h3>
            <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 10 }}>Remaining: {remaining} of {r.totalQuestions}</div>
            <label style={lbl}>How many questions do you want to solve this session?</label>
            <div style={{ display: "flex", justifyContent: "center", padding: "10px 0" }}>
              <NumberStepper value={modal.count} onChange={(v) => setModal({ ...modal, count: v })} min={1} max={Math.max(1, remaining)} step={5} />
            </div>
            <div className="glass" style={{ borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 12 }}>Estimated time: <strong>{fmtMin(estMin)}</strong> ({rate} min/question)</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
              <button style={primaryBtn} disabled={remaining <= 0} onClick={() => setModal({ ...modal, kind: "q-inprogress", estMin, startedAt: Date.now() })}>Start Session</button>
            </div>
          </Modal>
        );
      })()}

      {modal?.kind === "q-inprogress" && (() => {
        const r = currentResource(); if (!r) return null;
        return (
          <Modal onClose={() => setModal(null)}>
            <h3 className="font-display" style={{ marginTop: 0 }}>Session in progress</h3>
            <p style={{ color: "var(--text-dim)", fontSize: 14 }}>Solving {modal.count} questions from {r.name}. Estimated {fmtMin(modal.estMin)}.</p>
            <LiveSessionTimer startedAt={modal.startedAt} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
              <button style={primaryBtn} onClick={() => {
                const elapsedMin = modal.startedAt ? Math.max(1, Math.round((Date.now() - modal.startedAt) / 60000)) : Math.round(modal.estMin);
                setModal({ ...modal, kind: "q-finish", actualMin: elapsedMin });
              }}>Finish Session</button>
            </div>
          </Modal>
        );
      })()}

      {modal?.kind === "q-finish" && (() => {
        const r = currentResource(); if (!r) return null;
        return (
          <Modal onClose={() => setModal(null)}>
            <h3 className="font-display" style={{ marginTop: 0 }}>Finish Session</h3>
            <label style={lbl}>Actual time taken (minutes)</label>
            <div style={{ display: "flex", justifyContent: "center", padding: "10px 0" }}>
              <NumberStepper value={modal.actualMin} onChange={(v) => setModal({ ...modal, actualMin: v })} min={1} step={1} />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
              <button style={primaryBtn} onClick={() => { finishQuestionSession(modal.subjectKey, modal.chapterId, modal.resourceId, { count: modal.count, estMin: modal.estMin, actualMin: modal.actualMin }); setModal(null); }}>Save Session</button>
            </div>
          </Modal>
        );
      })()}

      {modal?.kind === "t-target" && (() => {
        const r = currentResource(); if (!r) return null;
        const subj = data.subjects[modal.subjectKey];
        const rate = r.minPerPct ?? subj.minPerPct;
        const work = modal.target - r.studyProgress; const estMin = work * rate;
        return (
          <Modal onClose={() => setModal(null)}>
            <h3 className="font-display" style={{ marginTop: 0 }}>{r.name}</h3>
            <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 10 }}>Current progress: {Math.round(r.studyProgress)}%</div>
            <label style={lbl}>How much more do you plan to complete today? (target %)</label>
            <input type="range" min={r.studyProgress} max={100} value={modal.target} onChange={(e) => setModal({ ...modal, target: Number(e.target.value) })} style={{ width: "100%" }} />
            <div className="font-mono" style={{ textAlign: "center", fontWeight: 700, fontSize: 18, margin: "6px 0 12px" }}>{modal.target}%</div>
            <div className="glass" style={{ borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 12 }}>Work: {Math.max(0, work).toFixed(0)}% · Estimated time: <strong>{fmtMin(Math.max(0, estMin))}</strong> ({rate} min/%)</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
              <button style={primaryBtn} disabled={modal.target <= r.studyProgress} onClick={() => setModal({ ...modal, kind: "t-inprogress", estMin, startedAt: Date.now() })}>Start Session</button>
            </div>
          </Modal>
        );
      })()}

      {modal?.kind === "t-inprogress" && (() => {
        const r = currentResource(); if (!r) return null;
        return (
          <Modal onClose={() => setModal(null)}>
            <h3 className="font-display" style={{ marginTop: 0 }}>Session in progress</h3>
            <p style={{ color: "var(--text-dim)", fontSize: 14 }}>Reading {r.name} to {modal.target}%. Estimated {fmtMin(modal.estMin)}.</p>
            <LiveSessionTimer startedAt={modal.startedAt} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
              <button style={primaryBtn} onClick={() => {
                const elapsedMin = modal.startedAt ? Math.max(1, Math.round((Date.now() - modal.startedAt) / 60000)) : Math.round(modal.estMin);
                setModal({ ...modal, kind: "t-finish", actualMin: elapsedMin, confidence: r.confidence });
              }}>Finish Session</button>
            </div>
          </Modal>
        );
      })()}

      {modal?.kind === "t-finish" && (() => {
        const r = currentResource(); if (!r) return null;
        return (
          <Modal onClose={() => setModal(null)}>
            <h3 className="font-display" style={{ marginTop: 0 }}>Finish Session</h3>
            <label style={lbl}>Actual time taken (minutes)</label>
            <div style={{ display: "flex", justifyContent: "center", padding: "6px 0 14px" }}>
              <NumberStepper value={modal.actualMin} onChange={(v) => setModal({ ...modal, actualMin: v })} min={1} step={1} />
            </div>
            <label style={lbl}>How confident do you currently feel with this resource?</label>
            <input type="range" min={0} max={100} value={modal.confidence} onChange={(e) => setModal({ ...modal, confidence: Number(e.target.value) })} style={{ width: "100%" }} />
            <div className="font-mono" style={{ textAlign: "center", fontWeight: 700, fontSize: 18, margin: "6px 0 14px", color: "#E8618C" }}>{modal.confidence}%</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={ghostBtn} onClick={() => setModal(null)}>Cancel</button>
              <button style={primaryBtn} onClick={() => {
                finishTheorySession(modal.subjectKey, modal.chapterId, modal.resourceId, { prevPct: r.studyProgress, targetPct: modal.target, confidence: modal.confidence, estMin: modal.estMin, actualMin: modal.actualMin });
                setModal(null);
              }}>Save Session</button>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}