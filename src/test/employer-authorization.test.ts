import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({
  role: "employer",
  status: "pending",
  tables: {} as Record<string, unknown>,
  rpc: vi.fn(),
  writes: vi.fn(),
}));
function query(table: string) {
  const q: Record<string, any> = {};
  for (const method of ["select", "eq", "in", "or", "order", "range"]) q[method] = () => q;
  q["maybeSingle"] = async () => ({
    data:
      table === "employer_verifications"
        ? { verification_status: state.status }
        : (state.tables[table] ?? null),
    error: null,
  });
  q["single"] = q["maybeSingle"];
  q["then"] = (resolve: (r: unknown) => unknown) =>
    Promise.resolve({ data: state.tables[table] ?? [], error: null }).then(resolve);
  q["update"] = state.writes;
  q["upsert"] = state.writes;
  return q;
}
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validator: (d: unknown) => unknown = (d) => d;
    const builder = {
      middleware: () => builder,
      inputValidator: (v: (d: unknown) => unknown) => {
        validator = v;
        return builder;
      },
      handler: (h: (a: unknown) => unknown) => (args: { data?: unknown; context: unknown }) =>
        h({ ...args, data: validator(args.data) }),
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: (table: string) => query(table), rpc: state.rpc },
}));
import {
  saveEmployerProject,
  publishEmployerProject,
  reviewOrganization,
  discoverTalent,
  listOrganizationsAdmin,
} from "@/lib/employer.functions";
import { addOrganizationNote, getOrganizationAdmin } from "@/lib/admin-organizations.functions";
import { requestWorkerPayment } from "@/lib/review.functions";
const context = {
  userId: "11111111-1111-4111-8111-111111111111",
  supabase: {
    rpc: async (_name: string, args: { _role: string }) => ({
      data: state.role === args._role,
      error: null,
    }),
    from: (table: string) => query(table),
  },
};
// Invoke handlers directly with a validated authenticated context; production middleware owns session verification.
const invoke = (fn: unknown, data: unknown) =>
  (fn as (args: { data: unknown; context: typeof context }) => Promise<unknown>)({ data, context });
const draft = {
  id: null,
  title: "AI evaluation",
  description: "Compare useful AI responses",
  work_category: "AI evaluation",
  required_credential_slug: "",
  required_skills: [],
  required_language: "",
  assignment_capacity: 1,
  task_instructions: "Evaluate each response carefully.",
  payment_sats: 50000,
  estimated_time: "1 hour",
  submission_deadline: "",
  is_demo: true,
  tasks: [
    { title: "Task one", user_prompt: "Write a note", response_a: "Hello", response_b: "Hi" },
  ],
};
beforeEach(() => {
  state.role = "employer";
  state.status = "pending";
  state.tables = {};
  state.rpc
    .mockReset()
    .mockResolvedValue({ data: "22222222-2222-4222-8222-222222222222", error: null });
  state.writes.mockReset();
});
describe("employer endpoint authorization", () => {
  it("allows pending employers to save drafts only under their own identity", async () => {
    await invoke(saveEmployerProject, draft);
    expect(state.rpc).toHaveBeenCalledWith(
      "save_employer_project",
      expect.objectContaining({
        _employer: context.userId,
        _project: expect.objectContaining({ payment_sats: 50000 }),
      }),
    );
  });
  it("blocks a worker from creating employer projects", async () => {
    state.role = "worker";
    await expect(invoke(saveEmployerProject, draft)).rejects.toThrow("Employer access");
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("blocks publishing without DCF approval before privileged writes", async () => {
    await expect(invoke(publishEmployerProject, { id: "project" })).rejects.toThrow(
      "DCF organization approval",
    );
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("blocks pending organizations from browsing workers", async () => {
    await expect(invoke(discoverTalent, { projectId: "project" })).rejects.toThrow(
      "DCF organization approval",
    );
  });
  it("blocks employers from approving their own organization", async () => {
    await expect(
      invoke(reviewOrganization, { employerId: context.userId, status: "verified", expectedStatus: "pending", feedback: "" }),
    ).rejects.toThrow("Admin access");
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it.each(["worker", "employer"])("blocks %s from organization directory and private history", async (role) => {
    state.role = role;
    await expect(invoke(listOrganizationsAdmin, undefined)).rejects.toThrow("Admin access");
    await expect(invoke(getOrganizationAdmin, { employerId: context.userId })).rejects.toThrow("Admin access");
    await expect(invoke(addOrganizationNote, { employerId: context.userId, note: "Private DCF note" })).rejects.toThrow("Admin access");
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it("records admin suspension, private notes and expected prior status in one transaction", async () => {
    state.role = "admin";
    await invoke(reviewOrganization, { employerId: context.userId, status: "suspended", expectedStatus: "verified", feedback: "Additional DCF review required", internalNote: "Private supporting findings" });
    expect(state.rpc).toHaveBeenCalledWith("admin_review_organization", {
      _admin: context.userId, _employer: context.userId, _status: "suspended", _expected_status: "verified", _feedback: "Additional DCF review required", _internal_note: "Private supporting findings",
    });
    expect(state.writes).not.toHaveBeenCalled();
  });
  it("adds a private note under the authenticated administrator identity", async () => {
    state.role = "admin";
    await invoke(addOrganizationNote, { employerId: context.userId, note: "Private DCF finding" });
    expect(state.rpc).toHaveBeenCalledWith("add_organization_review_note", { _admin: context.userId, _employer: context.userId, _note: "Private DCF finding" });
  });
  it.each(["suspended", "revoked", "rejected"])("blocks %s employers from new publishing and talent engagement", async (status) => {
    state.status = status;
    await expect(invoke(publishEmployerProject, { id: "project" })).rejects.toThrow("DCF organization approval");
    await expect(invoke(discoverTalent, { projectId: "project" })).rejects.toThrow("DCF organization approval");
    expect(state.rpc).not.toHaveBeenCalled();
    expect(state.writes).not.toHaveBeenCalled();
  });
  it("never marks a payment processing or paid when Lightning is not connected", async () => {
    state.status = "verified";
    state.tables = {
      opportunities: [{ id: "project" }],
      project_assignments: {
        id: "assignment",
        status: "approved",
        worker_id: "worker",
        opportunity_id: "project",
        agreed_payment_sats: 50000,
        reviewed_by: context.userId,
      },
      project_payments: { payment_status: "ready", amount_sats: 50000 },
      worker_payout_settings: { worker_id: "worker" },
    };
    expect(await invoke(requestWorkerPayment, { assignmentId: "assignment" })).toEqual(
      expect.objectContaining({ status: "not_connected" }),
    );
    expect(state.rpc).not.toHaveBeenCalled();
    expect(state.writes).not.toHaveBeenCalled();
  });
  it("rejects payments for another employer's assignment", async () => {
    state.status = "verified";
    state.tables = {
      opportunities: [{ id: "own-project" }],
      project_assignments: {
        id: "assignment",
        status: "approved",
        opportunity_id: "other-project",
      },
    };
    await expect(invoke(requestWorkerPayment, { assignmentId: "assignment" })).rejects.toThrow(
      "Submission not found",
    );
    expect(state.rpc).not.toHaveBeenCalled();
  });
});
