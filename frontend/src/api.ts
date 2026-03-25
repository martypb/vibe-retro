import type {
  BoardState,
  Card,
  CreateCardRequest,
  CreateRoomRequest,
  CreateRoomResponse,
  JoinRoomRequest,
  JoinRoomResponse,
  MergeCardsRequest,
  RoomDetails,
  MoveCardRequest,
  RoomSummary,
  RoomEvent,
  UpdateCardRequest,
  UpdateParticipantRequest,
  UpdateRoomSettingsRequest,
  VoteCardRequest,
} from "@retro-board/shared";

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function listRooms(): Promise<RoomSummary[]> {
  const response = await fetch("/api/rooms");
  return parseResponse<RoomSummary[]>(response);
}

export async function createRoom(payload: CreateRoomRequest): Promise<CreateRoomResponse> {
  const response = await fetch("/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<CreateRoomResponse>(response);
}

export async function deleteRoom(roomId: string): Promise<void> {
  const response = await fetch(`/api/rooms/${roomId}`, {
    method: "DELETE",
  });

  return parseResponse<void>(response);
}

export async function getRoom(roomId: string): Promise<RoomDetails> {
  const response = await fetch(`/api/rooms/${roomId}`);
  return parseResponse<RoomDetails>(response);
}

export async function joinRoom(roomId: string, payload: JoinRoomRequest): Promise<JoinRoomResponse> {
  const response = await fetch(`/api/rooms/${roomId}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<JoinRoomResponse>(response);
}

export async function updateRoomSettings(
  roomId: string,
  payload: UpdateRoomSettingsRequest,
): Promise<CreateRoomResponse> {
  const response = await fetch(`/api/rooms/${roomId}/settings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<CreateRoomResponse>(response);
}

export async function updateParticipant(
  roomId: string,
  participantId: string,
  payload: UpdateParticipantRequest,
): Promise<JoinRoomResponse> {
  const response = await fetch(`/api/rooms/${roomId}/participants/${participantId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<JoinRoomResponse>(response);
}

export async function getBoard(roomId: string): Promise<BoardState> {
  const response = await fetch(`/api/rooms/${roomId}/board`);
  return parseResponse<BoardState>(response);
}

export async function sortByVotes(roomId: string): Promise<void> {
  const response = await fetch(`/api/rooms/${roomId}/sort-by-votes`, {
    method: "POST",
  });

  return parseResponse<void>(response);
}

export function subscribeToRoomEvents(
  roomId: string,
  participantId: string,
  onEvent: (event: RoomEvent) => void,
  onStatusChange: (status: "connected" | "reconnecting") => void,
): () => void {
  const stream = new EventSource(`/api/rooms/${roomId}/events?participantId=${encodeURIComponent(participantId)}`);

  stream.onopen = () => {
    onStatusChange("connected");
  };

  stream.onmessage = (message) => {
    const event = JSON.parse(message.data) as RoomEvent;
    onEvent(event);
  };

  stream.onerror = () => {
    onStatusChange("reconnecting");
  };

  return () => {
    stream.close();
  };
}

export async function createCard(roomId: string, payload: CreateCardRequest): Promise<Card> {
  const response = await fetch(`/api/rooms/${roomId}/cards`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<Card>(response);
}

export async function updateCard(roomId: string, cardId: string, payload: UpdateCardRequest): Promise<Card> {
  const response = await fetch(`/api/rooms/${roomId}/cards/${cardId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<Card>(response);
}

export async function moveCard(roomId: string, cardId: string, payload: MoveCardRequest): Promise<Card> {
  const response = await fetch(`/api/rooms/${roomId}/cards/${cardId}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<Card>(response);
}

export async function mergeCards(
  roomId: string,
  targetCardId: string,
  payload: MergeCardsRequest,
): Promise<Card> {
  const response = await fetch(`/api/rooms/${roomId}/cards/${targetCardId}/merge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<Card>(response);
}

export async function splitCard(roomId: string, cardId: string): Promise<Card> {
  const response = await fetch(`/api/rooms/${roomId}/cards/${cardId}/split`, {
    method: "POST",
  });

  return parseResponse<Card>(response);
}

export async function deleteCard(roomId: string, cardId: string): Promise<void> {
  const response = await fetch(`/api/rooms/${roomId}/cards/${cardId}`, {
    method: "DELETE",
  });

  return parseResponse<void>(response);
}

export async function addVote(roomId: string, cardId: string, payload: VoteCardRequest): Promise<void> {
  const response = await fetch(`/api/rooms/${roomId}/cards/${cardId}/votes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<void>(response);
}

export async function removeVote(roomId: string, cardId: string, payload: VoteCardRequest): Promise<void> {
  const response = await fetch(`/api/rooms/${roomId}/cards/${cardId}/votes`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return parseResponse<void>(response);
}
