import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

const getMock = vi.fn();
const putMock = vi.fn();
const deleteMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    PUT: (...args: unknown[]) => putMock(...args),
    DELETE: (...args: unknown[]) => deleteMock(...args),
  },
}));

import Screen from "./Note";

describe("Note screen", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
    putMock.mockReset();
    deleteMock.mockReset();
  });

  it("[AC-014] shows a loading state while the note is being fetched", () => {
    getMock.mockImplementation(() => new Promise(() => {}));
    render(<Screen />);

    expect(screen.getByText("Loading this note…")).toBeInTheDocument();
  });

  it("[AC-014] renders the note's title and its formatting preserved: headings, bold text and a bulleted list", async () => {
    getMock.mockResolvedValue({
      data: {
        id: "note-4471",
        spaceId: "spc-grid",
        title: "Substation 14 maintenance window, 12 January",
        content:
          "# Scope of the window\nWork starts at **06:00** sharp.\n- Replace the 33 kV breaker\n- Draw an oil sample",
        folder: null,
        tags: [],
      },
      error: undefined,
      response: { status: 200 },
    });

    render(<Screen />);

    expect(
      await screen.findByText("Substation 14 maintenance window, 12 January"),
    ).toBeInTheDocument();
    expect(screen.getByText("Scope of the window")).toBeInTheDocument();
    expect(screen.getByText("06:00")).toBeInTheDocument();
    expect(screen.getByText("06:00").tagName).toBe("STRONG");
    expect(screen.getByText("Replace the 33 kV breaker")).toBeInTheDocument();
    expect(screen.getByText("Replace the 33 kV breaker").closest("li")).not.toBeNull();
    expect(screen.getByText("Draw an oil sample")).toBeInTheDocument();
  });

  it("[AC-014] a non-member is refused and sees no note content", async () => {
    getMock.mockResolvedValue({
      data: undefined,
      error: { detail: "forbidden" },
      response: { status: 403 },
    });

    render(<Screen />);

    expect(await screen.findByText("This note is not open to you")).toBeInTheDocument();
    expect(
      screen.getByText("You are not a member of the space this note is in."),
    ).toBeInTheDocument();
  });

  it("[AC-014] a note that does not exist is refused with a not-found message", async () => {
    getMock.mockResolvedValue({
      data: undefined,
      error: { detail: "not found" },
      response: { status: 404 },
    });

    render(<Screen />);

    expect(await screen.findByText("This note is not open to you")).toBeInTheDocument();
    expect(screen.getByText("This note does not exist.")).toBeInTheDocument();
  });

  it("[AC-014] a server error offers a retry that reloads the note", async () => {
    getMock.mockResolvedValueOnce({
      data: undefined,
      error: { detail: "boom" },
      response: { status: 500 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    expect(await screen.findByText("This note did not load")).toBeInTheDocument();

    getMock.mockResolvedValueOnce({
      data: {
        id: "note-4471",
        spaceId: "spc-grid",
        title: "Recovered note",
        content: "Plain text body.",
        folder: null,
        tags: [],
      },
      error: undefined,
      response: { status: 200 },
    });

    await user.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(getMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Recovered note")).toBeInTheDocument();
  });

  it("[AC-015] saves an edited note and shows the updated content", async () => {
    getMock.mockResolvedValue({
      data: {
        id: "note-4471",
        spaceId: "spc-grid",
        title: "Substation 14 maintenance window, 12 January",
        content: "Original content.",
        folder: null,
        tags: [],
      },
      error: undefined,
      response: { status: 200 },
    });
    putMock.mockResolvedValue({
      data: {
        id: "note-4471",
        spaceId: "spc-grid",
        title: "Substation 14 maintenance window, 12 January",
        content: "Updated content for the team.",
        folder: null,
        tags: [],
      },
      error: undefined,
      response: { status: 200 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    expect(
      await screen.findByText("Substation 14 maintenance window, 12 January"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit" }));

    const textarea = document.getElementById("note-edit-content") as HTMLTextAreaElement;
    await user.clear(textarea);
    await user.type(textarea, "Updated content for the team.");

    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(putMock).toHaveBeenCalledTimes(1));
    expect(putMock).toHaveBeenCalledWith(
      "/notes/{id}",
      expect.objectContaining({
        params: { path: { id: "NOTE-4471" } },
        body: expect.objectContaining({ content: "Updated content for the team." }),
      }),
    );
    expect(await screen.findByText("Updated content for the team.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("[AC-016] a non-member's edit is refused and the note is not changed", async () => {
    getMock.mockResolvedValue({
      data: {
        id: "note-4471",
        spaceId: "spc-grid",
        title: "Substation 14 maintenance window, 12 January",
        content: "Original content.",
        folder: null,
        tags: [],
      },
      error: undefined,
      response: { status: 200 },
    });
    putMock.mockResolvedValue({
      data: undefined,
      error: { detail: "forbidden" },
      response: { status: 403 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    expect(
      await screen.findByText("Substation 14 maintenance window, 12 January"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    const textarea = document.getElementById("note-edit-content") as HTMLTextAreaElement;
    await user.clear(textarea);
    await user.type(textarea, "Attempted change.");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("You cannot edit this note. The note was not changed."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Original content.")).toBeInTheDocument();
  });

  it("[AC-017] deleting a note, with confirmation, calls the delete endpoint and navigates back to the space listing", async () => {
    getMock.mockResolvedValue({
      data: {
        id: "note-4471",
        spaceId: "spc-grid",
        title: "Substation 14 maintenance window, 12 January",
        content: "Original content.",
        folder: null,
        tags: [],
      },
      error: undefined,
      response: { status: 200 },
    });
    deleteMock.mockResolvedValue({
      data: { id: "note-4471", deleted: true },
      error: undefined,
      response: { status: 200 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    expect(
      await screen.findByText("Substation 14 maintenance window, 12 January"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByText("Delete this note?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete note" }));

    await waitFor(() => expect(deleteMock).toHaveBeenCalledTimes(1));
    expect(deleteMock).toHaveBeenCalledWith(
      "/notes/{id}",
      expect.objectContaining({ params: { path: { id: "NOTE-4471" } } }),
    );
    expect(navigateMock).toHaveBeenCalledWith("space");
  });

  it("[AC-017] a refused deletion shows why and leaves the note in place", async () => {
    getMock.mockResolvedValue({
      data: {
        id: "note-4471",
        spaceId: "spc-grid",
        title: "Substation 14 maintenance window, 12 January",
        content: "Original content.",
        folder: null,
        tags: [],
      },
      error: undefined,
      response: { status: 200 },
    });
    deleteMock.mockResolvedValue({
      data: undefined,
      error: { detail: "forbidden" },
      response: { status: 403 },
    });

    const user = userEvent.setup();
    render(<Screen />);

    expect(
      await screen.findByText("Substation 14 maintenance window, 12 January"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete note" }));

    expect(
      await screen.findByText("You are not a member of the space this note is in."),
    ).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalledWith("space");
    expect(screen.getByText("Substation 14 maintenance window, 12 January")).toBeInTheDocument();
  });
});
