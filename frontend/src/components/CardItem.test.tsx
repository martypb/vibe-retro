import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Card } from "@retro-board/shared";
import { CardItem } from "./CardItem";

const baseCard: Card = {
  id: "card-1",
  roomId: "room-1",
  columnName: "What went well",
  text: "Pairing helped unblock testing",
  displayText: "Pairing helped unblock testing",
  sortOrder: 0,
  createdByParticipantId: "participant-1",
  createdByDisplayName: "Taylor",
  mergedChildCount: 0,
  createdAt: "2026-03-24T10:00:00.000Z",
  updatedAt: "2026-03-24T10:00:00.000Z",
};

describe("CardItem", () => {
  afterEach(() => {
    cleanup();
  });

  it("adds a vote from the vote pill and still shows voter names", () => {
    const onAddVote = vi.fn();

    render(
      <CardItem
        card={baseCard}
        isVotable
        isDragging={false}
        isMergeTarget={false}
        isFocused={false}
        voteTotal={3}
        voterNames={["Taylor", "Jordan"]}
        myVotes={1}
        votesRemaining={2}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onAddVote={onAddVote}
        onRemoveVote={vi.fn()}
        onSplit={vi.fn()}
        registerCardElement={vi.fn()}
        onFocusCard={vi.fn()}
        onMoveFocus={vi.fn()}
        onCycleFocus={vi.fn()}
        onToggleShortcutHelp={vi.fn()}
        onDragStart={vi.fn()}
        onDragEnd={vi.fn()}
        onDragHover={vi.fn()}
        onDropOnCard={vi.fn()}
      />,
    );

    const votePill = screen.getByRole("button", {
      name: "Votes: 3. Voted by Taylor, Jordan",
    });

    expect(votePill.getAttribute("title")).toBe("Taylor, Jordan");

    fireEvent.click(votePill);
    expect(onAddVote).toHaveBeenCalledWith("card-1");

    fireEvent.mouseEnter(votePill.closest(".vote-shell") as HTMLElement);
    expect(screen.getByText("Voters")).toBeTruthy();
    expect(screen.getByText("Taylor")).toBeTruthy();
    expect(screen.getByText("Jordan")).toBeTruthy();
  });

  it("uses keyboard shortcuts only from the focused card shell", () => {
    const onMoveFocus = vi.fn();
    const onCycleFocus = vi.fn();

    render(
      <CardItem
        card={baseCard}
        isVotable
        isDragging={false}
        isMergeTarget={false}
        isFocused
        voteTotal={0}
        voterNames={[]}
        myVotes={0}
        votesRemaining={3}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onAddVote={vi.fn()}
        onRemoveVote={vi.fn()}
        onSplit={vi.fn()}
        registerCardElement={vi.fn()}
        onFocusCard={vi.fn()}
        onMoveFocus={onMoveFocus}
        onCycleFocus={onCycleFocus}
        onToggleShortcutHelp={vi.fn()}
        onDragStart={vi.fn()}
        onDragEnd={vi.fn()}
        onDragHover={vi.fn()}
        onDropOnCard={vi.fn()}
      />,
    );

    const cardShell = screen.getAllByText("Pairing helped unblock testing")[0]?.closest("article") as HTMLElement;
    cardShell.focus();

    fireEvent.keyDown(cardShell, { key: "l" });
    fireEvent.keyDown(cardShell, { key: "Tab" });
    fireEvent.keyDown(cardShell, { key: "Enter" });

    expect(onMoveFocus).toHaveBeenCalledWith("card-1", "right");
    expect(onCycleFocus).toHaveBeenCalledWith(1);
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
  });
});
