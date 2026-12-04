import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";

const state = vi.hoisted(() => ({
  params: { task: "first", track: "ai-evaluation-specialist", lesson: "first" },
  stage: 0,
  submit: vi.fn(),
  invalidate: vi.fn().mockResolvedValue(undefined),
  fetch: vi.fn(),
  lessonData: null as unknown,
  reverse: false,
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: { component: ComponentType }) => ({ options, useParams: () => state.params }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  notFound: vi.fn(), useNavigate: () => vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => state.submit }));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: state.invalidate, fetchQuery: state.fetch }),
  useSuspenseQuery: (q: { kind: string }) => ({ data: q.kind === "demo" ? [{
    slug: state.params.track, title: "Demo", skills: [], lesson: "Lesson", progress: { stage: state.stage },
    practice: { prompt: "Practice prompt", options: ["A", "B"] },
    assessment: [{ prompt: "First assessment", options: ["A", "B"] }, { prompt: "Second assessment", options: ["A", "B"] }],
  }] : q.kind === "lesson" ? state.lessonData ?? {
    id: state.params.lesson, title: "Lesson", steps: [
      { type: "check", question: "First check", options: ["A", "B"], answer: 0, explain: "Feedback" },
      { type: "check", question: "Second check", options: ["A", "B"], answer: 1, explain: "Feedback" },
    ], tasks: [], siblings: [], position: 1, module: { position: 1 },
  } : {
    id: state.params.task, slug: state.params.task, shownA: "Response one", shownB: "Response two", flipped: false,
    rubric_dimensions: ["accuracy"], difficulty: "easy", instructions: "", user_prompt: state.params.task,
    index: 1, total: 3, nextSlug: "next",
  } }),
}));
vi.mock("@/lib/evaluation-query", () => ({ practiceOverviewQuery: { queryKey: ["practice-overview"] }, practiceTaskQuery: () => ({ kind: "practice" }) }));
vi.mock("@/lib/evaluation.functions", () => ({ submitPracticeEvaluation: vi.fn() }));
vi.mock("@/lib/demo-query", () => ({ demoAcademyQuery: { kind: "demo", queryKey: ["worker", "demo-academy"] } }));
vi.mock("@/lib/demo.functions", () => ({ saveDemoStage: vi.fn() }));
vi.mock("@/lib/shuffle", () => ({ shuffledOrder: (n: number) => { const order = Array.from({ length: n }, (_, i) => i); return state.reverse ? order.reverse() : order; } }));
vi.mock("@/lib/training-query", () => ({ lessonQuery: () => ({ kind: "lesson" }), trainingQuery: {} }));
vi.mock("@/lib/training.functions", () => ({ completeLesson: vi.fn(), submitPractice: vi.fn() }));
import { Route as PracticeRoute } from "../routes/_authenticated/worker.practice.$task";
import { Route as DemoRoute } from "../routes/_authenticated/worker.training.demo.$track";
import { Route as LessonRoute } from "../routes/_authenticated/worker.training.$lesson";

// The router stub keeps the same page mounted while changing parameters, as real navigation does.
const PracticePage = PracticeRoute.options.component as ComponentType;
const DemoPage = DemoRoute.options.component as ComponentType;
const LessonPage = LessonRoute.options.component as ComponentType;
beforeEach(() => { state.params = { task: "first", track: "ai-evaluation-specialist", lesson: "first" }; state.stage = 0; state.lessonData = null; state.reverse = false; state.submit.mockReset(); state.invalidate.mockClear(); state.fetch.mockReset(); });
afterEach(cleanup);

describe("training answer isolation", () => {
  it("requires a fresh response on every subsequent official practice task", async () => {
    state.submit.mockResolvedValue({ preferenceCorrect: true, score: 100, expectedShown: "a", identified: [], missed: [], extra: [], explanation: "Expert feedback" });
    const view = render(<PracticePage />);
    for (const slug of ["first", "second", "third"]) {
      state.params.task = slug;
      view.rerender(<PracticePage />);
      expect(screen.getByRole("textbox")).toHaveValue("");
      expect(screen.getAllByRole("radio").every(input => !(input as HTMLInputElement).checked)).toBe(true);
      expect(screen.getByRole("button", { name: "Submit evaluation" })).toBeDisabled();
      fireEvent.click(screen.getAllByRole("radio")[0] as HTMLElement);
      fireEvent.change(screen.getByRole("textbox"), { target: { value: `A fresh explanation for ${slug}` } });
      fireEvent.click(screen.getByRole("button", { name: "Submit evaluation" }));
      await waitFor(() => expect(screen.queryByRole("button", { name: "Submit evaluation" })).toBeNull());
    }
    expect(state.submit.mock.calls.map(call => call[0].data.taskId)).toEqual(["first", "second", "third"]);
  });
  it("keeps a finished step unlocked on Back and starts each lesson fresh", () => {
    const view = render(<LessonPage />);
    fireEvent.click(screen.getByRole("button", { name: "A" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("button", { name: "Complete lesson" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    // A step already passed stays unlocked when revisited; a new lesson starts locked again.
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
    state.params.lesson = "second";
    view.rerender(<LessonPage />);
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "A" })).toBeEnabled();
  });
  it("celebrates the badge when the last lesson of a module is completed", async () => {
    state.lessonData = { id: "last", title: "Lesson", completed: false, steps: [{ type: "learn", title: "Read", body: "Body" }], tasks: [], siblings: [], position: 4, module: { position: 1 } };
    state.submit.mockResolvedValue({ ok: true });
    state.fetch.mockResolvedValue({ badges: [{ position: 1, title: "Foundations" }] });
    render(<LessonPage />);
    fireEvent.click(screen.getByRole("button", { name: "Complete lesson" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Badge earned");
    expect(dialog).toHaveTextContent("Foundations — Module Badge");
  });
  it("skips the celebration when the module is not finished", async () => {
    state.lessonData = { id: "last", title: "Lesson", completed: false, steps: [{ type: "learn", title: "Read", body: "Body" }], tasks: [], siblings: [], position: 4, module: { position: 1 } };
    state.submit.mockResolvedValue({ ok: true });
    state.fetch.mockResolvedValue({ badges: [] });
    render(<LessonPage />);
    fireEvent.click(screen.getByRole("button", { name: "Complete lesson" }));
    await waitFor(() => expect(state.fetch).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "Complete lesson" })).toBeEnabled());
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  const practiceLesson = () => ({
    id: "practice-lesson", title: "Lesson", steps: [{ type: "practice", task: "t" }], siblings: [], position: 1, module: { position: 1 },
    tasks: [{
      id: "task-1", slug: "t", instructions: "", user_prompt: "Prompt", response_a: "First", response_b: "Second",
      choice_options: [{ value: "a", label: "Response A" }, { value: "b", label: "Response B" }],
      reason_options: [{ value: "relevant", label: "More relevant" }],
      answer: { task_id: "task-1", expected_choice: "b", correct_feedback: "Good evaluation. Response B fits.", incorrect_feedback: "Not quite. Response B is stronger than Response A." },
    }],
  });
  const answerPractice = (choice: string) => {
    fireEvent.click(screen.getByRole("button", { name: choice }));
    fireEvent.click(screen.getByRole("button", { name: "More relevant" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "A clear explanation" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit evaluation" }));
  };
  it("grades a lesson practice task at once and saves the attempt without waiting for it", () => {
    state.lessonData = practiceLesson();
    state.submit.mockReturnValue(new Promise(() => {})); // The save never returns: feedback must not depend on it.
    render(<LessonPage />);
    answerPractice("Response A");
    expect(screen.getByRole("status")).toHaveTextContent("Not quite. Response B is stronger than Response A.");
    expect(screen.getByRole("button", { name: "Complete lesson" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    answerPractice("Response B");
    expect(screen.getByText("Good evaluation.")).toBeInTheDocument();
    expect(state.submit.mock.calls.map(call => call[0].data.choice)).toEqual(["a", "b"]);
  });
  it("swaps which response is shown as A and rewords the feedback to match", () => {
    state.lessonData = practiceLesson();
    state.reverse = true;
    state.submit.mockReturnValue(new Promise(() => {}));
    render(<LessonPage />);
    expect(screen.getByText("AI Response A").parentElement).toHaveTextContent("Second");
    expect(screen.getByText("AI Response B").parentElement).toHaveTextContent("First");
    answerPractice("Response B");
    expect(screen.getByRole("status")).toHaveTextContent("Not quite. Response A is stronger than Response B.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    answerPractice("Response A");
    expect(screen.getByText("Good evaluation.").parentElement).toHaveTextContent("Good evaluation. Response A fits.");
    expect(state.submit.mock.calls.map(call => call[0].data.choice)).toEqual(["a", "b"]);
  });
  it.each(["ai-essentials", "ai-evaluation-specialist"])("keeps %s practice feedback separate and requires both assessment choices", async track => {
    state.params.track = track;
    state.submit.mockImplementation(({ data }: { data: { action: string } }) => Promise.resolve(data.action === "learn" ? { feedback: "Lesson completed.", score: null, passed: false } : data.action === "practice" ? { feedback: "Correct. Expert feedback.", score: null, passed: true } : { feedback: "More practice required.", score: 50, passed: false }));
    render(<DemoPage />);
    fireEvent.click(screen.getByRole("button", { name: "Continue to Practice" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled());
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getAllByRole("radio")[0] as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Continue to Assessment" })).toBeEnabled());
    expect(screen.queryByRole("button", { name: "Submit assessment" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Continue to Assessment" }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getAllByRole("radio").every(input => !(input as HTMLInputElement).checked)).toBe(true);
    fireEvent.click(screen.getAllByRole("radio")[0] as HTMLElement);
    expect(screen.getByRole("button", { name: "Submit assessment" })).toBeDisabled();
    fireEvent.click(screen.getAllByRole("radio")[3] as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Submit assessment" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Retry assessment" })).toBeEnabled());
    expect(state.submit.mock.calls[2]?.[0].data.answers).toEqual([0, 1]);
    fireEvent.click(screen.getByRole("button", { name: "Retry assessment" }));
    expect(screen.getAllByRole("radio").every(input => !(input as HTMLInputElement).checked)).toBe(true);
    expect(screen.getByRole("button", { name: "Submit assessment" })).toBeDisabled();
  });
  it("replays a completed demo with empty inputs instead of auto-completing it", async () => {
    state.stage = 3;
    state.submit.mockResolvedValue({ feedback: "Lesson completed.", score: null, passed: false });
    render(<DemoPage />);
    fireEvent.click(screen.getByRole("button", { name: "Practice again" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to Practice" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled());
    expect(screen.getAllByRole("radio").every(input => !(input as HTMLInputElement).checked)).toBe(true);
  });
});
