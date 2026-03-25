import {
  COLUMNS,
  type CreateRoomRequest,
  type CreateCardRequest,
  type JoinRoomRequest,
  type MergeCardsRequest,
  type MoveCardRequest,
  type UpdateParticipantRequest,
  type UpdateRoomSettingsRequest,
  type UpdateCardRequest,
  type VoteCardRequest,
  VOTE_LIMIT,
} from "@retro-board/shared";
import cors from "cors";
import express from "express";
import { z } from "zod";
import { RoomEventHub } from "./realtime.js";
import { Repository } from "./repository.js";

const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Display name is required")
  .max(50, "Display name must be at most 50 characters");

const joinSchema = z.object({
  displayName: displayNameSchema,
});

const roomTitleSchema = z
  .string()
  .trim()
  .min(1, "Retro title is required")
  .max(100, "Retro title must be at most 100 characters");

const createRoomSchema = z.object({
  title: roomTitleSchema,
});

const voteLimitSchema = z
  .number()
  .int()
  .min(1, "Vote limit must be at least 1")
  .max(20, "Vote limit must be at most 20");

const updateRoomSettingsSchema = z.object({
  voteLimit: voteLimitSchema,
});

const updateParticipantSchema = z.object({
  displayName: displayNameSchema,
});

const createCardSchema = z.object({
  columnName: z.enum(COLUMNS),
  text: z.string().trim().min(1).max(500),
  participantId: z.string().trim().min(1),
});

const updateCardSchema = z.object({
  text: z.string().trim().min(1).max(500),
});

const moveCardSchema = z.object({
  columnName: z.enum(COLUMNS),
  targetIndex: z.number().int().min(0),
});

const voteSchema = z.object({
  participantId: z.string().trim().min(1),
});

const mergeCardsSchema = z.object({
  sourceCardId: z.string().trim().min(1),
});

function roomNotFound(res: express.Response): void {
  res.status(404).json({ message: "Room not found" });
}

export function createApp(repo: Repository): express.Express {
  const app = express();
  const events = new RoomEventHub(repo);

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/rooms", (_req, res) => {
    res.json(
      repo.listRooms().map((room) => ({
        ...room,
        joinPath: `/rooms/${room.roomId}/join`,
      })),
    );
  });

  app.post("/api/rooms", (req, res) => {
    const parsed = createRoomSchema.safeParse(req.body as CreateRoomRequest);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid room input" });
      return;
    }

    const { roomId, title, voteLimit, createdAt } = repo.createRoom(parsed.data.title, VOTE_LIMIT);
    res.status(201).json({
      roomId,
      title,
      voteLimit,
      joinPath: `/rooms/${roomId}/join`,
      createdAt,
    });
  });

  app.delete("/api/rooms/:roomId", (req, res) => {
    const roomId = req.params.roomId;
    const deleted = repo.deleteRoom(roomId);
    if (!deleted) {
      roomNotFound(res);
      return;
    }

    res.status(204).send();
  });

  app.get("/api/rooms/:roomId", (req, res) => {
    const roomId = req.params.roomId;
    const room = repo.getRoom(roomId);
    if (!room) {
      roomNotFound(res);
      return;
    }

    res.json({
      roomId: room.roomId,
      title: room.title,
      voteLimit: room.voteLimit,
      existingDisplayNames: repo.listDisplayNames(roomId),
    });
  });

  app.patch("/api/rooms/:roomId/settings", (req, res) => {
    const roomId = req.params.roomId;
    const parsed = updateRoomSettingsSchema.safeParse(req.body as UpdateRoomSettingsRequest);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid room settings" });
      return;
    }

    const room = repo.updateRoomSettings(roomId, parsed.data);
    if (!room) {
      roomNotFound(res);
      return;
    }

    events.broadcast(roomId);
    res.json({
      roomId: room.roomId,
      title: room.title,
      voteLimit: room.voteLimit,
      joinPath: `/rooms/${room.roomId}/join`,
      createdAt: room.createdAt,
    });
  });

  app.post("/api/rooms/:roomId/join", (req, res) => {
    const roomId = req.params.roomId;
    if (!repo.roomExists(roomId)) {
      roomNotFound(res);
      return;
    }

    const parsed = joinSchema.safeParse(req.body as JoinRoomRequest);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid join input" });
      return;
    }

    try {
      const participant = repo.addParticipant(roomId, parsed.data.displayName);
      res.status(201).json({
        roomId,
        participantId: participant.participantId,
        displayName: participant.displayName,
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
        res.status(409).json({ message: "Display name already in use in this room" });
        return;
      }

      throw error;
    }
  });

  app.patch("/api/rooms/:roomId/participants/:participantId", (req, res) => {
    const roomId = req.params.roomId;
    const participantId = req.params.participantId;

    if (!repo.roomExists(roomId)) {
      roomNotFound(res);
      return;
    }

    const parsed = updateParticipantSchema.safeParse(req.body as UpdateParticipantRequest);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid participant input" });
      return;
    }

    try {
      const participant = repo.updateParticipant(roomId, participantId, parsed.data.displayName);
      if (!participant) {
        res.status(404).json({ message: "Participant not found in room" });
        return;
      }

      events.broadcast(roomId);
      res.json({
        roomId,
        participantId: participant.participantId,
        displayName: participant.displayName,
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
        res.status(409).json({ message: "Display name already in use in this room" });
        return;
      }

      throw error;
    }
  });

  app.get("/api/rooms/:roomId/board", (req, res) => {
    const roomId = req.params.roomId;
    if (!repo.roomExists(roomId)) {
      roomNotFound(res);
      return;
    }

    res.json(repo.getBoardState(roomId, events.getActiveParticipants(roomId)));
  });

  app.post("/api/rooms/:roomId/sort-by-votes", (req, res) => {
    const roomId = req.params.roomId;
    if (!repo.roomExists(roomId)) {
      roomNotFound(res);
      return;
    }

    repo.sortCardsByVotes(roomId);
    events.broadcast(roomId);
    res.status(204).send();
  });

  app.get("/api/rooms/:roomId/events", (req, res) => {
    const roomId = req.params.roomId;
    const participantId = String(req.query.participantId ?? "").trim();

    if (!repo.roomExists(roomId)) {
      roomNotFound(res);
      return;
    }

    if (!participantId) {
      res.status(400).json({ message: "participantId is required" });
      return;
    }

    try {
      const disconnect = events.connect(roomId, participantId, res);
      req.on("close", disconnect);
    } catch {
      res.status(403).json({ message: "Participant not found in room" });
    }
  });

  app.post("/api/rooms/:roomId/cards", (req, res) => {
    const roomId = req.params.roomId;
    if (!repo.roomExists(roomId)) {
      roomNotFound(res);
      return;
    }

    const parsed = createCardSchema.safeParse(req.body as CreateCardRequest);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid card input" });
      return;
    }

    const participant = repo.getParticipant(roomId, parsed.data.participantId);
    if (!participant) {
      res.status(403).json({ message: "Participant not found in room" });
      return;
    }

    const card = repo.createCard({
      roomId,
      columnName: parsed.data.columnName,
      text: parsed.data.text,
      participantId: participant.id,
      participantDisplayName: participant.displayName,
    });

    events.broadcast(roomId);
    res.status(201).json(card);
  });

  app.put("/api/rooms/:roomId/cards/:cardId", (req, res) => {
    const roomId = req.params.roomId;
    const cardId = req.params.cardId;

    const parsed = updateCardSchema.safeParse(req.body as UpdateCardRequest);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid card input" });
      return;
    }

    const card = repo.updateCard(roomId, cardId, parsed.data.text);
    if (!card) {
      res.status(404).json({ message: "Card not found" });
      return;
    }

    events.broadcast(roomId);
    res.json(card);
  });

  app.post("/api/rooms/:roomId/cards/:cardId/move", (req, res) => {
    const roomId = req.params.roomId;
    const cardId = req.params.cardId;
    const parsed = moveCardSchema.safeParse(req.body as MoveCardRequest);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid move input" });
      return;
    }

    const card = repo.moveCard(roomId, cardId, parsed.data.columnName, parsed.data.targetIndex);
    if (!card) {
      res.status(404).json({ message: "Card not found" });
      return;
    }

    events.broadcast(roomId);
    res.json(card);
  });

  app.post("/api/rooms/:roomId/cards/:cardId/merge", (req, res) => {
    const roomId = req.params.roomId;
    const targetCardId = req.params.cardId;
    const parsed = mergeCardsSchema.safeParse(req.body as MergeCardsRequest);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid merge input" });
      return;
    }

    const merged = repo.mergeCards(roomId, targetCardId, parsed.data.sourceCardId);
    if (!merged) {
      res.status(404).json({ message: "Unable to merge cards" });
      return;
    }

    events.broadcast(roomId);
    res.json(merged);
  });

  app.post("/api/rooms/:roomId/cards/:cardId/split", (req, res) => {
    const roomId = req.params.roomId;
    const cardId = req.params.cardId;
    const split = repo.splitCard(roomId, cardId);

    if (!split) {
      res.status(404).json({ message: "Card not found" });
      return;
    }

    events.broadcast(roomId);
    res.json(split);
  });

  app.delete("/api/rooms/:roomId/cards/:cardId", (req, res) => {
    const roomId = req.params.roomId;
    const cardId = req.params.cardId;
    const deleted = repo.deleteCard(roomId, cardId);

    if (!deleted) {
      res.status(404).json({ message: "Card not found" });
      return;
    }

    events.broadcast(roomId);
    res.status(204).send();
  });

  app.post("/api/rooms/:roomId/cards/:cardId/votes", (req, res) => {
    const roomId = req.params.roomId;
    const cardId = req.params.cardId;
    const parsed = voteSchema.safeParse(req.body as VoteCardRequest);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid vote input" });
      return;
    }

    const result = repo.addVote(roomId, cardId, parsed.data.participantId);
    if (!result.ok) {
      res.status(result.reason.includes("limit") ? 409 : 404).json({ message: result.reason });
      return;
    }

    events.broadcast(roomId);
    res.status(201).json({ ok: true });
  });

  app.delete("/api/rooms/:roomId/cards/:cardId/votes", (req, res) => {
    const roomId = req.params.roomId;
    const cardId = req.params.cardId;
    const parsed = voteSchema.safeParse(req.body as VoteCardRequest);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid vote input" });
      return;
    }

    const removed = repo.removeVote(roomId, cardId, parsed.data.participantId);
    if (!removed) {
      res.status(404).json({ message: "Vote not found" });
      return;
    }

    events.broadcast(roomId);
    res.status(204).send();
  });

  return app;
}
