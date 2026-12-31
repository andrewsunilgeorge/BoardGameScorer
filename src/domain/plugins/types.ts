import type { ComponentType } from 'react';
import type { GameRules, GameSession, ScoreEntry } from '../models';

export interface RoundEntryProps {
  session: GameSession;
  roundNumber: number;
  onCommitRound: (entries: Omit<ScoreEntry, 'id' | 'createdAt'>[]) => void;
  onCancel: () => void;
}

export interface ModeConfigProps {
  config: Record<string, unknown>;
  onChange: (nextConfig: Record<string, unknown>) => void;
}

export interface EndGameCheckResult {
  shouldPromptEnd: boolean;
  reasonKey?: string;
  leadingPlayerIds: string[];
}

export interface ScoreboardProps {
  session: GameSession;
  onUpdateSession: (next: GameSession) => Promise<void>;
  onFinishGame: (completed: GameSession) => Promise<void>;
  onAbandonGame: (sessionId: string) => Promise<void>;
}

export interface GameModePlugin {
  /** Unique stable identifier (e.g., 'generic', 'skull-king', 'flip7', 'skyjo', 'uno') */
  id: string;

  /** i18n namespace & keys (supports 'en', 'fr', and future locales) */
  i18nNamespace: string;
  nameKey: string;
  descriptionKey: string;

  /** Default rules pre-filled in New Game Setup */
  defaultRules: GameRules;
  defaultModeConfig: Record<string, unknown>;

  /** Whether users may override core rules in setup */
  allowRuleOverrides?: {
    winCondition?: boolean;
    startingScore?: boolean;
    targetScore?: boolean;
  };

  /** Whether inline quick +/- buttons on player cards are enabled in this mode */
  allowInlineQuickAdjust: boolean;

  /** Optional custom setup controls for game-specific variants */
  ConfigComponent?: ComponentType<ModeConfigProps>;

  /** Optional custom full scoreboard component (defaults to ActiveScoreboard if omitted) */
  ScoreboardComponent?: ComponentType<ScoreboardProps>;

  /** Custom Round Entry / Calculator UI */
  RoundEntryComponent?: ComponentType<RoundEntryProps>;

  /** Optional cross-player round validation & transformation hook */
  computeRoundEntries?: (
    rawEntries: Omit<ScoreEntry, 'id' | 'createdAt'>[],
    session: GameSession,
  ) => Omit<ScoreEntry, 'id' | 'createdAt'>[];

  /** Evaluates whether the game's end condition has been reached */
  checkEndGame?: (session: GameSession) => EndGameCheckResult;

  /** Optional custom ranking / tie-breaker hook (e.g., Akropolis Stones tie-breaker) */
  rankPlayers?: (session: GameSession) => import('../models').RankedPlayer[];

  /** Optional custom formatter for structured ScoreEntry.metadata in history */
  formatEntrySummary?: (
    entry: ScoreEntry,
    t: (key: string, opts?: Record<string, unknown>) => string,
  ) => string;
}
