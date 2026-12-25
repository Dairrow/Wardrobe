interface Session {
  token: string;
  email: string;
  isAdmin: boolean;
}

let session: Session | null = null;
let expired = false;

export function getSession() {
  return session;
}

export function startSession(token: string, email: string) {
  const part = token.split('.')[1];
  const claims = JSON.parse(atob(part.replaceAll('-', '+').replaceAll('_', '/'))) as Record<string, unknown>;
  const role = claims.role ?? claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
  session = { token, email, isAdmin: role === 'Admin' || (Array.isArray(role) && role.includes('Admin')) };
  expired = false;
}

export function clearSession(wasExpired = false) {
  session = null;
  expired = wasExpired;
}

export function sessionExpired() {
  return expired;
}
