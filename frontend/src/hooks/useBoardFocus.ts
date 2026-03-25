import { COLUMNS, type BoardColumn, type Card } from "@retro-board/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { NavigateFunction } from "react-router-dom";
import type { Dispatch, SetStateAction } from "react";

type Direction = "left" | "right" | "up" | "down";

export type BoardFocusItem =
  | { key: string; type: "card"; columnName: BoardColumn; rowIndex: number; cardId: string }
  | { key: string; type: "add"; columnName: BoardColumn; rowIndex: number };

export function getCardFocusKey(cardId: string): string {
  return `card:${cardId}`;
}

export function getAddFocusKey(columnName: BoardColumn): string {
  return `add:${columnName}`;
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName.toLowerCase();
  return target.isContentEditable || tagName === "input" || tagName === "textarea" || tagName === "select";
}

interface UseBoardFocusOptions {
  cardsByColumn: Map<BoardColumn, Card[]>;
  loading: boolean;
  hasBoard: boolean;
  navigate: NavigateFunction;
}

interface UseBoardFocusResult {
  focusedItemKey: string | null;
  orderedBoardItems: BoardFocusItem[];
  showShortcutHelp: boolean;
  setShowShortcutHelp: Dispatch<SetStateAction<boolean>>;
  registerCardElement: (cardId: string, element: HTMLElement | null) => void;
  registerAddButton: (columnName: BoardColumn, element: HTMLButtonElement | null) => void;
  focusCard: (cardId: string | null) => void;
  focusAddButton: (columnName: BoardColumn) => void;
  cycleBoardFocus: (step: -1 | 1) => void;
  moveBoardFocusFromCard: (cardId: string, direction: Direction) => void;
  moveBoardFocusFromAddButton: (columnName: BoardColumn, direction: Direction) => void;
}

export function useBoardFocus({
  cardsByColumn,
  loading,
  hasBoard,
  navigate,
}: UseBoardFocusOptions): UseBoardFocusResult {
  const [focusedItemKey, setFocusedItemKey] = useState<string | null>(null);
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const addButtonRefs = useRef(new Map<BoardColumn, HTMLButtonElement>());
  const hasInitializedAddButtonFocus = useRef(false);

  const orderedBoardItems = useMemo<BoardFocusItem[]>(
    () =>
      COLUMNS.flatMap((column) => {
        const columnCards = cardsByColumn.get(column) ?? [];
        return [
          ...columnCards.map((card, rowIndex) => ({
            key: getCardFocusKey(card.id),
            type: "card" as const,
            columnName: column,
            rowIndex,
            cardId: card.id,
          })),
          {
            key: getAddFocusKey(column),
            type: "add" as const,
            columnName: column,
            rowIndex: columnCards.length,
          },
        ];
      }),
    [cardsByColumn],
  );

  const focusBoardItem = useCallback(
    (itemKey: string | null) => {
      setFocusedItemKey(itemKey);
      if (!itemKey) {
        return;
      }

      requestAnimationFrame(() => {
        const matchingItem = orderedBoardItems.find((item) => item.key === itemKey);
        if (!matchingItem) {
          return;
        }

        if (matchingItem.type === "card") {
          cardRefs.current.get(matchingItem.cardId)?.focus();
          return;
        }

        addButtonRefs.current.get(matchingItem.columnName)?.focus();
      });
    },
    [orderedBoardItems],
  );

  const focusCard = useCallback(
    (cardId: string | null) => {
      focusBoardItem(cardId ? getCardFocusKey(cardId) : null);
    },
    [focusBoardItem],
  );

  const focusAddButton = useCallback(
    (columnName: BoardColumn) => {
      focusBoardItem(getAddFocusKey(columnName));
    },
    [focusBoardItem],
  );

  const cycleBoardFocus = useCallback(
    (step: -1 | 1) => {
      if (!orderedBoardItems.length) {
        return;
      }

      if (!focusedItemKey) {
        focusBoardItem(orderedBoardItems[0]?.key ?? null);
        return;
      }

      const currentIndex = orderedBoardItems.findIndex((item) => item.key === focusedItemKey);
      const nextIndex =
        currentIndex === -1 ? 0 : (currentIndex + step + orderedBoardItems.length) % orderedBoardItems.length;

      focusBoardItem(orderedBoardItems[nextIndex]?.key ?? null);
    },
    [focusBoardItem, focusedItemKey, orderedBoardItems],
  );

  const moveBoardFocus = useCallback(
    (itemKey: string, direction: Direction) => {
      const currentItem = orderedBoardItems.find((item) => item.key === itemKey);
      if (!currentItem) {
        return;
      }

      const columnIndex = COLUMNS.findIndex((column) => column === currentItem.columnName);
      const columnItems = orderedBoardItems.filter((item) => item.columnName === currentItem.columnName);

      if (direction === "up" || direction === "down") {
        const nextRowIndex = direction === "up" ? currentItem.rowIndex - 1 : currentItem.rowIndex + 1;
        const nextItem = columnItems.find((item) => item.rowIndex === nextRowIndex);
        if (nextItem) {
          focusBoardItem(nextItem.key);
        }
        return;
      }

      const nextColumnIndex = direction === "left" ? columnIndex - 1 : columnIndex + 1;
      const nextColumn = COLUMNS[nextColumnIndex];
      if (!nextColumn) {
        return;
      }

      const nextColumnItems = orderedBoardItems.filter((item) => item.columnName === nextColumn);
      if (!nextColumnItems.length) {
        return;
      }

      const nextItem = nextColumnItems[Math.min(currentItem.rowIndex, nextColumnItems.length - 1)];
      if (nextItem) {
        focusBoardItem(nextItem.key);
      }
    },
    [focusBoardItem, orderedBoardItems],
  );

  useEffect(() => {
    if (!focusedItemKey) {
      return;
    }

    if (!orderedBoardItems.some((item) => item.key === focusedItemKey)) {
      setFocusedItemKey(orderedBoardItems[0]?.key ?? null);
    }
  }, [focusedItemKey, orderedBoardItems]);

  useEffect(() => {
    const onWindowKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) {
        return;
      }

      if (event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "c") {
        if (isTextEntryTarget(event.target)) {
          return;
        }

        event.preventDefault();
        navigate("/");
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === "?") {
        if (isTextEntryTarget(event.target)) {
          return;
        }

        event.preventDefault();
        setShowShortcutHelp((current) => !current);
        return;
      }

      if (event.key === "Escape" && showShortcutHelp) {
        event.preventDefault();
        setShowShortcutHelp(false);
        return;
      }

      if (isTextEntryTarget(event.target)) {
        return;
      }

      if (event.key === "Tab" && !focusedItemKey && orderedBoardItems.length) {
        event.preventDefault();
        focusBoardItem(orderedBoardItems[0]?.key ?? null);
      }
    };

    window.addEventListener("keydown", onWindowKeyDown);
    return () => {
      window.removeEventListener("keydown", onWindowKeyDown);
    };
  }, [focusBoardItem, focusedItemKey, navigate, orderedBoardItems, showShortcutHelp]);

  useEffect(() => {
    if (loading || !hasBoard || hasInitializedAddButtonFocus.current) {
      return;
    }

    hasInitializedAddButtonFocus.current = true;
    requestAnimationFrame(() => {
      addButtonRefs.current.get(COLUMNS[0])?.focus();
    });
  }, [hasBoard, loading]);

  const registerCardElement = useCallback((cardId: string, element: HTMLElement | null) => {
    if (element) {
      cardRefs.current.set(cardId, element);
      return;
    }

    cardRefs.current.delete(cardId);
  }, []);

  const registerAddButton = useCallback((columnName: BoardColumn, element: HTMLButtonElement | null) => {
    if (element) {
      addButtonRefs.current.set(columnName, element);
      return;
    }

    addButtonRefs.current.delete(columnName);
  }, []);

  return {
    focusedItemKey,
    orderedBoardItems,
    showShortcutHelp,
    setShowShortcutHelp,
    registerCardElement,
    registerAddButton,
    focusCard,
    focusAddButton,
    cycleBoardFocus,
    moveBoardFocusFromCard: useCallback(
      (cardId: string, direction: Direction) => {
        moveBoardFocus(getCardFocusKey(cardId), direction);
      },
      [moveBoardFocus],
    ),
    moveBoardFocusFromAddButton: useCallback(
      (columnName: BoardColumn, direction: Direction) => {
        moveBoardFocus(getAddFocusKey(columnName), direction);
      },
      [moveBoardFocus],
    ),
  };
}
