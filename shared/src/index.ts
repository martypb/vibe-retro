export const COLUMNS = ["What went well", "What could be better", "Actions"] as const;
export const DISCUSSION_COLUMNS = [COLUMNS[0], COLUMNS[1]] as const;
export const VOTE_LIMIT = 6;

export type BoardColumn = (typeof COLUMNS)[number];

export interface Room {
  id: string;
  title: string;
  voteLimit: number;
  createdAt: string;
}

export interface Participant {
  id: string;
  roomId: string;
  displayName: string;
  joinedAt: string;
}

export interface ParticipantSummary {
  participantId: string;
  displayName: string;
}

export interface Card {
  id: string;
  roomId: string;
  columnName: BoardColumn;
  text: string;
  displayText: string;
  sortOrder: number;
  createdByParticipantId: string;
  createdByDisplayName: string;
  mergedChildCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface VoteAllocation {
  cardId: string;
  participantId: string;
  count: number;
}

export interface BoardState {
  roomId: string;
  roomTitle: string;
  columns: readonly BoardColumn[];
  cards: Card[];
  participants: ParticipantSummary[];
  activeParticipants: ParticipantSummary[];
  votes: VoteAllocation[];
  voteLimit: number;
}

export interface CreateRoomResponse {
  roomId: string;
  title: string;
  voteLimit: number;
  joinPath: string;
  createdAt: string;
}

export interface CreateRoomRequest {
  title: string;
}

export interface RoomSummary {
  roomId: string;
  title: string;
  voteLimit: number;
  joinPath: string;
  createdAt: string;
  columnCounts: Record<BoardColumn, number>;
}

export interface RoomDetails {
  roomId: string;
  title: string;
  voteLimit: number;
  existingDisplayNames: string[];
}

export interface UpdateRoomSettingsRequest {
  voteLimit: number;
}

export interface JoinRoomRequest {
  displayName: string;
}

export interface JoinRoomResponse {
  roomId: string;
  participantId: string;
  displayName: string;
}

export interface UpdateParticipantRequest {
  displayName: string;
}

export interface CreateCardRequest {
  columnName: BoardColumn;
  text: string;
  participantId: string;
}

export interface UpdateCardRequest {
  text: string;
}

export interface MergeCardsRequest {
  sourceCardId: string;
}

export interface MoveCardRequest {
  columnName: BoardColumn;
  targetIndex: number;
}

export interface VoteCardRequest {
  participantId: string;
}

export interface RoomEvent {
  type: "snapshot";
  board: BoardState;
  emittedAt: string;
}
