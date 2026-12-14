import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

const putMock = vi.fn();
const postMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    PUT: (...args: unknown[]) => putMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
  },
}));

import Screen from "./Admin";

describe("Admin console screen", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    putMock.mockReset();
    postMock.mockReset();
  });

  it("[AC-005] assigning a new role calls the admin endpoint and reflects it on the next action", async () => {
    putMock.mockResolvedValue({
      data: { id: "u-3", email: "aisha.rahman@nordkraft.example", role: "admin" },
      error: undefined,
      response: { status: 200 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    await user.selectOptions(screen.getByLabelText("Role for Aisha Rahman"), "admin");

    await user.click(screen.getByRole("button", { name: "Apply the role" }));

    await waitFor(() =>
      expect(putMock).toHaveBeenCalledWith(
        "/admin/users/{id}/role",
        expect.objectContaining({
          params: { path: { id: "u-3" } },
          body: { role: "admin" },
        }),
      ),
    );

    const status = screen.getByRole("status");
    await waitFor(() =>
      expect(status).toHaveTextContent(
        "Aisha Rahman is now an admin. The new role applies on their next action or sign-in.",
      ),
    );
  });

  it("[AC-006] a role change refused as admin-only tells the caller they lack permission", async () => {
    putMock.mockResolvedValue({
      data: undefined,
      error: { detail: "forbidden" },
      response: { status: 403 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    await user.selectOptions(screen.getByLabelText("Role for Mei-Ling Chen"), "admin");
    await user.click(screen.getByRole("button", { name: "Apply the role" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("You do not have permission to perform this action.");
  });

  it("[AC-007] deactivating a user calls the admin endpoint and reports their sessions ended", async () => {
    postMock.mockResolvedValue({
      data: { id: "u-5", email: "meiling.chen@nordkraft.example", active: false },
      error: undefined,
      response: { status: 200 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    const row = screen.getByText("Mei-Ling Chen").closest("tr") as HTMLElement;
    await user.click(
      Array.from(row.querySelectorAll("button")).find((b) => b.textContent === "Deactivate")!,
    );
    await user.click(screen.getByRole("button", { name: "Deactivate the account" }));

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith(
        "/admin/users/{id}/deactivate",
        expect.objectContaining({ params: { path: { id: "u-5" } } }),
      ),
    );

    const status = screen.getByRole("status");
    await waitFor(() =>
      expect(status).toHaveTextContent(
        "Mei-Ling Chen was deactivated. Their sessions have ended and they can no longer open any space.",
      ),
    );
  });

  it("[AC-007] a deactivation refused as admin-only tells the caller they lack permission", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { detail: "forbidden" },
      response: { status: 403 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    const row = screen.getByText("Mei-Ling Chen").closest("tr") as HTMLElement;
    await user.click(
      Array.from(row.querySelectorAll("button")).find((b) => b.textContent === "Deactivate")!,
    );
    await user.click(screen.getByRole("button", { name: "Deactivate the account" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("You do not have permission to perform this action.");
  });
});
