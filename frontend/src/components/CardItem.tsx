import { useEffect, useRef, useState } from "react";
import type { Card } from "@retro-board/shared";
import type { KeyboardEvent } from "react";

interface Props {
  card: Card;
  isVotable: boolean;
  isDragging: boolean;
  isMergeTarget: boolean;
  isFocused: boolean;
  voteTotal: number;
  voterNames: string[];
  myVotes: number;
  votesRemaining: number;
  onUpdate: (cardId: string, text: string) => Promise<void>;
  onDelete: (cardId: string) => Promise<void>;
  onAddVote: (cardId: string) => Promise<void>;
  onRemoveVote: (cardId: string) => Promise<void>;
  onSplit: (cardId: string) => Promise<void>;
  registerCardElement: (element: HTMLElement | null) => void;
  onFocusCard: (cardId: string) => void;
  onMoveFocus: (cardId: string, direction: "left" | "right" | "up" | "down") => void;
  onCycleFocus: (step: -1 | 1) => void;
  onToggleShortcutHelp: () => void;
  onDragStart: (cardId: string) => void;
  onDragEnd: () => void;
  onDragHover: (cardId: string, clientY: number, cardHeight: number, top: number) => void;
  onDropOnCard: (cardId: string) => Promise<void>;
}

export function CardItem({
  card,
  isVotable,
  isDragging,
  isMergeTarget,
  isFocused,
  voteTotal,
  voterNames,
  myVotes,
  votesRemaining,
  onUpdate,
  onDelete,
  onAddVote,
  onRemoveVote,
  onSplit,
  registerCardElement,
  onFocusCard,
  onMoveFocus,
  onCycleFocus,
  onToggleShortcutHelp,
  onDragStart,
  onDragEnd,
  onDragHover,
  onDropOnCard,
}: Props): JSX.Element {
  const articleRef = useRef<HTMLElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(card.text);
  const [isSaving, setIsSaving] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [showVoters, setShowVoters] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    setText(card.text);
  }, [card.text]);

  useEffect(() => {
    setShowVoters(false);
  }, [card.id, voterNames]);

  useEffect(() => {
    setShowMenu(false);
  }, [card.id]);

  const save = async () => {
    if (!text.trim()) {
      return;
    }

    setIsSaving(true);
    try {
      await onUpdate(card.id, text);
      setIsEditing(false);
      requestAnimationFrame(() => {
        articleRef.current?.focus();
      });
    } finally {
      setIsSaving(false);
    }
  };

  const cancelEditing = () => {
    setText(card.text);
    setIsEditing(false);
    requestAnimationFrame(() => {
      articleRef.current?.focus();
    });
  };

  const runAction = async (action: () => Promise<void>) => {
    setIsWorking(true);
    try {
      await action();
    } finally {
      setIsWorking(false);
    }
  };

  const remove = async () => {
    const confirmed = window.confirm("Delete this card?");
    if (!confirmed) {
      return;
    }

    await runAction(async () => onDelete(card.id));
  };

  const onEditorKeyDown = async (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancelEditing();
      return;
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      await save();
    }
  };

  const onCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.key === "?") {
      event.preventDefault();
      onToggleShortcutHelp();
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setShowVoters(false);
      setShowMenu(false);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      setIsEditing(true);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      onCycleFocus(event.shiftKey ? -1 : 1);
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "h") {
      event.preventDefault();
      onMoveFocus(card.id, "left");
    } else if (key === "j") {
      event.preventDefault();
      onMoveFocus(card.id, "down");
    } else if (key === "k") {
      event.preventDefault();
      onMoveFocus(card.id, "up");
    } else if (key === "l") {
      event.preventDefault();
      onMoveFocus(card.id, "right");
    }
  };

  return (
    <article
      ref={(element) => {
        articleRef.current = element;
        registerCardElement(element);
      }}
      className={`card${isDragging ? " card-dragging" : ""}${isMergeTarget ? " card-merge-target" : ""}${isFocused ? " card-focused" : ""}`}
      draggable={!isEditing}
      tabIndex={isEditing ? -1 : 0}
      onFocus={() => onFocusCard(card.id)}
      onClick={(event) => {
        event.currentTarget.focus();
        onFocusCard(card.id);
      }}
      onKeyDown={onCardKeyDown}
      onDragStart={() => onDragStart(card.id)}
      onDragEnd={onDragEnd}
      onDragOver={(event) => {
        event.preventDefault();
        onDragHover(card.id, event.clientY, event.currentTarget.clientHeight, event.currentTarget.getBoundingClientRect().top);
      }}
      onDrop={(event) => {
        event.preventDefault();
        void onDropOnCard(card.id);
      }}
    >
      {isEditing ? (
        <>
          <textarea
            value={text}
            maxLength={500}
            autoFocus
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => void onEditorKeyDown(event)}
          />
          {card.mergedChildCount > 0 ? (
            <p className="muted">Editing a merged card updates the top section only. Split to edit merged entries.</p>
          ) : null}
          <div className="row-end">
            <button onClick={cancelEditing} type="button">
              Cancel
            </button>
            <button onClick={save} type="button" disabled={isSaving || !text.trim()}>
              Save
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="card-toolbar">
            <button
              type="button"
              className="card-edit-affordance"
              onClick={() => setIsEditing(true)}
              aria-label={`Edit ${card.text}`}
            >
              Edit
            </button>
            <div
              className="card-menu-shell"
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setShowMenu(false);
                }
              }}
            >
              <button
                type="button"
                className="card-menu-button"
                aria-label={`Card options for ${card.text}`}
                aria-expanded={showMenu}
                onClick={() => setShowMenu((current) => !current)}
              >
                •••
              </button>
              {showMenu ? (
                <div className="card-menu-popover">
                  {card.mergedChildCount > 0 ? (
                    <button type="button" className="button-secondary" onClick={() => void runAction(() => onSplit(card.id))} disabled={isWorking}>
                      Split
                    </button>
                  ) : null}
                  <button type="button" className="button-secondary" onClick={remove} disabled={isWorking}>
                    Delete
                  </button>
                </div>
              ) : null}
            </div>
          </div>
          <p
            className="card-body"
            onDoubleClick={() => {
              setIsEditing(true);
            }}
          >
            {card.displayText}
          </p>
          <div className="card-meta">
            <small className="muted">By {card.createdByDisplayName}</small>
            {isVotable ? (
              <div
                className="vote-shell"
                onMouseEnter={() => setShowVoters(true)}
                onMouseLeave={() => setShowVoters(false)}
                onFocusCapture={() => setShowVoters(true)}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setShowVoters(false);
                  }
                }}
              >
                <button
                  type="button"
                  className="vote-pill"
                  title={voterNames.length ? voterNames.join(", ") : "No votes yet"}
                  aria-label={
                    voterNames.length
                      ? `Votes: ${voteTotal}. Voted by ${voterNames.join(", ")}`
                      : `Votes: ${voteTotal}. No votes yet`
                  }
                  aria-disabled={votesRemaining === 0 || isWorking}
                  onClick={() => {
                    if (votesRemaining === 0 || isWorking) {
                      return;
                    }

                    void runAction(() => onAddVote(card.id));
                  }}
                >
                  {voteTotal} votes
                </button>
                {showVoters ? (
                  <div className="vote-popover">
                    <strong>Voters</strong>
                    {voterNames.length ? (
                      <ul className="vote-popover-list">
                        {voterNames.map((name) => (
                          <li key={name}>{name}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="muted">No votes yet.</p>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="card-actions">
            {isVotable ? (
              <div className="vote-controls">
                <button
                  type="button"
                  className="vote-stepper"
                  disabled={myVotes === 0 || isWorking}
                  onClick={() => void runAction(() => onRemoveVote(card.id))}
                  aria-label={`Remove a vote from ${card.text}`}
                >
                  -
                </button>
                <span className="vote-owned">Yours: {myVotes}</span>
                <button
                  type="button"
                  className="vote-stepper"
                  disabled={votesRemaining === 0 || isWorking}
                  onClick={() => void runAction(() => onAddVote(card.id))}
                  aria-label={`Add a vote to ${card.text}`}
                >
                  +
                </button>
              </div>
            ) : null}
          </div>
        </>
      )}
    </article>
  );
}
