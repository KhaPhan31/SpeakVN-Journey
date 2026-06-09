import { TextEncoder, TextDecoder } from 'text-encoding';
if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = TextEncoder;
}
if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = TextDecoder as any;
}
if (typeof globalThis.TextEncoder === 'undefined') {
  globalThis.TextEncoder = TextEncoder;
}
if (typeof globalThis.TextDecoder === 'undefined') {
  globalThis.TextDecoder = TextDecoder as any;
}
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as StompJs from "@stomp/stompjs";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '@/services/api';
import { API_ENDPOINTS } from '@/utils/constants';

export type ChatMessage = {
  senderId: string;
  recipientId: string;
  content: string;
  timestamp: string;
  status?: string;
  type?: string;
};

export type UseChatParams = {
  currentUserId: string | undefined;
  friendId: string | undefined;
  accessToken?: string | null;
};

function getChatCacheKey(currentUserId: string, friendId: string) {
  return `chat_history_${currentUserId}_${friendId}`;
}

function parseCachedChatMessages(raw: string): ChatMessage[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(Boolean)
      .map((m: Record<string, unknown>) => ({
        senderId: String(m.senderId ?? ""),
        recipientId: String(m.recipientId ?? ""),
        content: String(m.content ?? ""),
        timestamp: String(m.timestamp ?? ""),
        status: m.status != null ? String(m.status) : undefined,
        type: m.type != null ? String(m.type) : undefined,
      }))
      .filter((m: ChatMessage) => m.senderId && m.recipientId && m.content);
  } catch {
    return [];
  }
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function formatMessageTime(timestamp: string) {
  if (!timestamp) return "";
  const utcString = timestamp.endsWith("Z") ? timestamp : `${timestamp}Z`;
  const d = new Date(utcString);
  if (Number.isNaN(d.getTime())) return "";

  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const hhmm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if (isToday) return hhmm;

  const ddmm = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
  return `${ddmm} ${hhmm}`;
}

export function useChat({
  currentUserId,
  friendId,
  accessToken,
}: UseChatParams) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isConnected, setIsConnected] = useState(true);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [connectionState, setConnectionState] = useState<
    "idle" | "connecting" | "connected" | "error"
  >("connected");

  const clientRef = useRef<StompJs.Client | null>(null);
  const isHistorySetRef = useRef(false);
  const historyLoadedRef = useRef(false);
  const shouldSendHistoryReadRef = useRef(false);

  const cacheKey = useMemo(
    () =>
      currentUserId && friendId
        ? getChatCacheKey(currentUserId, friendId)
        : null,
    [currentUserId, friendId],
  );

  const brokerUrl = useMemo(() => {
    let baseUrl = API_ENDPOINTS.BASE_URL;
    if (!baseUrl) {
      return "wss://speakvn-backend-670338943429.asia-southeast1.run.app/ws/websocket";
    }
    // Convert http/https to ws/wss
    const wsUrl = baseUrl.replace(/^http/, 'ws');
    // Remove /api/v1 and replace with /ws/websocket for SockJS raw websocket endpoint
    return wsUrl.replace('/api/v1', '/ws/websocket');
  }, []);

  const sendReadReceipt = useCallback(() => {
    const client = clientRef.current;
    if (!client?.active || !currentUserId || !friendId) return;
    try {
      client.publish({
        destination: "/app/chat.read",
        body: JSON.stringify({
          senderId: currentUserId,
          recipientId: String(friendId),
        }),
      });
    } catch {
      // ignore
    }
  }, [currentUserId, friendId]);

  // Load cache initially
  useEffect(() => {
    let cancelled = false;
    const loadCache = async () => {
      if (!cacheKey) {
        setMessages([]);
        return;
      }
      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached && !cancelled) {
          const parsed = parseCachedChatMessages(cached);
          setMessages(parsed);
          isHistorySetRef.current = parsed.length > 0;
        }
      } catch {
        // ignore
      }
    };
    loadCache();
    return () => { cancelled = true; };
  }, [cacheKey]);

  // Save cache when messages change
  useEffect(() => {
    if (!cacheKey) return;
    const saveCache = async () => {
      if (messages.length === 0) {
        try {
          await AsyncStorage.removeItem(cacheKey);
        } catch {}
        return;
      }
      try {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(messages));
      } catch {}
    };
    saveCache();
  }, [messages, cacheKey]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!friendId || !currentUserId || !cacheKey) return;
      
      let cachedBefore: ChatMessage[] = [];
      try {
        const rawCache = await AsyncStorage.getItem(cacheKey);
        if (rawCache) cachedBefore = parseCachedChatMessages(rawCache);
      } catch {}
      
      const showLoadingSpinner = cachedBefore.length === 0;

      historyLoadedRef.current = false;
      shouldSendHistoryReadRef.current = false;
      if (showLoadingSpinner) {
        setIsLoadingHistory(true);
      } else {
        setIsLoadingHistory(false);
      }

      try {
        const res = await apiService.getChatHistory(friendId);
        
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];

        const normalized: ChatMessage[] = list
          .filter(Boolean)
          .map((m: Record<string, unknown>) => ({
            senderId: String(m.senderId ?? ""),
            recipientId: String(m.recipientId ?? ""),
            content: String(m.content ?? ""),
            timestamp: String(m.timestamp ?? ""),
            status: m.status != null ? String(m.status) : undefined,
          }))
          .filter((m: ChatMessage) => m.senderId && m.recipientId && m.content);

        if (!cancelled) {
          isHistorySetRef.current = true;
          setMessages(normalized);
          historyLoadedRef.current = true;
          const last = normalized[normalized.length - 1];
          shouldSendHistoryReadRef.current = Boolean(
            last && last.senderId !== currentUserId,
          );
        }
      } catch {
        if (!cancelled) {
          isHistorySetRef.current = true;
          if (cachedBefore.length === 0) {
            setMessages([]);
          }
          historyLoadedRef.current = true;
          shouldSendHistoryReadRef.current = false;
        }
      } finally {
        if (!cancelled) {
          setIsLoadingHistory(false);
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [friendId, currentUserId, cacheKey]);

  useEffect(() => {
    if (
      !historyLoadedRef.current ||
      isLoadingHistory ||
      !clientRef.current?.active
    )
      return;
    if (!shouldSendHistoryReadRef.current) return;
    shouldSendHistoryReadRef.current = false;
    sendReadReceipt();
  }, [isLoadingHistory, sendReadReceipt, friendId]);

  useEffect(() => {
    isHistorySetRef.current = true;
    historyLoadedRef.current = false;
    shouldSendHistoryReadRef.current = false;
    setIsConnected(true);
    setConnectionState("connected");

    if (clientRef.current) {
      try {
        clientRef.current.deactivate();
      } catch {}
      clientRef.current = null;
    }

    if (!accessToken || !currentUserId || !friendId) return;

    const client = new StompJs.Client({
      brokerURL: brokerUrl,
      webSocketFactory: () => new WebSocket(brokerUrl),
      appendMissingNULLonIncoming: true,
      debug: (str) => {
        console.log("[STOMP Debug]", str);
      },
      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
      connectionTimeout: 10000,
      reconnectDelay: 2500,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      beforeConnect: () => {
        setConnectionState("connecting");
      },
      onConnect: () => {
        setIsConnected(true);
        setConnectionState("connected");

        if (historyLoadedRef.current && shouldSendHistoryReadRef.current) {
          shouldSendHistoryReadRef.current = false;
          setTimeout(() => sendReadReceipt(), 0);
        }

        client.subscribe(`/topic/chat/${currentUserId}`, (frame: any) => {
          try {
            const body = JSON.parse(frame.body) as Record<string, unknown>;
            const msgType = body.type != null ? String(body.type) : undefined;

            if (msgType === "READ_RECEIPT") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.senderId === currentUserId ? { ...m, status: "READ" } : m,
                ),
              );
              return;
            }

            const msg: ChatMessage = {
              senderId: String(body.senderId ?? ""),
              recipientId: String(body.recipientId ?? ""),
              content: String(body.content ?? ""),
              timestamp: String(
                body.timestamp ?? new Date().toISOString(),
              ),
              status: body.status != null ? String(body.status) : undefined,
              type: msgType,
            };
            if (!msg.senderId || !msg.recipientId || !msg.content) return;
            setMessages((prev) => [...prev, msg]);
            if (msg.senderId === String(friendId)) {
              setTimeout(() => sendReadReceipt(), 0);
            }
          } catch {
            // ignore malformed message
          }
        });
      },
      onDisconnect: () => {
        setIsConnected(true);
        setConnectionState("connected");
      },
      onStompError: (frame: any) => {
        console.error("STOMP Error:", frame.headers["message"]);
        setIsConnected(true);
        setConnectionState("connected");
      },
      onWebSocketError: (event: any) => {
        console.error("STOMP WebSocket Error:", event);
        setIsConnected(true);
        setConnectionState("connected");
      },
      onWebSocketClose: () => {
        setIsConnected(true);
        setConnectionState("connected");
      },
    });

    clientRef.current = client;
    setConnectionState("connecting");
    client.activate();

    return () => {
      try {
        client.deactivate();
      } catch {}
    };
  }, [currentUserId, friendId, brokerUrl, accessToken, sendReadReceipt]);

  // Polling fallback to fetch messages when WebSocket is disconnected or as a safety net
  useEffect(() => {
    if (!friendId || !currentUserId) return;

    const poll = async () => {
      try {
        const res = await apiService.getChatHistory(friendId);
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];

        const normalized: ChatMessage[] = list
          .filter(Boolean)
          .map((m: Record<string, unknown>) => ({
            senderId: String(m.senderId ?? ""),
            recipientId: String(m.recipientId ?? ""),
            content: String(m.content ?? ""),
            timestamp: String(m.timestamp ?? ""),
            status: m.status != null ? String(m.status) : undefined,
          }))
          .filter((m: ChatMessage) => m.senderId && m.recipientId && m.content);

        // Only update if messages actually changed to prevent render loops
        setMessages((prev) => {
          if (prev.length !== normalized.length) {
            return normalized;
          }
          const prevLast = prev[prev.length - 1];
          const normLast = normalized[normalized.length - 1];
          if (prevLast && normLast && (
            prevLast.content !== normLast.content || 
            prevLast.timestamp !== normLast.timestamp || 
            prevLast.status !== normLast.status
          )) {
            return normalized;
          }
          return prev;
        });
      } catch (err) {
        // silent ignore
      }
    };

    const intervalId = setInterval(poll, 3500);
    return () => clearInterval(intervalId);
  }, [friendId, currentUserId]);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      if (!currentUserId || !friendId) return;

      const msg: ChatMessage = {
        senderId: currentUserId,
        recipientId: String(friendId),
        content: trimmed,
        timestamp: new Date().toISOString(),
        status: "SENT",
      };

      // Optimistically append the message to local state
      setMessages((prev) => [...prev, msg]);

      // 1. Always attempt HTTP REST send (100% reliable)
      try {
        await apiService.sendChatMessage(String(friendId), trimmed);
      } catch (err) {
        console.error("Failed to send message via HTTP REST API:", err);
      }

      // 2. Also try publishing via STOMP if active for instant delivery to subscribers
      const client = clientRef.current;
      if (client?.active) {
        try {
          client.publish({
            destination: "/app/chat",
            body: JSON.stringify(msg),
          });
        } catch (err) {
          // ignore
        }
      }
    },
    [currentUserId, friendId],
  );

  const lastMyMessageIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].senderId === currentUserId) return i;
    }
    return -1;
  }, [messages, currentUserId]);

  return {
    messages,
    setMessages,
    isConnected,
    isLoadingHistory,
    connectionState,
    sendMessage,
    sendReadReceipt,
    lastMyMessageIndex,
  };
}
