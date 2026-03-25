import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getRoom, joinRoom } from "../api";
import { getParticipant, getProfileName, saveParticipant } from "../storage";

export function JoinRoomPage(): JSX.Element {
  const { roomId = "" } = useParams();
  const navigate = useNavigate();

  const [savedProfileName] = useState(() => getProfileName());
  const [displayName, setDisplayName] = useState(savedProfileName);
  const [existingNames, setExistingNames] = useState<string[]>([]);
  const [roomTitle, setRoomTitle] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomChecked, setRoomChecked] = useState(false);
  const [autoJoinTried, setAutoJoinTried] = useState(false);
  const [userEditedName, setUserEditedName] = useState(false);
  const hasSavedProfile = savedProfileName.trim().length > 0;
  const shouldAutoJoin = roomChecked && hasSavedProfile && !userEditedName;

  const submitJoin = async (name: string, replace = false) => {
    const joined = await joinRoom(roomId, { displayName: name });
    saveParticipant(roomId, {
      participantId: joined.participantId,
      displayName: joined.displayName,
    });

    navigate(`/rooms/${roomId}`, replace ? { replace: true } : undefined);
  };

  useEffect(() => {
    const participant = getParticipant(roomId);
    if (participant) {
      navigate(`/rooms/${roomId}`, { replace: true });
    }
  }, [navigate, roomId]);

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      try {
        const room = await getRoom(roomId);
        if (!isMounted) {
          return;
        }

        setExistingNames(room.existingDisplayNames);
        setRoomTitle(room.title);
        setRoomChecked(true);
      } catch (err) {
        if (!isMounted) {
          return;
        }

        setError(err instanceof Error ? err.message : "Unable to load room");
      }
    };

    void run();

    return () => {
      isMounted = false;
    };
  }, [roomId]);

  useEffect(() => {
    if (!shouldAutoJoin || autoJoinTried) {
      return;
    }

    let isMounted = true;
    const timeoutId = window.setTimeout(() => {
      const run = async () => {
        setAutoJoinTried(true);
        setIsLoading(true);
        setError(null);

        try {
          if (!isMounted) {
            return;
          }

          await submitJoin(savedProfileName, true);
        } catch (err) {
          if (!isMounted) {
            return;
          }

          setError(err instanceof Error ? err.message : "Unable to join room");
          setUserEditedName(true);
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      };

      void run();
    }, 300);

    return () => {
      isMounted = false;
      window.clearTimeout(timeoutId);
    };
  }, [autoJoinTried, roomId, savedProfileName, shouldAutoJoin]);

  const duplicateWarning = useMemo(() => {
    const candidate = displayName.trim().toLowerCase();
    if (!candidate) {
      return false;
    }

    return existingNames.some((name) => name.toLowerCase() === candidate);
  }, [displayName, existingNames]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await submitJoin(displayName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to join room");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="shell centered">
      <h1>Join Retro Room</h1>
      {roomTitle ? <p>{roomTitle}</p> : null}
      <p>Room: {roomId}</p>

      {error ? <p className="error">{error}</p> : null}

      {roomChecked && shouldAutoJoin ? (
        <div className="join-auto-shell">
          <p>
            Joining as <strong>{savedProfileName}</strong>...
          </p>
          <button
            type="button"
            className="button-secondary"
            onClick={() => {
              setUserEditedName(true);
              setIsLoading(false);
              setError(null);
            }}
            disabled={isLoading && autoJoinTried}
          >
            Use a different name
          </button>
        </div>
      ) : null}

      {roomChecked && !shouldAutoJoin ? (
        <form onSubmit={onSubmit} className="form">
          <label htmlFor="displayName">Display name</label>
          <input
            id="displayName"
            maxLength={50}
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
              setUserEditedName(true);
            }}
            placeholder="Your name"
            required
          />
          {duplicateWarning ? <p className="warning">This name is already in use in the room.</p> : null}
          <button disabled={isLoading}>{isLoading ? "Joining..." : "Join room"}</button>
        </form>
      ) : null}
    </main>
  );
}
