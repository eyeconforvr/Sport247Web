import { createContext, useContext } from 'react';
import type { ScoreSignal } from '../scoring/detector';
export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'polling';
export const LiveContext = createContext<{
  status: ConnectionStatus;
  note: string;
  signals: ScoreSignal[];
}>({ status: 'connecting', note: 'Opening live connection', signals: [] });
export const useLive = () => useContext(LiveContext);
