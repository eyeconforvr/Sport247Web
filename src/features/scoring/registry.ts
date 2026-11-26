import type { ComponentType } from 'react';
import type { ScoreSignal } from './detector';
import { FootballScene, BasketballScene, GenericScene } from './scenes';
export const animationRegistry: Record<ScoreSignal['event'], ComponentType<ScoreSignal>> = {
  goal: FootballScene,
  basket: BasketballScene,
  score: GenericScene,
};
