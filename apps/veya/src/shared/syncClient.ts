import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import {
  FamilyMember,
  FamilyRoomState,
  LanguageCode,
  UserRole,
  VeyaAccount,
  VoiceQueryResult,
} from './types';

export type SyncConnectionStatus = 'live' | 'polling' | 'connecting' | 'offline';

const ROOM_KEY = '@veya_room_code_v2';
const SERVER_KEY = '@veya_server_url_v2';
const SESSION_KEY = '@veya_session_account_v1';

export async function saveSessionAccount(account: VeyaAccount | null): Promise<void> {
  try {
    if (!account) {
      await AsyncStorage.removeItem(SESSION_KEY);
    } else {
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(account));
      await AsyncStorage.setItem(ROOM_KEY, account.roomCode);
    }
  } catch {
    // ignore
  }
}

export async function loadSessionAccount(): Promise<VeyaAccount | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as VeyaAccount) : null;
  } catch {
    return null;
  }
}

export async function registerParentAccount(
  serverUrl: string,
  payload: { name: string; phone: string; pin: string; language: LanguageCode; honorific?: string; location?: string }
): Promise<{ user?: VeyaAccount; room?: FamilyRoomState; error?: string }> {
  const res = await fetch(`${serverUrl.replace(/\/$/, '')}/api/sync/auth/register-parent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function registerCaregiverAccount(
  serverUrl: string,
  payload: { name: string; phone: string; relation: string; pin: string; groupCode: string }
): Promise<{ user?: VeyaAccount; membership?: FamilyMember; room?: FamilyRoomState; error?: string }> {
  const res = await fetch(`${serverUrl.replace(/\/$/, '')}/api/sync/auth/register-caregiver`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function loginVeyaAccount(
  serverUrl: string,
  payload: { phone: string; pin: string; role?: UserRole }
): Promise<{ user?: VeyaAccount; membership?: FamilyMember | null; room?: FamilyRoomState; error?: string }> {
  const res = await fetch(`${serverUrl.replace(/\/$/, '')}/api/sync/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function fetchAccountStatus(
  serverUrl: string,
  accountId: string
): Promise<{ user?: VeyaAccount; membership?: FamilyMember | { status: 'approved' } | null; room?: FamilyRoomState; error?: string }> {
  const res = await fetch(`${serverUrl.replace(/\/$/, '')}/api/sync/auth/account/${encodeURIComponent(accountId)}`);
  return res.json();
}

export function getDefaultServerUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const paramServer = params.get('server');
    if (paramServer) return paramServer.replace(/\/$/, '');
    const host = window.location.hostname || 'localhost';
    return `http://${host}:3000`;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
    '';
  if (hostUri && typeof hostUri === 'string') {
    const host = hostUri.split(':')[0];
    if (host && host !== '127.0.0.1' && host !== 'localhost') {
      return `http://${host}:3000`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }
  return 'http://localhost:3000';
}

export function getInitialRoomCode(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const paramRoom = params.get('room');
    if (paramRoom) return paramRoom.trim().toUpperCase();
  }
  return 'VEYA-101';
}

function toWebSocketUrl(
  httpUrl: string,
  roomCode: string,
  role: 'parent' | 'caregiver',
  memberId = '',
  memberName = ''
): string {
  const cleanBase = httpUrl.replace(/\/$/, '');
  const wsBase = cleanBase.startsWith('https://')
    ? cleanBase.replace('https://', 'wss://')
    : cleanBase.replace('http://', 'ws://');
  return `${wsBase}/ws?room=${encodeURIComponent(roomCode)}&role=${encodeURIComponent(role)}&memberId=${encodeURIComponent(memberId)}&memberName=${encodeURIComponent(memberName)}`;
}

export function useVeyaSyncRoom(
  role: 'parent' | 'caregiver',
  overrideRoomCode?: string,
  memberId = '',
  memberName = ''
) {
  const [roomCode, setRoomCodeState] = useState<string>(() => overrideRoomCode || getInitialRoomCode());
  const [serverUrl, setServerUrlState] = useState<string>(getDefaultServerUrl);
  const [storageLoaded, setStorageLoaded] = useState<boolean>(false);
  const [room, setRoom] = useState<FamilyRoomState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [status, setStatus] = useState<SyncConnectionStatus>('connecting');
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef<boolean>(true);

  useEffect(() => {
    if (overrideRoomCode && overrideRoomCode !== roomCode) {
      setRoomCodeState(overrideRoomCode);
    }
  }, [overrideRoomCode, roomCode]);

  // Load saved pairing settings
  useEffect(() => {
    mountedRef.current = true;
    (async () => {
      try {
        const [savedRoom, savedServer] = await Promise.all([
          AsyncStorage.getItem(ROOM_KEY),
          AsyncStorage.getItem(SERVER_KEY),
        ]);
        if (mountedRef.current) {
          if (savedRoom && !(Platform.OS === 'web' && window.location.search.includes('room='))) {
            setRoomCodeState(savedRoom);
          }
          if (savedServer && !(Platform.OS === 'web' && window.location.search.includes('server='))) {
            setServerUrlState(savedServer);
          }
        }
      } catch {
        // ignore storage errors
      } finally {
        if (mountedRef.current) setStorageLoaded(true);
      }
    })();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchRoom = useCallback(async () => {
    try {
      const res = await fetch(`${serverUrl}/api/sync/room/${encodeURIComponent(roomCode)}`);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      if (mountedRef.current && data.room) {
        setRoom(data.room);
        setLoading(false);
        setError(null);
      }
    } catch (err: any) {
      if (mountedRef.current) {
        setLoading(false);
        setError(err?.message || 'Unable to reach VEYA server');
      }
    }
  }, [serverUrl, roomCode]);

  // WebSocket + Polling Fallback
  useEffect(() => {
    if (!storageLoaded) return;

    let cancelled = false;
    fetchRoom();

    const connectWs = () => {
      if (cancelled) return;
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }

      try {
        const wsUrl = toWebSocketUrl(serverUrl, roomCode, role, memberId, memberName);
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;
        if (mountedRef.current) setStatus('connecting');

        ws.onopen = () => {
          if (cancelled || !mountedRef.current) return;
          setStatus('live');
          setError(null);
          if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = setInterval(() => {
            if (ws.readyState === 1) {
              ws.send(JSON.stringify({ type: 'PING' }));
            }
          }, 20000);
        };

        ws.onmessage = (event) => {
          if (cancelled || !mountedRef.current) return;
          try {
            const msg = JSON.parse(String(event.data));
            if ((msg.type === 'STATE_SYNC' || msg.type === 'PRESENCE_UPDATE') && msg.room) {
              setRoom(msg.room);
              setLoading(false);
              setError(null);
            }
          } catch {
            // ignore non-JSON messages
          }
        };

        ws.onerror = () => {
          if (!cancelled && mountedRef.current) {
            setStatus('polling');
          }
        };

        ws.onclose = () => {
          if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current);
            pingIntervalRef.current = null;
          }
          if (!cancelled && mountedRef.current) {
            setStatus('polling');
            reconnectTimerRef.current = setTimeout(connectWs, 3000);
          }
        };
      } catch {
        if (mountedRef.current) setStatus('polling');
      }
    };

    connectWs();

    const pollInterval = setInterval(() => {
      if (!wsRef.current || wsRef.current.readyState !== 1) {
        fetchRoom();
      }
    }, 3500);

    return () => {
      cancelled = true;
      clearInterval(pollInterval);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [storageLoaded, serverUrl, roomCode, role, memberId, memberName, fetchRoom]);

  const setRoomCode = useCallback(async (nextCode: string) => {
    const normalized =
      nextCode
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '') || 'VEYA-101';
    setRoomCodeState(normalized);
    try {
      await AsyncStorage.setItem(ROOM_KEY, normalized);
    } catch {
      // ignore
    }
  }, []);

  const setServerUrl = useCallback(async (nextUrl: string) => {
    const clean = nextUrl.trim().replace(/\/$/, '') || getDefaultServerUrl();
    setServerUrlState(clean);
    try {
      await AsyncStorage.setItem(SERVER_KEY, clean);
    } catch {
      // ignore
    }
  }, []);

  const sendAction = useCallback(
    async (type: string, payload: Record<string, any> = {}) => {
      try {
        const res = await fetch(`${serverUrl}/api/sync/room/${encodeURIComponent(roomCode)}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type,
            payload: {
              actorRole: role,
              actorId: memberId,
              actorName: memberName,
              ...payload,
            },
          }),
        });
        const data = await res.json();
        if (mountedRef.current && data.room) {
          setRoom(data.room);
          if (data.meta?.newCode) {
            setRoomCodeState(data.meta.newCode);
            AsyncStorage.setItem(ROOM_KEY, data.meta.newCode).catch(() => {});
          }
          setError(data.error || null);
        }
        return data;
      } catch (err: any) {
        if (mountedRef.current) {
          setError(err?.message || 'Action sync failed');
        }
        throw err;
      }
    },
    [serverUrl, roomCode, role, memberId, memberName]
  );

  const sendVoiceQuery = useCallback(
    async (query: string, language: LanguageCode): Promise<VoiceQueryResult> => {
      const res = await fetch(`${serverUrl}/api/sync/room/${encodeURIComponent(roomCode)}/voice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, language }),
      });
      const data = await res.json();
      if (mountedRef.current && data.room) {
        setRoom(data.room);
      }
      return data;
    },
    [serverUrl, roomCode]
  );

  const fetchWhatsappSummary = useCallback(async (): Promise<string> => {
    const res = await fetch(`${serverUrl}/api/sync/room/${encodeURIComponent(roomCode)}/summary`);
    const data = await res.json();
    return data.summary || '';
  }, [serverUrl, roomCode]);

  return {
    room,
    loading,
    status,
    error,
    roomCode,
    serverUrl,
    setRoomCode,
    setServerUrl,
    sendAction,
    sendVoiceQuery,
    fetchWhatsappSummary,
    refreshNow: fetchRoom,
  };
}
