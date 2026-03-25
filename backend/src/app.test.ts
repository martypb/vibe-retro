import request from "supertest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { initDb } from "./db.js";
import { Repository } from "./repository.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const testDbPath = path.resolve(currentDir, "../data/test-retroboard.db");

describe("Pilot API flows", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    const db = initDb(testDbPath);
    db.exec("DELETE FROM votes;");
    db.exec("DELETE FROM cards;");
    db.exec("DELETE FROM participants;");
    db.exec("DELETE FROM rooms;");
    app = createApp(new Repository(db));
  });

  it("creates a room, joins with name, and fetches board state", async () => {
    const create = await request(app).post("/api/rooms").send({ title: "Sprint 12 Retro" });
    expect(create.status).toBe(201);
    expect(create.body.title).toBe("Sprint 12 Retro");
    expect(create.body.voteLimit).toBe(6);

    const roomId = create.body.roomId as string;

    const join = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Taylor" });

    expect(join.status).toBe(201);

    const board = await request(app).get(`/api/rooms/${roomId}/board`);
    expect(board.status).toBe(200);
    expect(board.body.roomTitle).toBe("Sprint 12 Retro");
    expect(board.body.columns).toEqual(["What went well", "What could be better", "Actions"]);
    expect(board.body.participants).toEqual([
      {
        participantId: join.body.participantId,
        displayName: "Taylor",
      },
    ]);
    expect(board.body.voteLimit).toBe(6);
  });

  it("updates the room vote limit and participant name", async () => {
    const create = await request(app).post("/api/rooms").send({ title: "Facilitated Retro" });
    const roomId = create.body.roomId as string;
    const join = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Taylor" });

    const updatedRoom = await request(app)
      .patch(`/api/rooms/${roomId}/settings`)
      .send({ voteLimit: 5 });
    expect(updatedRoom.status).toBe(200);
    expect(updatedRoom.body.voteLimit).toBe(5);

    const renamed = await request(app)
      .patch(`/api/rooms/${roomId}/participants/${join.body.participantId}`)
      .send({ displayName: "Avery" });
    expect(renamed.status).toBe(200);
    expect(renamed.body.displayName).toBe("Avery");

    const room = await request(app).get(`/api/rooms/${roomId}`);
    expect(room.status).toBe(200);
    expect(room.body.title).toBe("Facilitated Retro");
    expect(room.body.voteLimit).toBe(5);
    expect(room.body.existingDisplayNames).toEqual(["Avery"]);
  });

  it("reuses the existing participant when rejoining an older room with the same name", async () => {
    const create = await request(app).post("/api/rooms").send({ title: "Archive Retro" });
    const roomId = create.body.roomId as string;

    const firstJoin = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Marty" });

    expect(firstJoin.status).toBe(201);

    const secondJoin = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Marty" });

    expect(secondJoin.status).toBe(201);
    expect(secondJoin.body.participantId).toBe(firstJoin.body.participantId);
    expect(secondJoin.body.displayName).toBe("Marty");

    const board = await request(app).get(`/api/rooms/${roomId}/board`);
    expect(board.status).toBe(200);
    expect(board.body.participants).toEqual([
      {
        participantId: firstJoin.body.participantId,
        displayName: "Marty",
      },
    ]);
  });

  it("supports card CRUD plus move and reorder", async () => {
    const create = await request(app).post("/api/rooms").send({ title: "Team Sync Retro" });
    const roomId = create.body.roomId as string;
    const join = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Casey" });
    const participantId = join.body.participantId as string;

    const cardOne = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "What went well",
      text: "Good collaboration this week",
      participantId,
    });
    const cardTwo = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "What went well",
      text: "Sharper planning notes",
      participantId,
    });

    expect(cardOne.status).toBe(201);
    expect(cardTwo.status).toBe(201);

    const update = await request(app)
      .put(`/api/rooms/${roomId}/cards/${cardOne.body.id}`)
      .send({ text: "Excellent collaboration this week" });

    expect(update.status).toBe(200);
    expect(update.body.text).toContain("Excellent");

    const moveAcross = await request(app)
      .post(`/api/rooms/${roomId}/cards/${cardTwo.body.id}/move`)
      .send({ columnName: "Actions", targetIndex: 0 });
    expect(moveAcross.status).toBe(200);

    const moveWithin = await request(app)
      .post(`/api/rooms/${roomId}/cards/${cardOne.body.id}/move`)
      .send({ columnName: "What went well", targetIndex: 0 });
    expect(moveWithin.status).toBe(200);

    const board = await request(app).get(`/api/rooms/${roomId}/board`);
    expect(board.status).toBe(200);
    expect(
      board.body.cards.map((card: { text: string; columnName: string; sortOrder: number }) => ({
        text: card.text,
        columnName: card.columnName,
        sortOrder: card.sortOrder,
      })),
    ).toEqual([
      {
        text: "Excellent collaboration this week",
        columnName: "What went well",
        sortOrder: 0,
      },
      {
        text: "Sharper planning notes",
        columnName: "Actions",
        sortOrder: 0,
      },
    ]);

    const del = await request(app).delete(`/api/rooms/${roomId}/cards/${cardOne.body.id}`);
    expect(del.status).toBe(204);
  });

  it("enforces the vote limit", async () => {
    const create = await request(app).post("/api/rooms").send({ title: "Quarterly Retro" });
    const roomId = create.body.roomId as string;
    const join = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Jordan" });
    const participantId = join.body.participantId as string;

    const card = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "What could be better",
      text: "Reduce handoff churn",
      participantId,
    });

    expect(card.status).toBe(201);

    for (let count = 0; count < 3; count += 1) {
      const vote = await request(app)
        .post(`/api/rooms/${roomId}/cards/${card.body.id}/votes`)
        .send({ participantId });
      expect(vote.status).toBe(201);
    }

    const overLimit = await request(app)
      .post(`/api/rooms/${roomId}/cards/${card.body.id}/votes`)
      .send({ participantId });
    expect(overLimit.status).toBe(409);

    const removeVote = await request(app)
      .delete(`/api/rooms/${roomId}/cards/${card.body.id}/votes`)
      .send({ participantId });
    expect(removeVote.status).toBe(204);

  });

  it("lists previous retros by title", async () => {
    const first = await request(app).post("/api/rooms").send({ title: "Alpha Retro" });
    const second = await request(app).post("/api/rooms").send({ title: "Beta Retro" });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const list = await request(app).get("/api/rooms");
    expect(list.status).toBe(200);
    expect(list.body).toEqual([
      expect.objectContaining({
        roomId: second.body.roomId,
        title: "Beta Retro",
        voteLimit: 6,
        joinPath: `/rooms/${second.body.roomId}/join`,
      }),
      expect.objectContaining({
        roomId: first.body.roomId,
        title: "Alpha Retro",
        voteLimit: 6,
        joinPath: `/rooms/${first.body.roomId}/join`,
      }),
    ]);
  });

  it("sorts discussion columns by votes and blocks votes in actions", async () => {
    const create = await request(app).post("/api/rooms").send({ title: "Prioritization Retro" });
    const roomId = create.body.roomId as string;
    const join = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Jordan" });
    const participantId = join.body.participantId as string;

    const lowVotesCard = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "What went well",
      text: "Celebrate wins",
      participantId,
    });
    const highVotesCard = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "What went well",
      text: "Document decisions",
      participantId,
    });
    const actionCard = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "Actions",
      text: "[1] Publish notes",
      participantId,
    });

    await request(app)
      .post(`/api/rooms/${roomId}/cards/${highVotesCard.body.id}/votes`)
      .send({ participantId });
    await request(app)
      .post(`/api/rooms/${roomId}/cards/${highVotesCard.body.id}/votes`)
      .send({ participantId });

    const blockedVote = await request(app)
      .post(`/api/rooms/${roomId}/cards/${actionCard.body.id}/votes`)
      .send({ participantId });
    expect(blockedVote.status).toBe(404);

    const sorted = await request(app).post(`/api/rooms/${roomId}/sort-by-votes`).send({});
    expect(sorted.status).toBe(204);

    const board = await request(app).get(`/api/rooms/${roomId}/board`);
    expect(board.status).toBe(200);
    expect(
      board.body.cards
        .filter((card: { columnName: string }) => card.columnName === "What went well")
        .map((card: { text: string }) => card.text),
    ).toEqual(["Document decisions", "Celebrate wins"]);
  });

  it("merges cards, preserves votes, and splits them back out", async () => {
    const create = await request(app).post("/api/rooms").send({ title: "Merge Retro" });
    const roomId = create.body.roomId as string;
    const join = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .send({ displayName: "Morgan" });
    const participantId = join.body.participantId as string;

    const first = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "What could be better",
      text: "Too many status meetings",
      participantId,
    });
    const second = await request(app).post(`/api/rooms/${roomId}/cards`).send({
      columnName: "What could be better",
      text: "Need clearer async updates",
      participantId,
    });

    await request(app)
      .post(`/api/rooms/${roomId}/cards/${second.body.id}/votes`)
      .send({ participantId });

    const merged = await request(app)
      .post(`/api/rooms/${roomId}/cards/${first.body.id}/merge`)
      .send({ sourceCardId: second.body.id });
    expect(merged.status).toBe(200);

    const mergedBoard = await request(app).get(`/api/rooms/${roomId}/board`);
    expect(mergedBoard.status).toBe(200);
    expect(mergedBoard.body.cards).toHaveLength(1);
    expect(mergedBoard.body.cards[0].displayText).toContain("---");
    expect(mergedBoard.body.cards[0].mergedChildCount).toBe(1);
    expect(mergedBoard.body.votes).toEqual([
      {
        cardId: first.body.id,
        participantId,
        count: 1,
      },
    ]);

    const split = await request(app).post(`/api/rooms/${roomId}/cards/${first.body.id}/split`).send({});
    expect(split.status).toBe(200);

    const splitBoard = await request(app).get(`/api/rooms/${roomId}/board`);
    expect(splitBoard.status).toBe(200);
    expect(splitBoard.body.cards).toHaveLength(2);
    expect(
      splitBoard.body.cards.map((card: { text: string; mergedChildCount: number }) => ({
        text: card.text,
        mergedChildCount: card.mergedChildCount,
      })),
    ).toEqual([
      { text: "Too many status meetings", mergedChildCount: 0 },
      { text: "Need clearer async updates", mergedChildCount: 0 },
    ]);
    expect(splitBoard.body.votes).toEqual([
      {
        cardId: second.body.id,
        participantId,
        count: 1,
      },
    ]);
  });
});
