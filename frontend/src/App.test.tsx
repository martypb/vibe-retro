import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CreateRoomPage } from "./pages/CreateRoomPage";

describe("CreateRoomPage", () => {
  let storage = new Map<string, string>();

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    storage = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: vi.fn((key: string) => storage.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => {
        storage.set(key, value);
      }),
      removeItem: vi.fn((key: string) => {
        storage.delete(key);
      }),
      clear: vi.fn(() => {
        storage.clear();
      }),
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        if (typeof input === "string" && input === "/api/rooms" && init?.method === "POST") {
          return Promise.resolve({
            ok: true,
            status: 201,
            json: async () => ({
              roomId: "room-1",
              title: "saved title",
              voteLimit: 6,
              joinPath: "/rooms/room-1/join",
              createdAt: "2026-03-25T00:00:00.000Z",
            }),
          } as Response);
        }

        if (typeof input === "string" && input === "/api/rooms/room-1" && init?.method === "DELETE") {
          return Promise.resolve({
            ok: true,
            status: 204,
            json: async () => undefined,
          } as Response);
        }

        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [
            {
              roomId: "room-1",
              title: "Existing Retro",
              voteLimit: 6,
              joinPath: "/rooms/room-1/join",
              createdAt: "2026-03-25T00:00:00.000Z",
              columnCounts: {
                "What went well": 1,
                "What could be better": 1,
                Actions: 0,
              },
            },
          ],
        } as Response);
      }),
    );
    vi.stubGlobal("confirm", vi.fn(() => true));
  });

  it("renders heading and create button", () => {
    render(
      <MemoryRouter>
        <CreateRoomPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Retro Board - Vibecode Edition" })).toBeTruthy();
    expect(screen.getByLabelText("Retro title")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create room" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Previous retros" })).toBeTruthy();
  });

  it("uses a generic title first, then reuses the last created title", async () => {
    const { unmount } = render(
      <MemoryRouter>
        <CreateRoomPage />
      </MemoryRouter>,
    );

    const titleInput = screen.getByLabelText("Retro title") as HTMLInputElement;
    expect(titleInput.value).toContain("Team Retro");

    fireEvent.change(titleInput, { target: { value: "Weekly Platform Retro" } });
    fireEvent.click(screen.getByRole("button", { name: "Create room" }));

    await waitFor(() =>
      expect(storage.get("retroboard:last_retro_title")).toBe("Weekly Platform Retro"),
    );

    unmount();

    render(
      <MemoryRouter>
        <CreateRoomPage />
      </MemoryRouter>,
    );

    expect((screen.getByLabelText("Retro title") as HTMLInputElement).value).toBe("Weekly Platform Retro");
  });

  it("deletes a previous retro tile after confirmation", async () => {
    render(
      <MemoryRouter>
        <CreateRoomPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("button", { name: "Delete Existing Retro" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete Existing Retro" }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith("/api/rooms/room-1", { method: "DELETE" });
    });
  });
});
