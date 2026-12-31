export type WinCondition = 'highest' | 'lowest';
export type GameStatus = 'active' | 'completed';
export type ThemePreference = 'system' | 'light' | 'dark';
export type SupportedLocale = 'en' | 'fr';
export type LocalePreference = SupportedLocale | 'auto';

export interface Player {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlayerGroup {
  id: string;
  name: string;
  playerIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GamePlayer {
  playerId: string;
  nameSnapshot: string;
  isGuest: boolean;
  seatOrder: number;
}

export interface ScoreEntry {
  id: string;
  roundNumber: number;
  playerId: string;
  delta: number;
  note?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface GameRules {
  winCondition: WinCondition;
  startingScore: number;
  targetScore: number | null;
}

export interface GameSession {
  id: string;
  gameModeId: string;
  title?: string;
  groupId?: string | null;
  groupNameSnapshot?: string;
  status: GameStatus;
  rules: GameRules;
  modeConfig: Record<string, unknown>;
  players: GamePlayer[];
  entries: ScoreEntry[];
  winnerIds: string[];
  playedDate?: string;
  startedAt: string;
  completedAt?: string | null;
  updatedAt: string;
}

export interface AppSettings {
  id: 'default';
  locale: LocalePreference;
  theme: ThemePreference;
  updatedAt: string;
}

export interface RankedPlayer {
  player: GamePlayer;
  score: number;
  rank: number;
  isTied: boolean;
  entryCount: number;
  lastDelta: number | null;
}
