import { queryOptions } from "@tanstack/react-query";
import { getLesson, getTraining } from "./training.functions";
export const trainingQuery = queryOptions({ queryKey: ["training"], queryFn: () => getTraining() });
export const lessonQuery = (slug: string) => queryOptions({ queryKey: ["training-lesson", slug], queryFn: () => getLesson({ data: { slug } }) });
