import { useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LiveContext } from './context';
import type { ConnectionStatus } from './context';
import { keys, cacheMatch, cacheEvent } from '../../api/query';
import { websocketUrl } from '../../api/config';
import { liveMessageSchema } from '../../api/types';
import type { Match } from '../../api/types';
import { ScoreDetector } from '../scoring/detector';
import type { ScoreSignal } from '../scoring/detector';
import { tokens } from '../../theme/tokens';
export function LiveProvider({ children }: PropsWithChildren) {
  const client = useQueryClient();
  const detector = useRef(new ScoreDetector());
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [note, setNote] = useState('Opening live connection');
  const [signals, setSignals] = useState<ScoreSignal[]>([]);
  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const unsubscribe = client.getQueryCache().subscribe((event) => {
      if (
        event.type !== 'updated' ||
        event.query.queryKey[0] !== 'matches' ||
        !event.query.state.data
      )
        return;
      const next = detector.current.observe(event.query.state.data as Match[]);
      if (!next.length) return;
      setSignals((previous) => [...previous, ...next]);
      const timer = setTimeout(() => {
        setSignals((previous) =>
          previous.filter((item) => !next.some((signal) => signal.id === item.id)),
        );
        timers.delete(timer);
      }, tokens.motion.score);
      timers.add(timer);
    });
    return () => {
      unsubscribe();
      for (const timer of timers) clearTimeout(timer);
    };
  }, [client]);
  useEffect(() => {
    let socket: WebSocket | undefined;
    let disposed = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    let heartbeat: ReturnType<typeof setTimeout>;
    const subscriptions = new Set<number>();
    function subscribe() {
      if (socket?.readyState !== WebSocket.OPEN) return;
      const matches = client.getQueryData<Match[]>(keys.matches) ?? [];
      const wanted = new Set(matches.map((match) => match.id));
      for (const id of subscriptions)
        if (!wanted.has(id)) {
          socket.send(JSON.stringify({ type: 'unsubscribe', matchId: id }));
          subscriptions.delete(id);
        }
      for (const id of wanted)
        if (!subscriptions.has(id)) {
          socket.send(JSON.stringify({ type: 'subscribe', matchId: id }));
          subscriptions.add(id);
        }
    }
    const unsubscribe = client.getQueryCache().subscribe((event) => {
      if (event.query.queryKey[0] === 'matches') subscribe();
    });
    function connect() {
      if (disposed) return;
      setStatus(attempts ? 'reconnecting' : 'connecting');
      try {
        socket = new WebSocket(websocketUrl());
      } catch {
        reconnect();
        return;
      }
      heartbeat = setTimeout(() => socket?.close(), 15000);
      socket.onmessage = (event) => {
        let raw: unknown;
        try {
          raw = JSON.parse(String(event.data));
        } catch {
          setNote('An invalid live message was ignored. REST refresh remains available.');
          return;
        }
        const parsed = liveMessageSchema.safeParse(raw);
        if (!parsed.success) {
          setNote('A live message did not match the API contract.');
          return;
        }
        const message = parsed.data;
        if (message.type === 'welcome') {
          clearTimeout(heartbeat);
          attempts = 0;
          subscriptions.clear();
          setStatus('connected');
          setNote('WebSocket connected · provider freshness is shown per match');
          subscribe();
          void client.invalidateQueries({ queryKey: keys.matches });
          void client.invalidateQueries({ queryKey: ['commentary'] });
        } else if (message.type === 'match_created' || message.type === 'match_updated') {
          void client
            .cancelQueries({ queryKey: keys.matches })
            .then(() => cacheMatch(message.data, client));
        } else if (message.type === 'commentary' || message.type === 'commentary_updated') {
          void client
            .cancelQueries({ queryKey: keys.events(message.data.matchId) })
            .then(() => cacheEvent(message.data, client));
        } else if (message.type === 'error') setNote(message.message);
      };
      socket.onerror = () => {
        setNote('Live connection interrupted. Automatic REST refresh is available.');
      };
      socket.onclose = () => {
        clearTimeout(heartbeat);
        if (!disposed) reconnect();
      };
    }
    function reconnect() {
      attempts++;
      setStatus('polling');
      setNote('REST fallback active · reconnecting automatically');
      subscriptions.clear();
      timer = setTimeout(
        connect,
        Math.min(
          tokens.motion.reconnectMax,
          tokens.motion.reconnectBase * 2 ** Math.min(attempts, 5),
        ),
      );
    }
    timer = setTimeout(connect, 0);
    return () => {
      disposed = true;
      clearTimeout(timer);
      clearTimeout(heartbeat);
      unsubscribe();
      socket?.close();
    };
  }, [client]);
  return <LiveContext.Provider value={{ status, note, signals }}>{children}</LiveContext.Provider>;
}
