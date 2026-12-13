import { COURSE, type CourseChapter } from "../data/course";
import type { ProgressStore } from "../types/progress";
import type { ScenarioIndexEntry } from "../types/scenario";

export interface ChapterProgress {
  chapter: CourseChapter;
  /** 一覧にあるシナリオだけ（消されたものは数えない） */
  scenarios: ScenarioIndexEntry[];
  done: number;
  total: number;
  /** この章で次に取り組むシナリオ（全部終わっていれば undefined） */
  next?: ScenarioIndexEntry;
  /** 終えたシナリオの、ベスト初回正答率の平均（0〜100）。1本も終えていなければ null */
  avgScore: number | null;
}

const isDone = (store: ProgressStore, id: string) => (store.scenarios[id]?.completedCount ?? 0) > 0;

export function chapterProgress(chapter: CourseChapter, index: ScenarioIndexEntry[], store: ProgressStore): ChapterProgress {
  const byId = new Map(index.map((e) => [e.id, e]));
  const scenarios = chapter.scenarioIds.map((id) => byId.get(id)).filter((e): e is ScenarioIndexEntry => !!e);
  const doneList = scenarios.filter((e) => isDone(store, e.id));
  const avgScore = doneList.length ? Math.round(doneList.reduce((n, e) => n + (store.scenarios[e.id]?.bestScore ?? 0), 0) / doneList.length) : null;
  return {
    chapter,
    scenarios,
    done: doneList.length,
    total: scenarios.length,
    next: scenarios.find((e) => !isDone(store, e.id)),
    avgScore,
  };
}

export function courseProgress(index: ScenarioIndexEntry[], store: ProgressStore, course: CourseChapter[] = COURSE) {
  const chapters = course.map((c) => chapterProgress(c, index, store));
  const done = chapters.reduce((n, c) => n + c.done, 0);
  const total = chapters.reduce((n, c) => n + c.total, 0);
  // 次に取り組むのは、まだ終わっていない最初の章の、最初の未完了シナリオ
  const current = chapters.find((c) => c.next);
  return { chapters, done, total, current, completed: total > 0 && done === total };
}

/** コースに入っていないシナリオ（「問題をつくる」で足されたものなど） */
export function scenariosOutsideCourse(index: ScenarioIndexEntry[], course: CourseChapter[] = COURSE): ScenarioIndexEntry[] {
  const inCourse = new Set(course.flatMap((c) => c.scenarioIds));
  return index.filter((e) => !inCourse.has(e.id));
}
