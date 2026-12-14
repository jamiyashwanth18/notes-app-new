import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

const getMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: { GET: (...args: unknown[]) => getMock(...args) },
}));

const setSessionTokenMock = vi.fn();
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    setSessionToken: (...args: unknown[]) => setSessionTokenMock(...args),
  };
});

import Screen from "./SignIn";

function setUrl(search: string) {
  window.history.pushState({}, "", `/sign-in${search}`);
}

describe("Sign in screen", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
    setSessionTokenMock.mockReset();
    setUrl("");
  });

  afterEach(() => {
    setUrl("");
  });

  it("[AC-001] starting sign-in sends the browser to the corporate IdP", async () => {
    const user = userEvent.setup();
    render(<Screen />);

    // jsdom does not implement navigation: replace `window.location` with a stand-in
    // so the real navigation the click triggers is observable instead of throwing.
    const original = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...original, href: "" },
    });

    await user.click(screen.getByTestId("sso-start-btn"));

    expect(window.location.href).toContain("/auth/sso/login");

    Object.defineProperty(window, "location", { configurable: true, value: original });
  });

  it("[AC-001] a successful callback stores the token, loads identity from /me, and reaches home", async () => {
    getMock.mockImplementation((path: string) => {
      if (path === "/auth/sso/callback") {
        return Promise.resolve({ data: { token: "session-token" }, error: undefined });
      }
      if (path === "/me") {
        return Promise.resolve({
          data: { id: "u-1", email: "johanna.reuter@nordgrid.example", role: "member" },
          error: undefined,
        });
      }
      throw new Error(`unexpected path ${path}`);
    });

    setUrl("?code=abc123");
    render(<Screen />);

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith("home"));

    expect(setSessionTokenMock).toHaveBeenCalledWith("session-token");
    expect(getMock).toHaveBeenCalledWith(
      "/auth/sso/callback",
      expect.objectContaining({ params: { query: { code: "abc123", assertion: null } } }),
    );
    expect(getMock).toHaveBeenCalledWith("/me");
  });

  it("[AC-002] a rejected callback shows a clear failure message and creates no session", async () => {
    getMock.mockImplementation((path: string) => {
      if (path === "/auth/sso/callback") {
        return Promise.resolve({ data: undefined, error: { detail: "unauthorized" } });
      }
      throw new Error(`unexpected path ${path}`);
    });

    setUrl("?code=rejected-code");
    render(<Screen />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Sign-in failed: the identity provider rejected the request, or this identity is not authorised. You are not signed in, and no session was created.",
    );

    expect(setSessionTokenMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
    expect(getMock).not.toHaveBeenCalledWith("/me");
  });
});
