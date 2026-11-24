export type ProgressModule = { id: string; position: number; is_available: boolean; lessons: { id: string; position: number }[] };

export function computeProgress(modules: ProgressModule[], completed: Set<string>) {
  const sorted = [...modules].sort((a, b) => a.position - b.position);
  const perModule = sorted.map((m) => {
    const done = m.lessons.filter((l) => completed.has(l.id)).length;
    const pct = m.lessons.length ? Math.round((done / m.lessons.length) * 100) : 0;
    return { id: m.id, position: m.position, done, total: m.lessons.length, pct, complete: m.lessons.length > 0 && done === m.lessons.length };
  });
  const overall = sorted.length ? Math.round(perModule.reduce((s, m) => s + m.pct, 0) / sorted.length) : 0;
  const modulesCompleted = perModule.filter((m) => m.complete).length;
  let nextLessonId: string | null = null;
  let currentModulePosition = sorted[0]?.position ?? 1;
  for (const m of sorted) {
    if (!m.is_available) break;
    const next = [...m.lessons].sort((a, b) => a.position - b.position).find((l) => !completed.has(l.id));
    currentModulePosition = m.position;
    if (next) { nextLessonId = next.id; break; }
  }
  return { perModule, overall, modulesCompleted, modulesRemaining: sorted.length - modulesCompleted, nextLessonId, currentModulePosition };
}
