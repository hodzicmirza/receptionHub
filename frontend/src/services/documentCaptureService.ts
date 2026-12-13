import api, { API_URL } from './api';

export interface CaptureSessionDto {
  token: string;
  expiresAt: string;
  /** Configured public address of the frontend (DocumentCapture:PublicBaseUrl), if any. */
  publicBaseUrl: string | null;
  /** The computer's private IPv4 address on the local network, if one was found. */
  lanAddress: string | null;
}

export type CaptureResultDto =
  | { status: 'waiting'; expiresAt: string }
  | { status: 'done'; image: string };

/** Desktop side (signed in): create a session, poll for the photo, cancel. */
export const documentCaptureService = {
  createSession: async (): Promise<CaptureSessionDto> => {
    const { data } = await api.post<CaptureSessionDto>('/DocumentCapture/session');
    return data;
  },

  getResult: async (token: string): Promise<CaptureResultDto> => {
    const { data } = await api.get<CaptureResultDto>(`/DocumentCapture/session/${encodeURIComponent(token)}`);
    return data;
  },

  cancel: async (token: string): Promise<void> => {
    await api.delete(`/DocumentCapture/session/${encodeURIComponent(token)}`);
  },
};

/**
 * Phone side (not signed in): plain fetch, so the app's sign-in handling (401 -> /login) never runs here.
 */
export const phoneCaptureApi = {
  status: (token: string, language: string) =>
    fetch(`${API_URL}/DocumentCapture/${encodeURIComponent(token)}`, {
      headers: { 'Accept-Language': language },
    }),

  upload: (token: string, image: string, language: string) =>
    fetch(`${API_URL}/DocumentCapture/${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept-Language': language },
      body: JSON.stringify({ image }),
    }),
};

/**
 * Builds the link the phone opens. Uses the configured public address if there is one;
 * otherwise this page's own address, replacing "localhost" with the computer's LAN address.
 */
export function buildCaptureUrl(session: CaptureSessionDto, language: string): string | null {
  const path = `/capture/${session.token}?lang=${language}`;
  if (session.publicBaseUrl) return `${session.publicBaseUrl}${path}`;

  const { protocol, hostname, port } = window.location;
  const isLocalhost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
  const host = isLocalhost ? session.lanAddress : hostname;
  if (!host) return null;
  return `${protocol}//${host}${port ? `:${port}` : ''}${path}`;
}
