import { COLUMNS, DISCUSSION_COLUMNS, type BoardColumn, type BoardState, type Card } from "@retro-board/shared";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  addVote,
  createCard,
  deleteCard,
  getBoard,
  mergeCards,
  moveCard,
  removeVote,
  sortByVotes,
  splitCard,
  subscribeToRoomEvents,
  updateParticipant,
  updateRoomSettings,
  updateCard,
} from "../api";
import { CardComposer } from "../components/CardComposer";
import { CardItem } from "../components/CardItem";
import { useBoardDrag } from "../hooks/useBoardDrag";
import { getAddFocusKey, getCardFocusKey, useBoardFocus } from "../hooks/useBoardFocus";
import { getParticipant, getProfileName, saveParticipant } from "../storage";

function getInitials(displayName: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return "?";
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

export function BoardPage(): JSX.Element {
  const { roomId = "" } = useParams();
  const navigate = useNavigate();

  const [board, setBoard] = useState<BoardState | null>(null);
  const [participant, setParticipant] = useState(() => getParticipant(roomId));
  const [profileDraft, setProfileDraft] = useState(() => getProfileName());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSorting, setIsSorting] = useState(false);
  const [voteLimitDraft, setVoteLimitDraft] = useState("6");
  const [isSavingVoteLimit, setIsSavingVoteLimit] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [activeDraftColumn, setActiveDraftColumn] = useState<BoardColumn | null>(null);
  const [draftTexts, setDraftTexts] = useState<Record<BoardColumn, string>>(() => ({
    "What went well": "",
    "What could be better": "",
    Actions: "",
  }));

  useEffect(() => {
    setParticipant(getParticipant(roomId));
    setProfileDraft(getProfileName());
    setActiveDraftColumn(null);
    setDraftTexts({
      "What went well": "",
      "What could be better": "",
      Actions: "",
    });
  }, [roomId]);

  useEffect(() => {
    if (board) {
      setVoteLimitDraft(String(board.voteLimit));
    }
  }, [board]);

  useEffect(() => {
    if (!participant) {
      navigate(`/rooms/${roomId}/join`);
      return;
    }

    let isMounted = true;

    const loadBoard = async () => {
      setLoading(true);
      setError(null);

      try {
        const nextBoard = await getBoard(roomId);
        if (isMounted) {
          setBoard(nextBoard);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Unable to load board");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadBoard();

    return () => {
      isMounted = false;
    };
  }, [navigate, participant, roomId]);

  useEffect(() => {
    if (!participant) {
      return;
    }

    return subscribeToRoomEvents(
      roomId,
      participant.participantId,
      (event) => {
        setBoard(event.board);
        setError(null);
        setLoading(false);
      },
      () => {},
    );
  }, [participant, roomId]);

  const cardsByColumn = useMemo(
    () =>
      new Map(
        COLUMNS.map((column) => [column, (board?.cards ?? []).filter((card) => card.columnName === column)]),
      ),
    [board],
  );

  if (!participant) {
    return <main className="shell centered">Redirecting to join...</main>;
  }

  const voteEntries = board?.votes ?? [];
  const participantNames = new Map(
    (board?.participants ?? []).map((entry) => [entry.participantId, entry.displayName]),
  );
  const votesRemaining =
    (board?.voteLimit ?? 0) -
    voteEntries
      .filter((entry) => entry.participantId === participant.participantId)
      .reduce((total, entry) => total + entry.count, 0);
  const parsedVoteLimitDraft = Number(voteLimitDraft);
  const isVoteLimitInvalid =
    !Number.isInteger(parsedVoteLimitDraft) || parsedVoteLimitDraft < 1 || parsedVoteLimitDraft > 20;

  const refreshBoard = async () => {
    const nextBoard = await getBoard(roomId);
    setBoard(nextBoard);
  };

  const runMutation = async (action: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    try {
      await action();
      await refreshBoard();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update room");
      return false;
    }
  };

  const onCreate = async (columnName: BoardColumn, text: string) => {
    const created = await runMutation(async () => {
      await createCard(roomId, {
        columnName,
        text,
        participantId: participant.participantId,
      });
    });

    if (created) {
      setDraftTexts((current) => ({ ...current, [columnName]: "" }));
      setActiveDraftColumn(null);
    }
  };

  const onUpdate = async (cardId: string, text: string) => {
    await runMutation(async () => {
      await updateCard(roomId, cardId, { text });
    });
  };

  const onDelete = async (cardId: string) => {
    await runMutation(async () => {
      await deleteCard(roomId, cardId);
    });
  };

  const moveTo = async (card: Card, columnName: BoardColumn, targetIndex: number) => {
    return runMutation(async () => {
      await moveCard(roomId, card.id, {
        columnName,
        targetIndex,
      });
    });
  };

  const onAddVote = async (cardId: string) => {
    await runMutation(async () => {
      await addVote(roomId, cardId, { participantId: participant.participantId });
    });
  };

  const onRemoveVote = async (cardId: string) => {
    await runMutation(async () => {
      await removeVote(roomId, cardId, { participantId: participant.participantId });
    });
  };

  const onSaveVoteLimit = async () => {
    if (!board || isVoteLimitInvalid || parsedVoteLimitDraft === board.voteLimit) {
      return;
    }

    setIsSavingVoteLimit(true);
    setError(null);

    try {
      await updateRoomSettings(roomId, { voteLimit: parsedVoteLimitDraft });
      await refreshBoard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update room settings");
    } finally {
      setIsSavingVoteLimit(false);
    }
  };

  const onSaveProfile = async () => {
    if (!participant || !profileDraft.trim()) {
      return;
    }

    setIsSavingProfile(true);
    setError(null);

    try {
      const updated = await updateParticipant(roomId, participant.participantId, {
        displayName: profileDraft,
      });
      const nextParticipant = {
        participantId: updated.participantId,
        displayName: updated.displayName,
      };
      saveParticipant(roomId, nextParticipant);
      setParticipant(nextParticipant);
      setProfileDraft(updated.displayName);
      setIsProfileOpen(false);
      await refreshBoard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const onSortByVotes = async () => {
    setIsSorting(true);
    setError(null);

    try {
      await sortByVotes(roomId);
      await refreshBoard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sort cards");
    } finally {
      setIsSorting(false);
    }
  };

  const onSplitCard = async (cardId: string) => {
    await runMutation(async () => {
      await splitCard(roomId, cardId);
    });
  };
  const {
    focusedItemKey,
    showShortcutHelp,
    setShowShortcutHelp,
    registerCardElement,
    registerAddButton,
    focusCard,
    focusAddButton,
    cycleBoardFocus,
    moveBoardFocusFromCard,
    moveBoardFocusFromAddButton,
  } = useBoardFocus({
    cardsByColumn,
    loading,
    hasBoard: Boolean(board),
    navigate,
  });

  const {
    draggedCardId,
    mergeTargetId,
    dropTarget,
    isMerging,
    setReorderTarget,
    clearReorderTarget,
    onDragStart,
    onDragEnd,
    onDragHover,
    onDropOnCard,
    onMoveViaDrop,
  } = useBoardDrag({
    board,
    cardsByColumn,
    setBoard,
    focusCard,
    persistMove: async (cardId, columnName, targetIndex) => {
      const card = board?.cards.find((entry) => entry.id === cardId);
      if (!card) {
        return false;
      }

      return moveTo(card, columnName, targetIndex);
    },
    persistMerge: async (targetCardId, sourceCardId) => {
      setError(null);

      try {
        await mergeCards(roomId, targetCardId, { sourceCardId });
        await refreshBoard();
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to merge cards");
        return false;
      }
    },
  });

  const onActivateDraft = (columnName: BoardColumn) => {
    focusCard(null);
    setActiveDraftColumn(columnName);
  };

  const onChangeDraft = (columnName: BoardColumn, text: string) => {
    setDraftTexts((current) => ({ ...current, [columnName]: text }));
  };

  const onCancelDraft = (columnName: BoardColumn) => {
    setDraftTexts((current) => ({ ...current, [columnName]: "" }));
    setActiveDraftColumn((current) => (current === columnName ? null : current));
    focusAddButton(columnName);
  };

  return (
    <main className="shell">
      <header className="page-header">
        <div className="header-copy">
          <h1>{board?.roomTitle ?? "Retro Room"}</h1>
          <p className="header-participants muted">
            {board?.participants.length
              ? `Participants: ${board.participants.map((joined) => joined.displayName).join(", ")}`
              : "Participants: none yet"}
          </p>
        </div>
        <div className="header-meta">
          <div className="header-controls-row">
            <div className="inline-setting compact-setting">
              <label htmlFor="voteLimit" className="muted">
                Max votes
              </label>
              <div className="inline-field">
                <input
                  id="voteLimit"
                  type="number"
                  min={1}
                  max={20}
                  value={voteLimitDraft}
                  onChange={(event) => setVoteLimitDraft(event.target.value)}
                  disabled={!board || isSavingVoteLimit}
                />
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => void onSaveVoteLimit()}
                  disabled={
                    !board ||
                    isSavingVoteLimit ||
                    isVoteLimitInvalid ||
                    parsedVoteLimitDraft === board.voteLimit
                  }
                >
                  {isSavingVoteLimit ? "Saving..." : "Set"}
                </button>
              </div>
            </div>
            <button type="button" className="button-secondary" onClick={() => void onSortByVotes()} disabled={isSorting || !board}>
              {isSorting ? "Sorting..." : "Sort by votes"}
            </button>
            <div className="profile-shell">
              <button
                type="button"
                className="profile-chip"
                onClick={() => setIsProfileOpen((open) => !open)}
                aria-expanded={isProfileOpen}
              >
                <span className="profile-avatar" aria-hidden="true">
                  {getInitials(participant.displayName)}
                </span>
                <span className="profile-copy">
                  <span>{participant.displayName}</span>
                  <span className="profile-footnote muted">{votesRemaining} votes left</span>
                </span>
              </button>
              {isProfileOpen ? (
                <div className="profile-panel">
                  <label htmlFor="profileName">Display name</label>
                  <input
                    id="profileName"
                    maxLength={50}
                    value={profileDraft}
                    onChange={(event) => setProfileDraft(event.target.value)}
                    placeholder="Your name"
                  />
                  <div className="row-end">
                    <button type="button" onClick={() => setIsProfileOpen(false)}>
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => void onSaveProfile()}
                      disabled={isSavingProfile || !profileDraft.trim()}
                    >
                      {isSavingProfile ? "Saving..." : "Update name"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          {isVoteLimitInvalid ? (
            <p className="warning header-warning">Vote limit must be a whole number between 1 and 20.</p>
          ) : null}
        </div>
      </header>

      {loading ? <p>Loading board...</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <section className={`board-grid${draggedCardId ? " board-grid-dragging" : ""}`}>
        {COLUMNS.map((column) => {
          const columnCards = cardsByColumn.get(column) ?? [];
          const isVotable = DISCUSSION_COLUMNS.some((discussionColumn) => discussionColumn === column);

          return (
            <section className="column" key={column}>
              <div className="column-header">
                <div>
                  <h2>{column}</h2>
                  <p className="muted">{columnCards.length} cards</p>
                </div>
              </div>
              <div className="stack">
                <div
                  className={`drop-slot${dropTarget === `${column}:0` ? " drop-slot-active" : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setReorderTarget(column, 0);
                  }}
                  onDragLeave={() => {
                    clearReorderTarget(`${column}:0`);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    void onMoveViaDrop(column, 0);
                  }}
                />
                {columnCards.map((card, index) => {
                  const totalVotes = voteEntries
                    .filter((entry) => entry.cardId === card.id)
                    .reduce((total, entry) => total + entry.count, 0);
                  const myVotes = voteEntries
                    .filter(
                      (entry) =>
                        entry.cardId === card.id && entry.participantId === participant.participantId,
                    )
                    .reduce((total, entry) => total + entry.count, 0);
                  const voterNames = [
                    ...new Set(
                      voteEntries
                        .filter((entry) => entry.cardId === card.id)
                        .map((entry) => participantNames.get(entry.participantId) ?? "Unknown participant"),
                    ),
                  ];

                  return (
                    <div key={card.id} className="card-drop-stack">
                      <CardItem
                        card={card}
                        isVotable={isVotable}
                        isDragging={draggedCardId === card.id}
                        isMergeTarget={mergeTargetId === card.id && draggedCardId !== card.id}
                        voteTotal={totalVotes}
                        voterNames={voterNames}
                        myVotes={myVotes}
                        votesRemaining={votesRemaining}
                        onUpdate={onUpdate}
                        onDelete={onDelete}
                        onAddVote={onAddVote}
                        onRemoveVote={onRemoveVote}
                        onSplit={onSplitCard}
                        isFocused={focusedItemKey === getCardFocusKey(card.id)}
                        registerCardElement={(element) => registerCardElement(card.id, element)}
                        onFocusCard={focusCard}
                        onMoveFocus={moveBoardFocusFromCard}
                        onCycleFocus={cycleBoardFocus}
                        onToggleShortcutHelp={() => setShowShortcutHelp((current) => !current)}
                        onDragStart={onDragStart}
                        onDragEnd={onDragEnd}
                        onDragHover={onDragHover}
                        onDropOnCard={onDropOnCard}
                      />
                      <div
                        className={`drop-slot${dropTarget === `${column}:${index + 1}` ? " drop-slot-active" : ""}`}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setReorderTarget(column, index + 1);
                        }}
                        onDragLeave={() => {
                          clearReorderTarget(`${column}:${index + 1}`);
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          void onMoveViaDrop(column, index + 1);
                        }}
                      />
                    </div>
                  );
                })}
                <CardComposer
                  columnName={column}
                  isOpen={activeDraftColumn === column}
                  text={draftTexts[column]}
                  onActivate={onActivateDraft}
                  onChange={onChangeDraft}
                  onCreate={onCreate}
                  onCancel={onCancelDraft}
                  registerButton={registerAddButton}
                  isFocused={focusedItemKey === getAddFocusKey(column)}
                  onCycleFocus={cycleBoardFocus}
                  onMoveFocus={moveBoardFocusFromAddButton}
                  onToggleShortcutHelp={() => setShowShortcutHelp((current) => !current)}
                  onFocusButton={(columnName) => focusAddButton(columnName)}
                />
              </div>
            </section>
          );
        })}
      </section>

      <footer className="board-footer">
        <p className="muted">
          Shortcuts: <strong>h j k l</strong> move • <strong>Tab</strong> next •{" "}
          <strong>Shift+Tab</strong> previous • <strong>Enter</strong> edit/save •{" "}
          <strong>Esc</strong> cancel • <strong>?</strong> help
        </p>
      </footer>

      {showShortcutHelp ? (
        <div className="shortcut-overlay" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
          <div className="shortcut-panel">
            <div className="row-space">
              <h2>Keyboard shortcuts</h2>
              <button type="button" onClick={() => setShowShortcutHelp(false)}>
                Close
              </button>
            </div>
            <ul className="shortcut-list">
              <li>
                <strong>Tab</strong> or <strong>Shift+Tab</strong>: move through cards in reading order
              </li>
              <li>
                <strong>h j k l</strong>: move left, down, up, and right between cards
              </li>
              <li>
                <strong>Enter</strong>: edit the focused card or save the current edit
              </li>
              <li>
                <strong>Esc</strong>: cancel editing or close this help
              </li>
              <li>
                <strong>?</strong>: open or close shortcuts help
              </li>
            </ul>
          </div>
        </div>
      ) : null}
    </main>
  );
}
