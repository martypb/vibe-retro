import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { initDb } from "./db.js";
import { Repository } from "./repository.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const testDbPath = path.resolve(currentDir, "../data/test-repository.db");

describe("Repository", () => {
  let repo: Repository;

  beforeEach(() => {
    const db = initDb(testDbPath);
    db.exec("DELETE FROM votes;");
    db.exec("DELETE FROM cards;");
    db.exec("DELETE FROM participants;");
    db.exec("DELETE FROM rooms;");
    repo = new Repository(db);
  });

  it("creates rooms, reuses participants, and returns board state", () => {
    const room = repo.createRoom("Sprint 18 Retro");
    const firstJoin = repo.addParticipant(room.roomId, "Marty");
    const secondJoin = repo.addParticipant(room.roomId, "marty");

    expect(secondJoin.participantId).toBe(firstJoin.participantId);

    const board = repo.getBoardState(room.roomId);
    expect(board.roomTitle).toBe("Sprint 18 Retro");
    expect(board.voteLimit).toBe(6);
    expect(board.participants).toEqual([
      {
        participantId: firstJoin.participantId,
        displayName: "Marty",
      },
    ]);
  });

  it("lists previous retros with visible card counts per column", () => {
    const firstRoom = repo.createRoom("Alpha Retro");
    const secondRoom = repo.createRoom("Beta Retro");
    const participant = repo.addParticipant(secondRoom.roomId, "Taylor");

    repo.createCard({
      roomId: secondRoom.roomId,
      columnName: "What went well",
      text: "Great pairing",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });
    repo.createCard({
      roomId: secondRoom.roomId,
      columnName: "What could be better",
      text: "Fewer handoffs",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });

    const rooms = repo.listRooms();
    const secondSummary = rooms.find((entry) => entry.roomId === secondRoom.roomId);
    const firstSummary = rooms.find((entry) => entry.roomId === firstRoom.roomId);

    expect(secondSummary).toEqual(
      expect.objectContaining({
        roomId: secondRoom.roomId,
        title: "Beta Retro",
        columnCounts: {
          "What went well": 1,
          "What could be better": 1,
          Actions: 0,
        },
      }),
    );
    expect(firstSummary).toEqual(
      expect.objectContaining({
        roomId: firstRoom.roomId,
        title: "Alpha Retro",
      }),
    );
  });

  it("deletes a room and all of its related data", () => {
    const room = repo.createRoom("Disposable Retro");
    const participant = repo.addParticipant(room.roomId, "Taylor");
    const card = repo.createCard({
      roomId: room.roomId,
      columnName: "What went well",
      text: "Helpful pairing",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });

    expect(repo.addVote(room.roomId, card.id, participant.participantId)).toEqual({ ok: true });
    expect(repo.deleteRoom(room.roomId)).toBe(true);
    expect(repo.roomExists(room.roomId)).toBe(false);
    expect(repo.listRooms().some((entry) => entry.roomId === room.roomId)).toBe(false);
  });

  it("enforces votes on discussion cards only and sorts by vote totals", () => {
    const room = repo.createRoom("Platform Retro");
    const participant = repo.addParticipant(room.roomId, "Avery");

    const first = repo.createCard({
      roomId: room.roomId,
      columnName: "What went well",
      text: "Stable release",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });
    const second = repo.createCard({
      roomId: room.roomId,
      columnName: "What went well",
      text: "Better tests",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });
    const action = repo.createCard({
      roomId: room.roomId,
      columnName: "Actions",
      text: "[1] Follow up on flaky CI",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });

    expect(repo.addVote(room.roomId, action.id, participant.participantId)).toEqual({
      ok: false,
      reason: "Votes are only available on discussion cards",
    });

    expect(repo.addVote(room.roomId, second.id, participant.participantId)).toEqual({ ok: true });
    expect(repo.addVote(room.roomId, second.id, participant.participantId)).toEqual({ ok: true });
    expect(repo.addVote(room.roomId, first.id, participant.participantId)).toEqual({ ok: true });

    repo.sortCardsByVotes(room.roomId);

    const sortedCards = repo
      .getBoardState(room.roomId)
      .cards.filter((card) => card.columnName === "What went well")
      .map((card) => ({ id: card.id, sortOrder: card.sortOrder }));

    expect(sortedCards).toEqual([
      { id: second.id, sortOrder: 0 },
      { id: first.id, sortOrder: 1 },
    ]);
  });

  it("merges visible cards, aggregates votes, and splits children back out", () => {
    const room = repo.createRoom("Merge Retro");
    const participant = repo.addParticipant(room.roomId, "Jordan");

    const first = repo.createCard({
      roomId: room.roomId,
      columnName: "What could be better",
      text: "Reduce blockers",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });
    const second = repo.createCard({
      roomId: room.roomId,
      columnName: "What could be better",
      text: "Clarify ownership",
      participantId: participant.participantId,
      participantDisplayName: participant.displayName,
    });

    expect(repo.addVote(room.roomId, first.id, participant.participantId)).toEqual({ ok: true });
    expect(repo.addVote(room.roomId, second.id, participant.participantId)).toEqual({ ok: true });

    const merged = repo.mergeCards(room.roomId, first.id, second.id);
    expect(merged?.displayText).toContain("---");
    expect(repo.getBoardState(room.roomId).votes).toEqual([
      {
        cardId: first.id,
        participantId: participant.participantId,
        count: 2,
      },
    ]);

    repo.splitCard(room.roomId, first.id);

    const splitBoard = repo.getBoardState(room.roomId);
    expect(
      splitBoard.cards
        .filter((card) => card.columnName === "What could be better")
        .map((card) => card.text),
    ).toEqual(["Reduce blockers", "Clarify ownership"]);
    expect(splitBoard.votes).toEqual(
      expect.arrayContaining([
        {
          cardId: first.id,
          participantId: participant.participantId,
          count: 1,
        },
        {
          cardId: second.id,
          participantId: participant.participantId,
          count: 1,
        },
      ]),
    );
  });
});
