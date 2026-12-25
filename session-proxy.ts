import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin, ProxyOptions } from 'vite';

const cookieName = 'Wardrobe.WebSession';
const sessionPath = '/api/auth/session';

interface Claims {
  exp: number;
  email?: string;
  role?: string | string[];
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'?: string;
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string | string[];
}

function cookieToken(request: IncomingMessage) {
  const prefix = cookieName + '=';
  const value = request.headers.cookie?.split(/;\s*/).find((part) => part.startsWith(prefix))?.slice(prefix.length);
  return value && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(value) ? value : undefined;
}

function claimsFrom(token: string): Claims {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')) as Claims;
}

function sameOrigin(request: IncomingMessage) {
  const site = request.headers['sec-fetch-site'];
  return site === undefined || site === 'same-origin' || site === 'none';
}

function writeCookie(response: ServerResponse, token: string, maxAge: number) {
  const socket = response.socket;
  const secure = socket && 'encrypted' in socket && socket.encrypted ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${cookieName}=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`);
}

export function wardrobeProxy(target: string): ProxyOptions {
  return {
    target,
    changeOrigin: true,
    configure(proxy) {
      proxy.on('proxyReq', (outgoing, request) => {
        const token = cookieToken(request);
        const canUseCookie = request.method === 'GET' || request.method === 'HEAD' || request.headers['x-wardrobe-request'] === 'browser';
        if (token && sameOrigin(request) && canUseCookie && !request.headers.authorization) {
          outgoing.setHeader('Authorization', 'Bearer ' + token);
        }
      });
    },
  };
}

export function wardrobeSession(target: string): Plugin {
  async function session(request: IncomingMessage, response: ServerResponse, next: () => void) {
    if (request.url?.split('?')[0] !== sessionPath) return next();
    response.setHeader('Cache-Control', 'no-store');
    const send = (status: number) => { response.statusCode = status; response.end(); };
    if (!sameOrigin(request)) return send(403);
    if (request.method !== 'GET' && request.headers['x-wardrobe-request'] !== 'browser') return send(403);

    try {
      switch (request.method) {
        case 'DELETE':
          writeCookie(response, '', 0);
          return send(204);
        case 'POST': {
          const chunks: Buffer[] = [];
          let length = 0;
          for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
            length += chunk.length;
            if (length > 8192) { request.resume(); return send(413); }
            chunks.push(chunk);
          }
          const login = await fetch(new URL('/api/auth/login', target), {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: Buffer.concat(chunks).toString('utf8'),
          });
          if (!login.ok) return send(login.status);
          const { token } = await login.json() as { token: string };
          const seconds = Math.floor(claimsFrom(token).exp - Date.now() / 1000);
          if (!Number.isFinite(seconds) || seconds <= 0) return send(401);
          writeCookie(response, token, seconds);
          return send(204);
        }
        case 'GET': {
          const token = cookieToken(request);
          if (!token) return send(401);
          const authorized = await fetch(new URL('/api/categories', target), { headers: { Authorization: 'Bearer ' + token } });
          await authorized.body?.cancel();
          if (!authorized.ok) return send(authorized.status);
          const claims = claimsFrom(token);
          const email = claims.email ?? claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'];
          const role = claims.role ?? claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify({ email, isAdmin: [role].flat().includes('Admin') }));
          return;
        }
        default: return send(405);
      }
    } catch {
      send(502);
    }
  }

  return {
    name: 'wardrobe-session',
    configureServer(server) { server.middlewares.use(session); },
    configurePreviewServer(server) { server.middlewares.use(session); },
  };
}
