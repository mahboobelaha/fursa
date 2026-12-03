import { queryOptions } from "@tanstack/react-query";
import { getDemoAcademy } from "./demo.functions";
export const demoAcademyQuery = queryOptions({ queryKey: ["worker", "demo-academy"], queryFn: () => getDemoAcademy() });