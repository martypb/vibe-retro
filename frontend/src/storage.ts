const keyForRoom = (roomId: string) => `retroboard:participant:${roomId}`;
const lastRetroTitleKey = "retroboard:last_retro_title";
const profileCookieName = "retroboard_profile_name";

function readCookie(name: string): string | null {
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`));

  if (!cookie) {
    return null;
  }

  const [, value = ""] = cookie.split("=");
  return value ? decodeURIComponent(value) : null;
}

function writeCookie(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

export function saveParticipant(roomId: string, participant: { participantId: string; displayName: string }): void {
  sessionStorage.setItem(keyForRoom(roomId), JSON.stringify(participant));
  saveProfileName(participant.displayName);
}

export function getParticipant(roomId: string): { participantId: string; displayName: string } | null {
  const raw = sessionStorage.getItem(keyForRoom(roomId));
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as { participantId: string; displayName: string };
  } catch {
    return null;
  }
}

export function saveProfileName(displayName: string): void {
  const normalizedName = displayName.trim();
  if (!normalizedName) {
    return;
  }

  writeCookie(profileCookieName, normalizedName);
}

export function getProfileName(): string {
  return readCookie(profileCookieName) ?? "";
}

export function saveLastRetroTitle(title: string): void {
  const normalizedTitle = title.trim();
  if (!normalizedTitle) {
    return;
  }

  localStorage.setItem(lastRetroTitleKey, normalizedTitle);
}

export function getLastRetroTitle(): string {
  return localStorage.getItem(lastRetroTitleKey) ?? "";
}
