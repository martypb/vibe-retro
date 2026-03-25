import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JoinRoomPage } from "./JoinRoomPage";
import { getRoom, joinRoom } from "../api";
import { getParticipant, getProfileName, saveParticipant } from "../storage";

vi.mock("../api", () => ({
  getRoom: vi.fn(),
  joinRoom: vi.fn(),
}));

vi.mock("../storage", () => ({
  getParticipant: vi.fn(),
  getProfileName: vi.fn(),
  saveParticipant: vi.fn(),
}));

describe("JoinRoomPage", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getParticipant).mockReturnValue(null);
    vi.mocked(getRoom).mockResolvedValue({
      roomId: "room-1",
      title: "Platform Retro",
      voteLimit: 3,
      existingDisplayNames: [],
    });
    vi.mocked(joinRoom).mockResolvedValue({
      roomId: "room-1",
      participantId: "participant-1",
      displayName: "Taylor",
    });
  });

  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={["/rooms/room-1/join"]}>
        <Routes>
          <Route path="/rooms/:roomId/join" element={<JoinRoomPage />} />
          <Route path="/rooms/:roomId" element={<div>Board page</div>} />
        </Routes>
      </MemoryRouter>,
    );

  it("keeps manual join intact when no remembered profile exists", async () => {
    vi.mocked(getProfileName).mockReturnValue("");

    renderPage();

    const nameInput = await screen.findByLabelText("Display name");
    const joinButton = screen.getByRole("button", { name: "Join room" });

    fireEvent.change(nameInput, { target: { value: "Taylor" } });

    await waitFor(() => expect(joinButton.hasAttribute("disabled")).toBe(false));
    expect(joinRoom).not.toHaveBeenCalled();

    fireEvent.click(joinButton);

    await screen.findByText("Board page");
    expect(joinRoom).toHaveBeenCalledWith("room-1", { displayName: "Taylor" });
    expect(saveParticipant).toHaveBeenCalledWith("room-1", {
      participantId: "participant-1",
      displayName: "Taylor",
    });
  });

  it("auto-joins when a remembered profile name exists", async () => {
    vi.mocked(getProfileName).mockReturnValue("Taylor");

    renderPage();

    await screen.findByText("Board page");

    expect(joinRoom).toHaveBeenCalledWith("room-1", { displayName: "Taylor" });
    expect(saveParticipant).toHaveBeenCalledWith("room-1", {
      participantId: "participant-1",
      displayName: "Taylor",
    });
  });

  it("lets the user stop auto-join and use a different name", async () => {
    vi.mocked(getProfileName).mockReturnValue("Taylor");

    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Use a different name" }));

    expect(await screen.findByLabelText("Display name")).toBeTruthy();
    expect(joinRoom).not.toHaveBeenCalled();
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    expect(joinRoom).not.toHaveBeenCalled();
  });
});
