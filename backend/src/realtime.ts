import type { BoardState, ParticipantSummary } from "@retro-board/shared";
import type express from "express";
import { Repository } from "./repository.js";

interface StreamClient {
  roomId: string;
  participantId: string;
  response: express.Response;
  keepAlive: ReturnType<typeof setInterval>;
}

function writeEvent(response: express.Response, board: BoardState): void {
  response.write(`data: ${JSON.stringify({
    type: "snapshot",
    board,
    emittedAt: new Date().toISOString(),
  })}\n\n`);
}

export class RoomEventHub {
  private readonly roomClients = new Map<string, Set<StreamClient>>();
  private readonly activeParticipants = new Map<string, Map<string, ParticipantSummary>>();

  constructor(private readonly repo: Repository) {}

  connect(roomId: string, participantId: string, response: express.Response): () => void {
    const participant = this.repo.getParticipant(roomId, participantId);
    if (!participant) {
      throw new Error("Participant not found");
    }

    response.setHeader("Content-Type", "text/event-stream");
    response.setHeader("Cache-Control", "no-cache, no-transform");
    response.setHeader("Connection", "keep-alive");
    response.flushHeaders?.();

    const keepAlive = setInterval(() => {
      response.write(": keep-alive\n\n");
    }, 15000);

    const client: StreamClient = {
      roomId,
      participantId,
      response,
      keepAlive,
    };

    const clients = this.roomClients.get(roomId) ?? new Set<StreamClient>();
    clients.add(client);
    this.roomClients.set(roomId, clients);

    const activeRoomParticipants = this.activeParticipants.get(roomId) ?? new Map<string, ParticipantSummary>();
    activeRoomParticipants.set(participantId, {
      participantId,
      displayName: participant.displayName,
    });
    this.activeParticipants.set(roomId, activeRoomParticipants);

    writeEvent(response, this.repo.getBoardState(roomId, this.getActiveParticipants(roomId)));
    this.broadcast(roomId);

    return () => {
      clearInterval(keepAlive);

      const roomClients = this.roomClients.get(roomId);
      roomClients?.delete(client);
      if (roomClients && roomClients.size === 0) {
        this.roomClients.delete(roomId);
      }

      const stillConnected = Array.from(this.roomClients.get(roomId) ?? []).some(
        (entry) => entry.participantId === participantId,
      );

      if (!stillConnected) {
        const roomParticipants = this.activeParticipants.get(roomId);
        roomParticipants?.delete(participantId);
        if (roomParticipants && roomParticipants.size === 0) {
          this.activeParticipants.delete(roomId);
        }
      }

      this.broadcast(roomId);
    };
  }

  broadcast(roomId: string): void {
    const clients = this.roomClients.get(roomId);
    if (!clients || clients.size === 0) {
      return;
    }

    const board = this.repo.getBoardState(roomId, this.getActiveParticipants(roomId));
    for (const client of clients) {
      writeEvent(client.response, board);
    }
  }

  getActiveParticipants(roomId: string): ParticipantSummary[] {
    return Array.from(this.activeParticipants.get(roomId)?.values() ?? []).sort((left, right) =>
      left.displayName.localeCompare(right.displayName),
    );
  }
}
