export function currentTrainingModule<T extends { id: string; position: number }>(modules: T[], progress: { id: string; complete: boolean }[]) {
  return [...modules].sort((a,b) => a.position - b.position).find(module => !progress.find(item => item.id === module.id)?.complete) ?? null;
}
