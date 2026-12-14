import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

const postMock = vi.fn();
const deleteMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    POST: (...args: unknown[]) => postMock(...args),
    DELETE: (...args: unknown[]) => deleteMock(...args),
  },
}));

import Screen from "./Space";

async function openMembersTab() {
  const user = userEvent.setup();
  render(<Screen />);
  await user.click(screen.getByRole("button", { name: "Members" }));
  return user;
}

describe("Space screen member management", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    postMock.mockReset();
    deleteMock.mockReset();
  });

  it("[AC-010] adding an authorised user calls the add-member endpoint and lists them as a member", async () => {
    postMock.mockResolvedValue({
      data: {
        spaceId: "spc-grid",
        userId: "usr-482f1c",
        email: "priya.okafor@northgrid.co",
        role: "member",
      },
      error: undefined,
      response: { status: 201 },
    });

    const user = await openMembersTab();

    await user.type(screen.getByLabelText(/User ID/), "usr-482f1c");
    await user.click(screen.getByRole("button", { name: "Add to space" }));

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith(
        "/spaces/{id}/members",
        expect.objectContaining({
          params: { path: { id: "spc-grid" } },
          body: { userId: "usr-482f1c" },
        }),
      ),
    );

    expect(
      await screen.findByText("priya.okafor@northgrid.co can now open this space."),
    ).toBeInTheDocument();
    expect(screen.getByText("priya.okafor@northgrid.co")).toBeInTheDocument();
  });

  it("[AC-010] a user already a member is refused and none is added", async () => {
    postMock.mockResolvedValue({
      data: undefined,
      error: { detail: "already a member" },
      response: { status: 409 },
    });

    const user = await openMembersTab();

    await user.type(screen.getByLabelText(/User ID/), "usr-existing");
    await user.click(screen.getByRole("button", { name: "Add to space" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("That person is already a member of this space.");
  });

  it("[AC-011] removing a member calls the remove-member endpoint, drops them from the list and confirms it", async () => {
    deleteMock.mockResolvedValue({
      data: { spaceId: "spc-grid", userId: "m-2", removed: true },
      error: undefined,
      response: { status: 200 },
    });

    const user = await openMembersTab();

    await user.click(screen.getByRole("button", { name: "Remove Tomas Brauer" }));
    await user.click(screen.getByRole("button", { name: "Remove member" }));

    await waitFor(() =>
      expect(deleteMock).toHaveBeenCalledWith(
        "/spaces/{id}/members/{user_id}",
        expect.objectContaining({ params: { path: { id: "spc-grid", user_id: "m-2" } } }),
      ),
    );

    expect(
      await screen.findByText("Tomas Brauer removed from Grid Operations."),
    ).toBeInTheDocument();
    expect(screen.queryByText("tomas.brauer@northgrid.co")).not.toBeInTheDocument();
  });

  it("[AC-011] a removal refused as owner-only keeps the member and reports it", async () => {
    deleteMock.mockResolvedValue({
      data: undefined,
      error: { detail: "forbidden" },
      response: { status: 403 },
    });

    const user = await openMembersTab();

    await user.click(screen.getByRole("button", { name: "Remove Tomas Brauer" }));
    await user.click(screen.getByRole("button", { name: "Remove member" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Only this space's owner can remove members.");
    expect(screen.getByText("tomas.brauer@northgrid.co")).toBeInTheDocument();
  });
});
