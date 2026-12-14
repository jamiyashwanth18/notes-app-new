import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

const getMock = vi.fn();
const postMock = vi.fn();
const deleteMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
    DELETE: (...args: unknown[]) => deleteMock(...args),
  },
}));

import Screen from "./Space";

// Default: the caller owns "spc-grid" (the space opened on mount) and it has no
// notes yet, matching the member-management tests below which do not care about
// the notes list.
function mockGranted(overrides: { role?: string; notes?: unknown[] } = {}) {
  getMock.mockImplementation((path: string) => {
    if (path === "/spaces/{id}") {
      return Promise.resolve({
        data: { id: "spc-grid", name: "Grid Operations", role: overrides.role ?? "owner" },
        error: undefined,
        response: { status: 200 },
      });
    }
    if (path === "/spaces/{id}/notes") {
      return Promise.resolve({
        data: { notes: overrides.notes ?? [] },
        error: undefined,
        response: { status: 200 },
      });
    }
    return Promise.resolve({
      data: undefined,
      error: { detail: "unexpected" },
      response: { status: 500 },
    });
  });
}

async function openMembersTab() {
  mockGranted();
  const user = userEvent.setup();
  render(<Screen />);
  await screen.findByText("your role owner", { exact: false });
  await user.click(screen.getByRole("button", { name: "Members" }));
  return user;
}

describe("Space screen member management", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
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

describe("Space screen note creation", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
    postMock.mockReset();
    deleteMock.mockReset();
  });

  it("[AC-014] writing a note with a title and rich-text content saves it to the space", async () => {
    mockGranted({ role: "owner", notes: [] });
    postMock.mockResolvedValue({
      data: {
        id: "n-99",
        spaceId: "spc-grid",
        title: "Storm response: 18 Dec briefing",
        content: "# Scope\n- Bay 3\n**urgent**",
        folder: null,
        tags: ["incident"],
      },
      error: undefined,
      response: { status: 201 },
    });

    const user = userEvent.setup();
    render(<Screen />);
    await screen.findByText("your role owner", { exact: false });

    await user.click(screen.getByRole("button", { name: /Write a note/ }));
    await user.type(screen.getByLabelText("Note title"), "Storm response: 18 Dec briefing");
    await user.type(screen.getByLabelText("Tags, separated by commas"), "incident");
    await user.type(screen.getByLabelText("Note"), "# Scope{Enter}- Bay 3{Enter}**urgent**");
    await user.click(screen.getByRole("button", { name: "Save note" }));

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith(
        "/spaces/{id}/notes",
        expect.objectContaining({
          params: { path: { id: "spc-grid" } },
          body: {
            title: "Storm response: 18 Dec briefing",
            content: "# Scope\n- Bay 3\n**urgent**",
            folder: null,
            tags: ["incident"],
          },
        }),
      ),
    );

    expect(await screen.findByText("Note saved to top level of the space.")).toBeInTheDocument();
    expect(screen.getByText("Storm response: 18 Dec briefing")).toBeInTheDocument();
  });

  it("[AC-014] the rich-text toolbar writes a heading, bold text and a bulleted list", async () => {
    mockGranted();
    const user = userEvent.setup();
    render(<Screen />);
    await screen.findByText("your role owner", { exact: false });

    await user.click(screen.getByRole("button", { name: /Write a note/ }));
    await user.click(screen.getByRole("button", { name: "Heading" }));
    expect(screen.getByLabelText("Note")).toHaveValue("# ");
    await user.click(screen.getByRole("button", { name: "Discard draft" }));

    await user.click(screen.getByRole("button", { name: /Write a note/ }));
    await user.click(screen.getByRole("button", { name: "Bold" }));
    expect(screen.getByLabelText("Note")).toHaveValue("**important**");
    await user.click(screen.getByRole("button", { name: "Discard draft" }));

    await user.click(screen.getByRole("button", { name: /Write a note/ }));
    await user.click(screen.getByRole("button", { name: "Bulleted list" }));
    expect(screen.getByLabelText("Note")).toHaveValue("- ");
  });

  it("[AC-014] a blank title is refused and no note is created", async () => {
    mockGranted();
    const user = userEvent.setup();
    render(<Screen />);
    await screen.findByText("your role owner", { exact: false });

    await user.click(screen.getByRole("button", { name: /Write a note/ }));
    await user.click(screen.getByRole("button", { name: "Save note" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Provide a title for the note.");
    expect(postMock).not.toHaveBeenCalled();
  });

  it("[AC-014] a note create failure shows an error and adds nothing to the space", async () => {
    mockGranted();
    postMock.mockResolvedValue({
      data: undefined,
      error: { detail: "boom" },
      response: { status: 500 },
    });

    const user = userEvent.setup();
    render(<Screen />);
    await screen.findByText("your role owner", { exact: false });

    await user.click(screen.getByRole("button", { name: /Write a note/ }));
    await user.type(screen.getByLabelText("Note title"), "Untitled briefing");
    await user.click(screen.getByRole("button", { name: "Save note" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not save that note. Try again.");
    expect(screen.queryByText("Untitled briefing")).not.toBeInTheDocument();
  });
});

describe("Space screen note deletion", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
    postMock.mockReset();
    deleteMock.mockReset();
  });

  const note = {
    id: "n-7",
    spaceId: "spc-grid",
    title: "Storm response: 18 Dec briefing",
    content: "Load-shedding order and the thresholds we hold.",
    folder: null,
    tags: [],
  };

  it("[AC-017] deleting a note calls the delete endpoint, removes it from the listing and confirms it", async () => {
    mockGranted({ role: "owner", notes: [note] });
    deleteMock.mockResolvedValue({
      data: { id: "n-7", deleted: true },
      error: undefined,
      response: { status: 200 },
    });

    const user = userEvent.setup();
    render(<Screen />);
    await screen.findByText("Storm response: 18 Dec briefing");

    await user.click(
      screen.getByRole("button", { name: "Delete Storm response: 18 Dec briefing" }),
    );
    await user.click(screen.getByRole("button", { name: "Delete note" }));

    await waitFor(() =>
      expect(deleteMock).toHaveBeenCalledWith(
        "/notes/{id}",
        expect.objectContaining({ params: { path: { id: "n-7" } } }),
      ),
    );

    expect(
      await screen.findByText("“Storm response: 18 Dec briefing” deleted."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Storm response: 18 Dec briefing")).not.toBeInTheDocument();
  });

  it("[AC-017] a refused deletion keeps the note in the listing and reports it", async () => {
    mockGranted({ role: "owner", notes: [note] });
    deleteMock.mockResolvedValue({
      data: undefined,
      error: { detail: "forbidden" },
      response: { status: 403 },
    });

    const user = userEvent.setup();
    render(<Screen />);
    await screen.findByText("Storm response: 18 Dec briefing");

    await user.click(
      screen.getByRole("button", { name: "Delete Storm response: 18 Dec briefing" }),
    );
    await user.click(screen.getByRole("button", { name: "Delete note" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("You are not a member of this space.");
    expect(screen.getByText("Storm response: 18 Dec briefing")).toBeInTheDocument();
  });
});

describe("Space screen access handling", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
    postMock.mockReset();
    deleteMock.mockReset();
  });

  it("[AC-012] shows a loading state while access is being checked", () => {
    getMock.mockImplementation(() => new Promise(() => {}));
    render(<Screen />);

    expect(screen.getByText("Checking your access to this space…")).toBeInTheDocument();
  });

  it("[AC-012] a non-member attempting to open the space is refused and sees no content", async () => {
    getMock.mockImplementation((path: string) => {
      if (path === "/spaces/{id}") {
        return Promise.resolve({
          data: undefined,
          error: { detail: "forbidden" },
          response: { status: 403 },
        });
      }
      return Promise.resolve({
        data: undefined,
        error: { detail: "unused" },
        response: { status: 500 },
      });
    });

    render(<Screen />);

    expect(await screen.findByText("This space is not open to you")).toBeInTheDocument();
    expect(
      screen.getByText(
        "You are not a member of this space, so its folders, notes and attachments are not shown to you. Ask its owner to add you as a member.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Write a note" })).not.toBeInTheDocument();
    expect(screen.queryByText("Who can open", { exact: false })).not.toBeInTheDocument();
    // notes are never fetched for a space the caller cannot open
    expect(getMock).not.toHaveBeenCalledWith("/spaces/{id}/notes", expect.anything());
  });

  it("[AC-012] a space that does not exist is refused with a not-found message", async () => {
    getMock.mockImplementation((path: string) => {
      if (path === "/spaces/{id}") {
        return Promise.resolve({
          data: undefined,
          error: { detail: "not found" },
          response: { status: 404 },
        });
      }
      return Promise.resolve({
        data: undefined,
        error: { detail: "unused" },
        response: { status: 500 },
      });
    });

    render(<Screen />);

    expect(await screen.findByText("This space is not open to you")).toBeInTheDocument();
    expect(
      screen.getByText("This space does not exist. Ask its owner to add you as a member."),
    ).toBeInTheDocument();
  });

  it("[AC-013] a member reads the notes of a space they belong to", async () => {
    mockGranted({
      role: "member",
      notes: [
        {
          id: "n-1",
          spaceId: "spc-grid",
          title: "Winter peak load runbook",
          content: "Load-shedding order and the thresholds we hold.",
          folder: "Runbooks",
          tags: ["winter-peak"],
        },
      ],
    });

    render(<Screen />);

    expect(await screen.findByText("Winter peak load runbook")).toBeInTheDocument();
    expect(screen.getByText("Load-shedding order and the thresholds we hold.")).toBeInTheDocument();
    // a plain member can still write a note in a space they belong to
    expect(screen.getByRole("button", { name: /Write a note/ })).toBeInTheDocument();
  });

  it("[AC-013] a member's role decides whether they can add members to the space", async () => {
    mockGranted({ role: "member" });

    const user = userEvent.setup();
    render(<Screen />);
    await screen.findByText("your role member", { exact: false });
    await user.click(screen.getByRole("button", { name: "Members" }));

    expect(screen.getByText("You can read, not invite")).toBeInTheDocument();
    expect(screen.queryByLabelText(/User ID/)).not.toBeInTheDocument();
  });
});
