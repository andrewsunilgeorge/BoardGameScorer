import type { GameModePlugin } from '../types';
import { SkullKingConfigComponent } from './SkullKingConfig';
import { SkullKingScoreboard } from './SkullKingScoreboard';
import {
  checkSkullKingEndGame,
  DEFAULT_SKULL_KING_CONFIG,
  type SkullKingEntryMetadata,
} from './scoring';

export const skullKingGameMode: GameModePlugin = {
  id: 'skull-king',
  i18nNamespace: 'common',
  nameKey: 'modes.skullKing.name',
  descriptionKey: 'modes.skullKing.description',
  defaultRules: {
    winCondition: 'highest',
    startingScore: 0,
    targetScore: null,
  },
  defaultModeConfig: { ...DEFAULT_SKULL_KING_CONFIG },
  allowRuleOverrides: {
    winCondition: false,
    startingScore: false,
    targetScore: false,
  },
  allowInlineQuickAdjust: false,
  ConfigComponent: SkullKingConfigComponent,
  ScoreboardComponent: SkullKingScoreboard,
  checkEndGame: checkSkullKingEndGame,
  formatEntrySummary: (entry, t) => {
    const meta = entry.metadata as Partial<SkullKingEntryMetadata> | undefined;
    if (!meta || typeof meta.bid !== 'number' || typeof meta.tricks !== 'number') {
      return '';
    }
    const base = t('skullKing.historySummary', {
      bid: meta.bid,
      tricks: meta.tricks,
    });
    if (meta.appliedBonus && meta.appliedBonus > 0) {
      return `${base} · ${t('skullKing.historyBonus', { bonus: meta.appliedBonus })}`;
    }
    return base;
  },
};
