import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

const getMock = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
  },
}));

import Screen from "./Note";

describe("Note screen", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    getMock.mockReset();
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
});
