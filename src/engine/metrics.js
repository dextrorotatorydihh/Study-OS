import { SUBJECT_LIST, PRIORITY_WEIGHT, PRIORITY_LABEL, ENERGY_CONFIG } from "../data/syllabus.js";
import { clamp, daysBetween, todayStr } from "../utils/datesAndStorage.js";

export function getMeta(data, subjectKey, chapterId) {
  return data.chapterMeta?.[subjectKey]?.[chapterId] || {
    difficulty: "Medium",
    notes: { observations: "", weakAreas: "" },
    lastRevised: null,
    nextRevision: null,
    revisionHistory: [],
    completed: false,
  };
}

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

  return { theoryPct: studyProgress, revisionPct: revisionProgress, questionPct: questionProgress, confidence, questionsSolved, timeMin, lastUpdated, hasResources: chapter.resources.length > 0 };
}

function chapterMastery(stats, weights) {
  const parts = [];
  if (stats.theoryPct != null) parts.push([stats.theoryPct, weights.theory]);
  if (stats.questionPct != null) parts.push([stats.questionPct, weights.question]);
  if (stats.revisionPct != null) parts.push([stats.revisionPct, weights.revision]);
  const totalW = parts.reduce((s, [, w]) => s + w, 0);
  return totalW ? parts.reduce((s, [v, w]) => s + v * w, 0) / totalW : null;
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
  (Array.isArray(test?.chapters) ? test.chapters : []).forEach(({ subjectKey, chapterId }) => {
    const chapter = data.subjects[subjectKey]?.chapters.find((c) => c.id === chapterId);
    if (!chapter) return;
    const stats = chapterStats(chapter, data.sessionHistory);
    const mastery = stats.hasResources ? chapterMastery(stats, data.weights) : 0;
    const mandatory = chapterMandatoryPct(chapter);
    const conf = stats.confidence;
    const score = (mastery ?? 0) * 0.4 + (conf ?? 0) * 0.3 + (mandatory ?? mastery ?? 0) * 0.3;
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
      if (!map[key] || days < map[key].days || (days === map[key].days && (t.priority === "Critical" || (t.priority === "High" && map[key].priority !== "Critical")))) {
        map[key] = { days, name: t.name, priority: t.priority || "Normal" };
      }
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
    restrictSet = new Set((nearest.chapters || []).map((c) => `${c.subjectKey}:${c.chapterId}`));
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

        const testPriorityMultiplier = testInfo?.priority === "Critical" ? 1.25 : testInfo?.priority === "High" ? 1.1 : 1;
        let score = (PRIORITY_WEIGHT[priority] || 1) * urgency.mult * testPriorityMultiplier * (lowConf ? 1.3 : 1);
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
    const testChapters = (nearest.chapters || []).map(({ subjectKey, chapterId }) => data.subjects[subjectKey]?.chapters.find((c) => c.id === chapterId)).filter(Boolean);
    const lowMastery = testChapters.filter((c) => (chapterMastery(chapterStats(c, data.sessionHistory), data.weights) ?? 0) < 70);
    if (nearest.days <= 7 && lowMastery.length) warnings.push({ id: "mast", text: `${lowMastery.length} chapter(s) for "${nearest.name}" (in ${nearest.days}d) are below 70% mastery.` });
  }
  const overdue = [];
  SUBJECT_LIST.forEach((s) => data.subjects[s.key].chapters.forEach((c) => { const meta = getMeta(data, s.key, c.id); if (meta.nextRevision && daysBetween(meta.nextRevision) < 0) overdue.push(c); }));
  if (overdue.length) warnings.push({ id: "rev", text: `${overdue.length} chapter${overdue.length > 1 ? "s" : ""} overdue for revision.` });

  return { mode, manual, energy: energyKey, tasks, warnings, restrictPhase };
}

export {
  chapterStats,
  chapterMastery,
  chapterMandatoryPct,
  chapterStatus,
  subjectOverall,
  nearestTest,
  testStatusLabel,
  preparedness,
  buildResourceLibrary,
  testUrgency,
  buildChapterTestMap,
  determineMode,
  generatePlan,
};
