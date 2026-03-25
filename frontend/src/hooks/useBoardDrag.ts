import { COLUMNS, type BoardColumn, type BoardState, type Card } from "@retro-board/shared";
import { useCallback, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

interface UseBoardDragOptions {
  board: BoardState | null;
  cardsByColumn: Map<BoardColumn, Card[]>;
  setBoard: Dispatch<SetStateAction<BoardState | null>>;
  focusCard: (cardId: string | null) => void;
  persistMove: (cardId: string, columnName: BoardColumn, targetIndex: number) => Promise<boolean>;
  persistMerge: (targetCardId: string, sourceCardId: string) => Promise<boolean>;
}

interface UseBoardDragResult {
  draggedCardId: string | null;
  mergeTargetId: string | null;
  dropTarget: string | null;
  isMerging: boolean;
  setReorderTarget: (columnName: BoardColumn, index: number) => void;
  clearReorderTarget: (targetKey?: string) => void;
  onDragStart: (cardId: string) => void;
  onDragEnd: () => void;
  onDragHover: (targetCardId: string, clientY: number, cardHeight: number, top: number) => void;
  onDropOnCard: (targetCardId: string) => Promise<void>;
  onMoveViaDrop: (columnName: BoardColumn, rawIndex: number) => Promise<void>;
}

export function useBoardDrag({
  board,
  cardsByColumn,
  setBoard,
  focusCard,
  persistMove,
  persistMerge,
}: UseBoardDragOptions): UseBoardDragResult {
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [isMerging, setIsMerging] = useState(false);

  const resetDragState = useCallback(() => {
    setDraggedCardId(null);
    setMergeTargetId(null);
    setDropTarget(null);
  }, []);

  const applyOptimisticMove = useCallback(
    (currentBoard: BoardState, cardId: string, columnName: BoardColumn, targetIndex: number): BoardState => {
      const columnMap = new Map(
        COLUMNS.map((column) => [column, currentBoard.cards.filter((card) => card.columnName === column)]),
      );
      let movingCard: Card | null = null;

      for (const column of COLUMNS) {
        const nextCards = [...(columnMap.get(column) ?? [])];
        const cardIndex = nextCards.findIndex((card) => card.id === cardId);
        if (cardIndex > -1) {
          movingCard = nextCards.splice(cardIndex, 1)[0] ?? null;
          columnMap.set(column, nextCards);
          break;
        }
      }

      if (!movingCard) {
        return currentBoard;
      }

      const destinationCards = [...(columnMap.get(columnName) ?? [])];
      destinationCards.splice(targetIndex, 0, { ...movingCard, columnName });
      columnMap.set(columnName, destinationCards);

      return {
        ...currentBoard,
        cards: COLUMNS.flatMap((column) => columnMap.get(column) ?? []),
      };
    },
    [],
  );

  const onDragHover = useCallback(
    (targetCardId: string, clientY: number, cardHeight: number, top: number) => {
      if (!draggedCardId || !board) {
        return;
      }

      const draggedCard = board.cards.find((entry) => entry.id === draggedCardId);
      const targetCard = board.cards.find((entry) => entry.id === targetCardId);
      if (!draggedCard || !targetCard || draggedCardId === targetCardId || draggedCard.columnName !== targetCard.columnName) {
        setMergeTargetId(null);
        return;
      }

      const targetColumnCards = cardsByColumn.get(targetCard.columnName) ?? [];
      const targetIndex = targetColumnCards.findIndex((entry) => entry.id === targetCardId);
      if (targetIndex === -1) {
        return;
      }

      const relativeY = (clientY - top) / Math.max(cardHeight, 1);
      if (relativeY >= 0.35 && relativeY <= 0.65) {
        setMergeTargetId(targetCardId);
        setDropTarget(null);
        return;
      }

      setMergeTargetId(null);
      setDropTarget(`${targetCard.columnName}:${relativeY < 0.35 ? targetIndex : targetIndex + 1}`);
    },
    [board, cardsByColumn, draggedCardId],
  );

  const onMoveViaDrop = useCallback(
    async (columnName: BoardColumn, rawIndex: number) => {
      if (!draggedCardId || !board) {
        setDropTarget(null);
        return;
      }

      const draggedCard = board.cards.find((card) => card.id === draggedCardId);
      if (!draggedCard) {
        resetDragState();
        return;
      }

      const sourceColumnCards = board.cards.filter((card) => card.columnName === draggedCard.columnName);
      const sourceIndex = sourceColumnCards.findIndex((card) => card.id === draggedCardId);
      const targetIndex =
        draggedCard.columnName === columnName && sourceIndex > -1 && sourceIndex < rawIndex
          ? rawIndex - 1
          : rawIndex;
      const previousBoard = board;

      setBoard((current) =>
        current ? applyOptimisticMove(current, draggedCardId, columnName, targetIndex) : current,
      );

      try {
        const moved = await persistMove(draggedCardId, columnName, targetIndex);
        if (!moved) {
          setBoard(previousBoard);
        }
      } finally {
        resetDragState();
      }
    },
    [applyOptimisticMove, board, draggedCardId, persistMove, resetDragState, setBoard],
  );

  const onMergeCards = useCallback(
    async (targetCardId: string) => {
      if (!draggedCardId || draggedCardId === targetCardId) {
        setMergeTargetId(null);
        return;
      }

      const draggedCard = board?.cards.find((card) => card.id === draggedCardId);
      const targetCard = board?.cards.find((card) => card.id === targetCardId);
      if (!draggedCard || !targetCard || draggedCard.columnName !== targetCard.columnName) {
        resetDragState();
        return;
      }

      setIsMerging(true);

      try {
        await persistMerge(targetCardId, draggedCardId);
      } finally {
        resetDragState();
        setIsMerging(false);
      }
    },
    [board, draggedCardId, persistMerge, resetDragState],
  );

  const onDropOnCard = useCallback(
    async (targetCardId: string) => {
      if (mergeTargetId === targetCardId) {
        await onMergeCards(targetCardId);
        return;
      }

      if (!dropTarget) {
        return;
      }

      const [columnName, indexValue] = dropTarget.split(":");
      const parsedIndex = Number(indexValue);
      if (!COLUMNS.includes(columnName as BoardColumn) || Number.isNaN(parsedIndex)) {
        return;
      }

      await onMoveViaDrop(columnName as BoardColumn, parsedIndex);
    },
    [dropTarget, mergeTargetId, onMergeCards, onMoveViaDrop],
  );

  return {
    draggedCardId,
    mergeTargetId,
    dropTarget,
    isMerging,
    setReorderTarget: (columnName: BoardColumn, index: number) => {
      if (!draggedCardId) {
        return;
      }

      setMergeTargetId(null);
      setDropTarget(`${columnName}:${index}`);
    },
    clearReorderTarget: (targetKey?: string) => {
      if (!targetKey || dropTarget === targetKey) {
        setDropTarget(null);
      }
    },
    onDragStart: (cardId: string) => {
      setDraggedCardId(cardId);
      setMergeTargetId(null);
      setDropTarget(null);
      focusCard(cardId);
    },
    onDragEnd: resetDragState,
    onDragHover,
    onDropOnCard,
    onMoveViaDrop,
  };
}
