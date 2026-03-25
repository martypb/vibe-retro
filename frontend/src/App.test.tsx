import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateRoomPage } from "./pages/CreateRoomPage";

describe("CreateRoomPage", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => [],
      }),
    );
  });

  it("renders heading and create button", () => {
    render(
      <MemoryRouter>
        <CreateRoomPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Arm Internal Retro - Vibecode Edition" })).toBeTruthy();
    expect(screen.getByLabelText("Retro title")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create room" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Previous retros" })).toBeTruthy();
  });
});
