export interface Session {
  email: string;
  isAdmin: boolean;
}

let session: Session | null = null;
let expired = false;

export function getSession() {
  return session;
}

export function startSession(profile: Session) {
  session = profile;
  expired = false;
}

export function clearSession(wasExpired = false) {
  session = null;
  expired = wasExpired;
}

export function sessionExpired() {
  return expired;
}
