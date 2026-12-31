import type { GameModePlugin } from '../types';
import { FiveCrownsConfigComponent } from './FiveCrownsConfig';
import { FiveCrownsScoreboard } from './FiveCrownsScoreboard';
import {
  checkFiveCrownsEndGame,
  DEFAULT_FIVE_CROWNS_CONFIG,
  getRankTranslationKey,
  type FiveCrownsEntryMetadata,
} from './scoring';

export const fiveCrownsGameMode: GameModePlugin = {
  id: 'five-crowns',
  i18nNamespace: 'common',
  nameKey: 'modes.fiveCrowns.name',
  descriptionKey: 'modes.fiveCrowns.description',
  defaultRules: {
    winCondition: 'lowest',
    startingScore: 0,
    targetScore: null,
  },
  defaultModeConfig: { ...DEFAULT_FIVE_CROWNS_CONFIG },
  allowRuleOverrides: {
    winCondition: false,
    startingScore: false,
    targetScore: false,
  },
  allowInlineQuickAdjust: false,
  ConfigComponent: FiveCrownsConfigComponent,
  ScoreboardComponent: FiveCrownsScoreboard,
  checkEndGame: checkFiveCrownsEndGame,
  formatEntrySummary: (entry, t) => {
    const meta = entry.metadata as Partial<FiveCrownsEntryMetadata> | undefined;
    if (!meta || typeof meta.wildRank !== 'number') return '';
    const wildKey = getRankTranslationKey(meta.wildRank as 3);
    const wildLabel = wildKey.startsWith('fiveCrowns.') ? t(wildKey) : wildKey;
    if (meta.wentOut || entry.delta === 0) {
      return `${t('fiveCrowns.outBadge')} · ${t('fiveCrowns.wildShort')}: ${wildLabel}`;
    }
    if (meta.cards && meta.cards.length > 0) {
      const cardList = meta.cards
        .map((c) => {
          const k = getRankTranslationKey(c);
          return k.startsWith('fiveCrowns.') ? t(k) : k;
        })
        .join(', ');
      return `${cardList} (${t('fiveCrowns.wildShort')}: ${wildLabel})`;
    }
    return `${t('fiveCrowns.wildShort')}: ${wildLabel}`;
  },
};
