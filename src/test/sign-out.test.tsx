import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  signOut: vi.fn(), navigate: vi.fn(), cancelQueries: vi.fn(), clear: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => state.navigate }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ cancelQueries: state.cancelQueries, clear: state.clear }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signOut: state.signOut } } }));
import { SignOutButton } from "@/components/sign-out-button";

beforeEach(() => {
  vi.resetAllMocks();
  state.cancelQueries.mockResolvedValue(undefined);
  state.navigate.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("workspace sign out", () => {
  it("ends the session, cancels private reads, clears cached account data and returns to sign in", async () => {
    state.signOut.mockResolvedValue({ error: null });
    render(<SignOutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(state.navigate).toHaveBeenCalledWith({ to: "/auth", replace: true }));
    expect(state.signOut).toHaveBeenCalledOnce();
    expect(state.cancelQueries).toHaveBeenCalledOnce();
    expect(state.clear).toHaveBeenCalledTimes(2);
    const cancelled = state.cancelQueries.mock.invocationCallOrder[0];
    const cleared = state.clear.mock.invocationCallOrder[0];
    const signedOut = state.signOut.mock.invocationCallOrder[0];
    expect(cancelled).toBeLessThan(cleared ?? 0);
    expect(cleared).toBeLessThan(signedOut ?? 0);
  });

  it("allows retry without redirecting when sign out fails", async () => {
    state.signOut.mockResolvedValueOnce({ error: new Error("Connection unavailable") }).mockResolvedValueOnce({ error: null });
    render(<SignOutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeVisible());
    expect(state.navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(state.navigate).toHaveBeenCalledOnce());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("prevents duplicate sign out requests while one is pending", async () => {
    state.signOut.mockReturnValue(new Promise(() => {}));
    render(<SignOutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(state.signOut).toHaveBeenCalledOnce());
    const pending = screen.getByRole("button", { name: "Signing out…" });
    expect(pending).toBeDisabled();
    fireEvent.click(pending);
    expect(state.signOut).toHaveBeenCalledOnce();
  });
});