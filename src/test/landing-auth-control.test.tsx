import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Landing from "@/pages/Landing";

const { authState, signOut } = vi.hoisted(() => ({
  authState: { user: null as { id: string } | null },
  signOut: vi.fn(),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: authState.user, signOut, loading: false }),
}));

vi.mock("@/lib/router-compat", () => ({
  Link: ({ to, children, ...props }: ComponentProps<"a"> & { to: string }) => (
    <a href={to} {...props}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("@/components/AuthModal", () => ({ AuthModal: () => null }));
vi.mock("@/components/SEO", () => ({ SEO: () => null }));
vi.mock("@/components/ScrollCue", () => ({ ScrollCue: () => null }));
vi.mock("@/components/ProductHuntBadge", () => ({ ProductHuntBadge: () => null }));
vi.mock("@/components/DemoVideoPreview", () => ({ DemoVideoPreview: () => null }));
vi.mock("@/components/LegalFooterNotice", () => ({ LegalFooterNotice: () => null }));
vi.mock("@/components/Logo", () => ({ Logo: () => <div>Zero Hero</div> }));

vi.stubGlobal("IntersectionObserver", class {
  observe() {}
  unobserve() {}
  disconnect() {}
});

describe("Landing authentication control", () => {
  beforeEach(() => {
    authState.user = null;
    signOut.mockReset();
    signOut.mockResolvedValue({ error: null });
  });

  afterEach(cleanup);

  it("offers Sign In to signed-out visitors", () => {
    render(<Landing />);
    const nav = within(screen.getByRole("navigation", { name: "Main" }));

    expect(nav.getByRole("button", { name: "Sign In" })).toBeVisible();
    expect(nav.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
  });

  it("lets a signed-in user sign out from the header", () => {
    authState.user = { id: "landing-user" };
    render(<Landing />);
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    const button = nav.getByRole("button", { name: "Sign out" });

    fireEvent.click(button);

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(nav.queryByRole("button", { name: "Sign In" })).not.toBeInTheDocument();
  });
});
