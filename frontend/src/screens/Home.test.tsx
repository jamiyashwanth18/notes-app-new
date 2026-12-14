import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

const getMock = vi.fn();
const postMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
  },
}));

const clearSessionTokenMock = vi.fn();
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    clearSessionToken: (...args: unknown[]) => clearSessionTokenMock(...args),
  };
});

import Screen from "./Home";

describe("Home screen", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
    postMock.mockReset();
    clearSessionTokenMock.mockReset();
    getMock.mockResolvedValue({
      data: { id: "u-1", email: "johanna.reuter@nordgrid.example", role: "member" },
      error: undefined,
      response: { status: 200 },
    });
    postMock.mockResolvedValue({ data: {}, error: undefined, response: { status: 200 } });
  });

  it("[AC-003] signing out revokes the session, clears the local token and returns to sign in", async () => {
    const user = userEvent.setup();
    render(<Screen />);

    await user.click(screen.getByRole("button", { name: /^sign out$/i }));
    await user.click(screen.getByRole("button", { name: /sign out now/i }));

    await waitFor(() => expect(postMock).toHaveBeenCalledWith("/auth/logout"));
    expect(clearSessionTokenMock).toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith("sign-in");
  });

  it("[AC-003] the local session still ends and the user returns to sign in even if the logout call fails", async () => {
    postMock.mockRejectedValue(new Error("network down"));
    const user = userEvent.setup();
    render(<Screen />);

    await user.click(screen.getByRole("button", { name: /^sign out$/i }));
    await user.click(screen.getByRole("button", { name: /sign out now/i }));

    await waitFor(() => expect(clearSessionTokenMock).toHaveBeenCalled());
    expect(navigateMock).toHaveBeenCalledWith("sign-in");
  });

  it("[AC-004] an expired session found on load clears the local token and redirects to sign in", async () => {
    getMock.mockResolvedValue({
      data: undefined,
      error: { detail: "Sign in first." },
      response: { status: 401 },
    });

    render(<Screen />);

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith("sign-in"));
    expect(clearSessionTokenMock).toHaveBeenCalled();
    expect(getMock).toHaveBeenCalledWith("/me");
  });

  it("[AC-004] a live session does not redirect away from Home", async () => {
    render(<Screen />);

    await waitFor(() => expect(getMock).toHaveBeenCalledWith("/me"));
    expect(navigateMock).not.toHaveBeenCalled();
    expect(clearSessionTokenMock).not.toHaveBeenCalled();
  });

  it("[AC-008] creating a space with a name calls the API, makes the caller its owner and lists it", async () => {
    getMock.mockImplementation(async (path: string) => {
      if (path === "/spaces") {
        return { data: { spaces: [] }, error: undefined, response: { status: 200 } };
      }
      return {
        data: { id: "u-1", email: "johanna.reuter@nordgrid.example", role: "member" },
        error: undefined,
        response: { status: 200 },
      };
    });
    postMock.mockImplementation(async (path: string, options: { body: { name: string } }) => {
      if (path === "/spaces") {
        return {
          data: { id: "space-u-1", name: options.body.name, role: "owner" },
          error: undefined,
          response: { status: 201 },
        };
      }
      return { data: {}, error: undefined, response: { status: 200 } };
    });

    const user = userEvent.setup();
    render(<Screen />);

    await user.click(screen.getByRole("button", { name: /new space/i }));
    await user.type(screen.getByLabelText(/space name/i), "Lindholmen upgrade programme");
    await user.click(screen.getByRole("button", { name: /create space/i }));

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith("/spaces", {
        body: { name: "Lindholmen upgrade programme" },
      }),
    );
    expect(
      await screen.findByText(/Lindholmen upgrade programme.*created\. You are its owner/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Lindholmen upgrade programme")).toBeInTheDocument();
  });

  it("[AC-009] submitting the create-space form with no name does not create a space and prompts for one", async () => {
    const user = userEvent.setup();
    render(<Screen />);

    await user.click(screen.getByRole("button", { name: /new space/i }));
    await user.click(screen.getByRole("button", { name: /create space/i }));

    expect(await screen.findByText(/enter space name/i)).toBeInTheDocument();
    expect(postMock).not.toHaveBeenCalledWith("/spaces", expect.anything());
  });
});
