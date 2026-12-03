export function gradeDemo(answers: number[], reference: number[]) {
  if (answers.length !== 2 || reference.length !== 2) throw new Error("Answer both assessment questions.");
  const correct = answers.filter((answer, index) => answer === reference[index]).length;
  return { score: correct * 50, passed: correct === 2 };
}

export function demoProgress(stage: number) {
  return Math.round(Math.min(3, Math.max(0, stage)) / 3 * 100);
}