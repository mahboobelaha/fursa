import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/worker/training/demo")({ component: () => <Outlet /> });