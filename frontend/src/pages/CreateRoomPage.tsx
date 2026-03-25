import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { COLUMNS, type BoardColumn, type RoomSummary } from "@retro-board/shared";
import { createRoom, listRooms } from "../api";

function buildDefaultRetroTitle(date = new Date()): string {
  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);

  return `AI Service Eng Retro ${formattedDate}`;
}

function formatRoomDate(createdAt: string): string {
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) {
    return createdAt.slice(0, 10);
  }

  return parsed.toISOString().slice(0, 10);
}

function RetroMiniChart({ room }: { room: RoomSummary }): JSX.Element {
  const maxCount = Math.max(...COLUMNS.map((column) => room.columnCounts[column]), 1);
  const axisY = 12;
  const chartHeight = 34;
  const barWidth = 18;
  const gap = 12;
  const startX = 14;
  const colors: Record<BoardColumn, string> = {
    "What went well": "#4cff9c",
    "What could be better": "#ff5a78",
    Actions: "#c45fff",
  };

  return (
    <svg
      className="retro-mini-chart"
      viewBox="0 0 96 54"
      aria-hidden="true"
      focusable="false"
    >
      <line className="retro-mini-axis" x1="8" y1={axisY} x2="88" y2={axisY} />
      {COLUMNS.map((column, index) => {
        const count = room.columnCounts[column];
        const height = count === 0 ? 6 : Math.max((count / maxCount) * chartHeight, 8);
        const x = startX + index * (barWidth + gap);

        return (
          <rect
            key={column}
            x={x}
            y={axisY}
            width={barWidth}
            height={height}
            rx="2"
            fill={colors[column]}
            fillOpacity={count === 0 ? 0.22 : 0.9}
          />
        );
      })}
    </svg>
  );
}

export function CreateRoomPage(): JSX.Element {
  const [title, setTitle] = useState(() => buildDefaultRetroTitle());
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      try {
        const nextRooms = await listRooms();
        if (!isMounted) {
          return;
        }

        setRooms(nextRooms);
      } catch (err) {
        if (!isMounted) {
          return;
        }

        setRoomsError(err instanceof Error ? err.message : "Unable to load previous retros");
      } finally {
        if (isMounted) {
          setIsLoadingRooms(false);
        }
      }
    };

    void run();

    return () => {
      isMounted = false;
    };
  }, []);

  const onCreateRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const room = await createRoom({ title });
      navigate(room.joinPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create room");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="shell centered">
      <h1>Arm Internal Retro - Vibecode Edition</h1>
      <form onSubmit={onCreateRoom} className="form">
        <input
          id="retroTitle"
          aria-label="Retro title"
          maxLength={100}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={buildDefaultRetroTitle()}
          required
        />
        <button disabled={isLoading}>{isLoading ? "Creating..." : "Create room"}</button>
      </form>
      {error ? <p className="error">{error}</p> : null}

      <section className="retro-list-panel" aria-labelledby="previous-retros-heading">
        <div className="row-space">
          <h2 id="previous-retros-heading">Previous retros</h2>
          {isLoadingRooms ? <p className="muted">Loading...</p> : null}
        </div>

        {roomsError ? <p className="error">{roomsError}</p> : null}
        {!isLoadingRooms && !roomsError && rooms.length === 0 ? (
          <p className="muted">No retros yet.</p>
        ) : null}

        {rooms.length > 0 ? (
          <ul className="retro-list">
            {rooms.map((room) => (
              <li key={room.roomId}>
                <Link to={room.joinPath}>
                  <div className="retro-list-heading">
                    <span className="retro-list-title">{room.title}</span>
                    <span className="retro-list-date muted">{formatRoomDate(room.createdAt)}</span>
                  </div>
                  <RetroMiniChart room={room} />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </main>
  );
}
