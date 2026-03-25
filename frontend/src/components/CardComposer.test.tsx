import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CardComposer } from "./CardComposer";

describe("CardComposer", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens a draft card from the add button and submits on enter", async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    const onActivate = vi.fn();
    const onChange = vi.fn();
    const onCancel = vi.fn();
    const onCycleFocus = vi.fn();

    const { rerender } = render(
      <CardComposer
        columnName="What went well"
        isOpen={false}
        isFocused={false}
        text=""
        onActivate={onActivate}
        onChange={onChange}
        onCreate={onCreate}
        onCancel={onCancel}
        registerButton={vi.fn()}
        onCycleFocus={onCycleFocus}
        onMoveFocus={vi.fn()}
        onToggleShortcutHelp={vi.fn()}
        onFocusButton={vi.fn()}
      />,
    );

    const addButton = screen.getByRole("button", { name: "Add card" });
    fireEvent.click(addButton);
    expect(onActivate).toHaveBeenCalledWith("What went well");

    rerender(
      <CardComposer
        columnName="What went well"
        isOpen
        isFocused={false}
        text="Pairing unblocked the rollout"
        onActivate={onActivate}
        onChange={onChange}
        onCreate={onCreate}
        onCancel={onCancel}
        registerButton={vi.fn()}
        onCycleFocus={onCycleFocus}
        onMoveFocus={vi.fn()}
        onToggleShortcutHelp={vi.fn()}
        onFocusButton={vi.fn()}
      />,
    );

    const textarea = screen.getByPlaceholderText("Add a card");
    fireEvent.keyDown(textarea, { key: "Enter" });

    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith("What went well", "Pairing unblocked the rollout"),
    );
  });

  it("cycles between add buttons on tab", () => {
    const onCycleFocus = vi.fn();

    render(
      <CardComposer
        columnName="What went well"
        isOpen={false}
        isFocused={true}
        text=""
        onActivate={vi.fn()}
        onChange={vi.fn()}
        onCreate={vi.fn()}
        onCancel={vi.fn()}
        registerButton={vi.fn()}
        onCycleFocus={onCycleFocus}
        onMoveFocus={vi.fn()}
        onToggleShortcutHelp={vi.fn()}
        onFocusButton={vi.fn()}
      />,
    );

    fireEvent.keyDown(screen.getByRole("button", { name: "Add card" }), { key: "Tab" });
    expect(onCycleFocus).toHaveBeenCalledWith(1);
  });
});
