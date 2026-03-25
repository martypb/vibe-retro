import {
  COLUMNS,
  DISCUSSION_COLUMNS,
  VOTE_LIMIT,
  type BoardColumn,
  type BoardState,
  type Card,
  type ParticipantSummary,
  type VoteAllocation,
} from "@retro-board/shared";
import type Database from "better-sqlite3";
import { customAlphabet } from "nanoid";

const idGen = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 12);
const roomIdGen = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
  16,
);

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeCard(row: {
  id: string;
  room_id: string;
  column_name: string;
  text: string;
  sort_order: number;
  created_by_participant_id: string;
  created_by_display_name: string;
  display_text?: string;
  merged_child_count?: number;
  created_at: string;
  updated_at: string;
}): Card {
  return {
    id: row.id,
    roomId: row.room_id,
    columnName: row.column_name as BoardColumn,
    text: row.text,
    displayText: row.display_text ?? row.text,
    sortOrder: row.sort_order,
    createdByParticipantId: row.created_by_participant_id,
    createdByDisplayName: row.created_by_display_name,
    mergedChildCount: row.merged_child_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class Repository {
  constructor(private readonly db: Database.Database) {}

  createRoom(title: string, voteLimit: number = VOTE_LIMIT): {
    roomId: string;
    title: string;
    voteLimit: number;
    createdAt: string;
  } {
    const roomId = roomIdGen();
    const createdAt = nowIso();
    const normalizedTitle = title.trim();

    this.db
      .prepare("INSERT INTO rooms (id, title, vote_limit, created_at) VALUES (?, ?, ?, ?)")
      .run(roomId, normalizedTitle, voteLimit, createdAt);

    return { roomId, title: normalizedTitle, voteLimit, createdAt };
  }

  deleteRoom(roomId: string): boolean {
    const deleteRoomTx = this.db.transaction(() => {
      this.db.prepare("DELETE FROM votes WHERE room_id = ?").run(roomId);
      this.db.prepare("DELETE FROM cards WHERE room_id = ?").run(roomId);
      this.db.prepare("DELETE FROM participants WHERE room_id = ?").run(roomId);
      return this.db.prepare("DELETE FROM rooms WHERE id = ?").run(roomId);
    });

    const result = deleteRoomTx();
    return result.changes > 0;
  }

  roomExists(roomId: string): boolean {
    const row = this.db
      .prepare("SELECT id FROM rooms WHERE id = ?")
      .get(roomId) as { id: string } | undefined;

    return Boolean(row);
  }

  getRoom(roomId: string): { roomId: string; title: string; voteLimit: number; createdAt: string } | null {
    const row = this.db
      .prepare("SELECT id, title, vote_limit, created_at FROM rooms WHERE id = ?")
      .get(roomId) as { id: string; title: string; vote_limit: number; created_at: string } | undefined;

    if (!row) {
      return null;
    }

    return {
      roomId: row.id,
      title: row.title,
      voteLimit: row.vote_limit,
      createdAt: row.created_at,
    };
  }

  listRooms(): Array<{
    roomId: string;
    title: string;
    voteLimit: number;
    createdAt: string;
    columnCounts: Record<BoardColumn, number>;
  }> {
    const rows = this.db
      .prepare(
        `SELECT
          rooms.id,
          rooms.title,
          rooms.vote_limit,
          rooms.created_at,
          COALESCE(SUM(CASE WHEN cards.column_name = 'What went well' THEN 1 ELSE 0 END), 0) AS went_well_count,
          COALESCE(SUM(CASE WHEN cards.column_name = 'What could be better' THEN 1 ELSE 0 END), 0) AS could_be_better_count,
          COALESCE(SUM(CASE WHEN cards.column_name = 'Actions' THEN 1 ELSE 0 END), 0) AS actions_count
        FROM rooms
        LEFT JOIN cards
          ON cards.room_id = rooms.id
         AND cards.merged_into_card_id IS NULL
        GROUP BY rooms.id, rooms.title, rooms.vote_limit, rooms.created_at
        ORDER BY rooms.created_at DESC`,
      )
      .all() as Array<{
        id: string;
        title: string;
        vote_limit: number;
        created_at: string;
        went_well_count: number;
        could_be_better_count: number;
        actions_count: number;
      }>;

    return rows.map((row) => ({
      roomId: row.id,
      title: row.title,
      voteLimit: row.vote_limit,
      createdAt: row.created_at,
      columnCounts: {
        "What went well": Number(row.went_well_count) || 0,
        "What could be better": Number(row.could_be_better_count) || 0,
        Actions: Number(row.actions_count) || 0,
      },
    }));
  }

  updateRoomSettings(roomId: string, input: { voteLimit: number }): {
    roomId: string;
    title: string;
    voteLimit: number;
    createdAt: string;
  } | null {
    const result = this.db
      .prepare("UPDATE rooms SET vote_limit = ? WHERE id = ?")
      .run(input.voteLimit, roomId);

    if (result.changes === 0) {
      return null;
    }

    return this.getRoom(roomId);
  }

  listDisplayNames(roomId: string): string[] {
    const rows = this.db
      .prepare("SELECT display_name FROM participants WHERE room_id = ? ORDER BY joined_at ASC")
      .all(roomId) as Array<{ display_name: string }>;

    return rows.map((row) => row.display_name);
  }

  listParticipants(roomId: string): ParticipantSummary[] {
    const rows = this.db
      .prepare("SELECT id, display_name FROM participants WHERE room_id = ? ORDER BY joined_at ASC")
      .all(roomId) as Array<{ id: string; display_name: string }>;

    return rows.map((row) => ({
      participantId: row.id,
      displayName: row.display_name,
    }));
  }

  addParticipant(roomId: string, displayName: string): { participantId: string; displayName: string } {
    const normalizedDisplayName = displayName.trim();
    const existing = this.db
      .prepare("SELECT id, display_name FROM participants WHERE room_id = ? AND lower(display_name) = lower(?)")
      .get(roomId, normalizedDisplayName) as { id: string; display_name: string } | undefined;

    if (existing) {
      return {
        participantId: existing.id,
        displayName: existing.display_name,
      };
    }

    const participantId = idGen();
    const joinedAt = nowIso();

    this.db
      .prepare(
        "INSERT INTO participants (id, room_id, display_name, joined_at) VALUES (?, ?, ?, ?)",
      )
      .run(participantId, roomId, normalizedDisplayName, joinedAt);

    return { participantId, displayName: normalizedDisplayName };
  }

  updateParticipant(roomId: string, participantId: string, displayName: string): { participantId: string; displayName: string } | null {
    const normalizedDisplayName = displayName.trim();
    const updateTx = this.db.transaction(() => {
      const participantUpdate = this.db
        .prepare("UPDATE participants SET display_name = ? WHERE room_id = ? AND id = ?")
        .run(normalizedDisplayName, roomId, participantId);

      if (participantUpdate.changes === 0) {
        return false;
      }

      this.db
        .prepare("UPDATE cards SET created_by_display_name = ? WHERE room_id = ? AND created_by_participant_id = ?")
        .run(normalizedDisplayName, roomId, participantId);

      return true;
    });

    const updated = updateTx();

    if (!updated) {
      return null;
    }

    return { participantId, displayName: normalizedDisplayName };
  }

  getParticipant(roomId: string, participantId: string): { id: string; displayName: string } | null {
    const row = this.db
      .prepare("SELECT id, display_name FROM participants WHERE room_id = ? AND id = ?")
      .get(roomId, participantId) as { id: string; display_name: string } | undefined;

    if (!row) {
      return null;
    }

    return { id: row.id, displayName: row.display_name };
  }

  getBoardState(roomId: string, activeParticipants: ParticipantSummary[] = []): BoardState {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error("Room not found");
    }

    return {
      roomId,
      roomTitle: room.title,
      columns: COLUMNS,
      cards: this.listCards(roomId),
      participants: this.listParticipants(roomId),
      activeParticipants,
      votes: this.listVotes(roomId),
      voteLimit: room.voteLimit,
    };
  }

  createCard(input: {
    roomId: string;
    columnName: BoardColumn;
    text: string;
    participantId: string;
    participantDisplayName: string;
  }): Card {
    const id = idGen();
    const createdAt = nowIso();
    const lastOrderRow = this.db
      .prepare(
        "SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM cards WHERE room_id = ? AND column_name = ?",
      )
      .get(input.roomId, input.columnName) as { max_order: number };

    const sortOrder = lastOrderRow.max_order + 1;

    this.db
      .prepare(
        `INSERT INTO cards
        (id, room_id, column_name, text, sort_order, merged_into_card_id, merged_order, created_by_participant_id, created_by_display_name, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.roomId,
        input.columnName,
        input.text.trim(),
        sortOrder,
        null,
        null,
        input.participantId,
        input.participantDisplayName,
        createdAt,
        createdAt,
      );

    return this.getVisibleCardById(input.roomId, id);
  }

  updateCard(roomId: string, cardId: string, text: string): Card | null {
    const updatedAt = nowIso();
    const result = this.db
      .prepare("UPDATE cards SET text = ?, updated_at = ? WHERE id = ? AND room_id = ? AND merged_into_card_id IS NULL")
      .run(text.trim(), updatedAt, cardId, roomId);

    if (result.changes === 0) {
      return null;
    }

    return this.getVisibleCardById(roomId, cardId);
  }

  deleteCard(roomId: string, cardId: string): boolean {
    const deleteCardTx = this.db.transaction(() => {
      const segmentIds = this.getSegmentIds(roomId, cardId);
      if (segmentIds.length === 0) {
        return { changes: 0 };
      }

      const deleteVotes = this.db.prepare("DELETE FROM votes WHERE room_id = ? AND card_id = ?");
      const deleteCards = this.db.prepare("DELETE FROM cards WHERE id = ? AND room_id = ?");

      for (const segmentId of segmentIds) {
        deleteVotes.run(roomId, segmentId);
      }

      let changes = 0;
      for (const segmentId of segmentIds) {
        changes += deleteCards.run(segmentId, roomId).changes;
      }

      return { changes };
    });

    const result = deleteCardTx();

    if (result.changes === 0) {
      return false;
    }

    this.normalizeColumnOrder(roomId);
    return true;
  }

  moveCard(roomId: string, cardId: string, columnName: BoardColumn, targetIndex: number): Card | null {
    const card = this.db
      .prepare("SELECT id, column_name FROM cards WHERE room_id = ? AND id = ? AND merged_into_card_id IS NULL")
      .get(roomId, cardId) as { id: string; column_name: BoardColumn } | undefined;

    if (!card) {
      return null;
    }

    const moveTx = this.db.transaction(() => {
      const sourceColumn = card.column_name;
      const targetCards = this.db
        .prepare("SELECT id FROM cards WHERE room_id = ? AND column_name = ? AND merged_into_card_id IS NULL AND id != ? ORDER BY sort_order ASC, created_at ASC")
        .all(roomId, columnName, cardId) as Array<{ id: string }>;

      const targetIds = targetCards.map((row) => row.id);
      const nextIndex = Math.max(0, Math.min(targetIndex, targetIds.length));
      targetIds.splice(nextIndex, 0, cardId);

      const updatedAt = nowIso();
      const segmentIds = this.getSegmentIds(roomId, cardId);

      for (const segmentId of segmentIds) {
        this.db
          .prepare("UPDATE cards SET column_name = ?, updated_at = ? WHERE room_id = ? AND id = ?")
          .run(columnName, updatedAt, roomId, segmentId);
      }

      for (const [index, id] of targetIds.entries()) {
        this.db.prepare("UPDATE cards SET sort_order = ? WHERE id = ?").run(index, id);
      }

      if (sourceColumn !== columnName) {
        const sourceCards = this.db
          .prepare("SELECT id FROM cards WHERE room_id = ? AND column_name = ? AND merged_into_card_id IS NULL ORDER BY sort_order ASC, created_at ASC")
          .all(roomId, sourceColumn) as Array<{ id: string }>;

        for (const [index, row] of sourceCards.entries()) {
          this.db.prepare("UPDATE cards SET sort_order = ? WHERE id = ?").run(index, row.id);
        }
      }
    });

    moveTx();

    return this.getVisibleCardById(roomId, cardId);
  }

  addVote(roomId: string, cardId: string, participantId: string): { ok: true } | { ok: false; reason: string } {
    const card = this.getCardRecord(roomId, cardId);
    if (!card) {
      return { ok: false, reason: "Card not found" };
    }

    const room = this.getRoom(roomId);
    if (!room) {
      return { ok: false, reason: "Room not found" };
    }

    if (!this.getParticipant(roomId, participantId)) {
      return { ok: false, reason: "Participant not found in room" };
    }

    if (!DISCUSSION_COLUMNS.some((columnName) => columnName === card.columnName)) {
      return { ok: false, reason: "Votes are only available on discussion cards" };
    }

    const countRow = this.db
      .prepare("SELECT COUNT(*) AS count FROM votes WHERE room_id = ? AND participant_id = ?")
      .get(roomId, participantId) as { count: number };

    if (countRow.count >= room.voteLimit) {
      return { ok: false, reason: `Vote limit of ${room.voteLimit} reached` };
    }

    this.db
      .prepare("INSERT INTO votes (id, room_id, card_id, participant_id, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(idGen(), roomId, card.id, participantId, nowIso());

    return { ok: true };
  }

  removeVote(roomId: string, cardId: string, participantId: string): boolean {
    const row = this.db
      .prepare(
        `SELECT votes.id
         FROM votes
         INNER JOIN cards ON cards.id = votes.card_id
         WHERE votes.room_id = ?
           AND votes.participant_id = ?
           AND COALESCE(cards.merged_into_card_id, cards.id) = ?
         ORDER BY votes.created_at DESC, votes.id DESC
         LIMIT 1`,
      )
      .get(roomId, participantId, cardId) as { id: string } | undefined;

    if (!row) {
      return false;
    }

    this.db.prepare("DELETE FROM votes WHERE id = ?").run(row.id);
    return true;
  }

  mergeCards(roomId: string, targetCardId: string, sourceCardId: string): Card | null {
    if (targetCardId === sourceCardId) {
      return null;
    }

    const target = this.getCardRecord(roomId, targetCardId);
    const source = this.getCardRecord(roomId, sourceCardId);

    if (!target || !source || target.columnName !== source.columnName) {
      return null;
    }

    const mergeTx = this.db.transaction(() => {
      const movedSegments = this.getSegmentIds(roomId, sourceCardId);
      const maxOrderRow = this.db
        .prepare(
          "SELECT COALESCE(MAX(merged_order), -1) AS max_order FROM cards WHERE room_id = ? AND merged_into_card_id = ?",
        )
        .get(roomId, targetCardId) as { max_order: number };
      const updatedAt = nowIso();

      for (const [index, segmentId] of movedSegments.entries()) {
        this.db
          .prepare(
            "UPDATE cards SET merged_into_card_id = ?, merged_order = ?, updated_at = ? WHERE room_id = ? AND id = ?",
          )
          .run(targetCardId, maxOrderRow.max_order + index + 1, updatedAt, roomId, segmentId);
      }

      this.normalizeColumnOrder(roomId);
    });

    mergeTx();
    return this.getVisibleCardById(roomId, targetCardId);
  }

  splitCard(roomId: string, cardId: string): Card | null {
    const card = this.getCardRecord(roomId, cardId);
    if (!card) {
      return null;
    }

    const children = this.listMergedChildren(roomId, cardId);
    if (children.length === 0) {
      return this.getVisibleCardById(roomId, cardId);
    }

    const splitTx = this.db.transaction(() => {
      const visibleCards = this.db
        .prepare(
          "SELECT id FROM cards WHERE room_id = ? AND column_name = ? AND merged_into_card_id IS NULL ORDER BY sort_order ASC, created_at ASC",
        )
        .all(roomId, card.columnName) as Array<{ id: string }>;
      const currentIndex = visibleCards.findIndex((visibleCard) => visibleCard.id === cardId);
      const beforeIds = visibleCards.slice(0, currentIndex + 1).map((visibleCard) => visibleCard.id);
      const afterIds = visibleCards.slice(currentIndex + 1).map((visibleCard) => visibleCard.id);
      const nextOrderIds = [...beforeIds, ...children.map((child) => child.id), ...afterIds];
      const updatedAt = nowIso();

      for (const child of children) {
        this.db
          .prepare(
            "UPDATE cards SET merged_into_card_id = NULL, merged_order = NULL, updated_at = ? WHERE room_id = ? AND id = ?",
          )
          .run(updatedAt, roomId, child.id);
      }

      for (const [index, id] of nextOrderIds.entries()) {
        this.db.prepare("UPDATE cards SET sort_order = ? WHERE id = ?").run(index, id);
      }
    });

    splitTx();
    return this.getVisibleCardById(roomId, cardId);
  }

  sortCardsByVotes(roomId: string): void {
    const sortTx = this.db.transaction(() => {
      for (const columnName of DISCUSSION_COLUMNS) {
        const rows = this.db
          .prepare(
            `SELECT cards.id, cards.sort_order, cards.created_at, COALESCE(votes_per_card.vote_count, 0) AS vote_total
             FROM cards
             LEFT JOIN (
               SELECT COALESCE(cards.merged_into_card_id, cards.id) AS visible_card_id, COUNT(votes.id) AS vote_count
               FROM votes
               INNER JOIN cards ON cards.id = votes.card_id
               WHERE votes.room_id = ?
               GROUP BY visible_card_id
             ) AS votes_per_card
             ON votes_per_card.visible_card_id = cards.id
             WHERE cards.room_id = ? AND cards.column_name = ? AND cards.merged_into_card_id IS NULL
             ORDER BY vote_total DESC, cards.sort_order ASC, cards.created_at ASC`,
          )
          .all(roomId, roomId, columnName) as Array<{ id: string }>;

        for (const [index, row] of rows.entries()) {
          this.db.prepare("UPDATE cards SET sort_order = ? WHERE id = ?").run(index, row.id);
        }
      }
    });

    sortTx();
  }

  private getCardRecord(roomId: string, cardId: string): { id: string; columnName: BoardColumn } | null {
    const row = this.db
      .prepare("SELECT id, column_name FROM cards WHERE room_id = ? AND id = ? AND merged_into_card_id IS NULL")
      .get(roomId, cardId) as { id: string; column_name: BoardColumn } | undefined;

    if (!row) {
      return null;
    }

    return { id: row.id, columnName: row.column_name };
  }

  private listCards(roomId: string): Card[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM cards WHERE room_id = ? AND merged_into_card_id IS NULL ORDER BY CASE column_name WHEN 'What went well' THEN 0 WHEN 'What could be better' THEN 1 ELSE 2 END, sort_order ASC, created_at ASC",
      )
      .all(roomId) as Array<{
      id: string;
      room_id: string;
      column_name: string;
      text: string;
      sort_order: number;
      created_by_participant_id: string;
      created_by_display_name: string;
      created_at: string;
      updated_at: string;
    }>;

    return rows.map((row) => {
      const children = this.listMergedChildren(roomId, row.id);
      return normalizeCard({
        ...row,
        display_text: this.composeCardDisplayText(row.text, children.map((child) => child.text)),
        merged_child_count: children.length,
      });
    });
  }

  private listVotes(roomId: string): VoteAllocation[] {
    const rows = this.db
      .prepare(
        `SELECT COALESCE(cards.merged_into_card_id, cards.id) AS visible_card_id, votes.participant_id, COUNT(votes.id) AS count
         FROM votes
         INNER JOIN cards ON cards.id = votes.card_id
         WHERE votes.room_id = ?
         GROUP BY visible_card_id, votes.participant_id
         ORDER BY visible_card_id ASC, votes.participant_id ASC`,
      )
      .all(roomId) as Array<{ visible_card_id: string; participant_id: string; count: number }>;

    return rows.map((row) => ({
      cardId: row.visible_card_id,
      participantId: row.participant_id,
      count: row.count,
    }));
  }

  private getVisibleCardById(roomId: string, cardId: string): Card {
    const row = this.db
      .prepare("SELECT * FROM cards WHERE room_id = ? AND id = ? AND merged_into_card_id IS NULL")
      .get(roomId, cardId) as {
      id: string;
      room_id: string;
      column_name: string;
      text: string;
      sort_order: number;
      created_by_participant_id: string;
      created_by_display_name: string;
      created_at: string;
      updated_at: string;
    };

    const children = this.listMergedChildren(roomId, cardId);
    return normalizeCard({
      ...row,
      display_text: this.composeCardDisplayText(row.text, children.map((child) => child.text)),
      merged_child_count: children.length,
    });
  }

  private normalizeColumnOrder(roomId: string): void {
    for (const columnName of COLUMNS) {
      const rows = this.db
        .prepare("SELECT id FROM cards WHERE room_id = ? AND column_name = ? AND merged_into_card_id IS NULL ORDER BY sort_order ASC, created_at ASC")
        .all(roomId, columnName) as Array<{ id: string }>;

      for (const [index, row] of rows.entries()) {
        this.db.prepare("UPDATE cards SET sort_order = ? WHERE id = ?").run(index, row.id);
      }
    }
  }

  private listMergedChildren(roomId: string, rootCardId: string): Array<{ id: string; text: string }> {
    return this.db
      .prepare(
        "SELECT id, text FROM cards WHERE room_id = ? AND merged_into_card_id = ? ORDER BY merged_order ASC, created_at ASC",
      )
      .all(roomId, rootCardId) as Array<{ id: string; text: string }>;
  }

  private getSegmentIds(roomId: string, rootCardId: string): string[] {
    const card = this.getCardRecord(roomId, rootCardId);
    if (!card) {
      return [];
    }

    return [rootCardId, ...this.listMergedChildren(roomId, rootCardId).map((child) => child.id)];
  }

  private composeCardDisplayText(rootText: string, mergedTexts: string[]): string {
    if (mergedTexts.length === 0) {
      return rootText;
    }

    return [rootText, ...mergedTexts].join("\n---\n");
  }
}
