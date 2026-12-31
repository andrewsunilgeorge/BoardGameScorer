import type { GameModePlugin } from '../types';
import { AkropolisConfigComponent } from './AkropolisConfig';
import { AkropolisScoreboard } from './AkropolisScoreboard';
import {
  DEFAULT_AKROPOLIS_CONFIG,
  rankAkropolisPlayers,
  type AkropolisEntryMetadata,
} from './scoring';

export const akropolisGameMode: GameModePlugin = {
  id: 'akropolis',
  i18nNamespace: 'common',
  nameKey: 'modes.akropolis.name',
  descriptionKey: 'modes.akropolis.description',
  defaultRules: {
    winCondition: 'highest',
    startingScore: 0,
    targetScore: null,
  },
  defaultModeConfig: { ...DEFAULT_AKROPOLIS_CONFIG },
  allowRuleOverrides: {
    winCondition: false,
    startingScore: false,
    targetScore: false,
  },
  allowInlineQuickAdjust: false,
  ConfigComponent: AkropolisConfigComponent,
  ScoreboardComponent: AkropolisScoreboard,
  rankPlayers: rankAkropolisPlayers,
  formatEntrySummary: (entry, t) => {
    const meta = entry.metadata as Partial<AkropolisEntryMetadata> | undefined;
    if (!meta?.category) return '';
    const catLabel = t(`akropolis.categories.${meta.category}`);
    if (meta.category === 'stones') {
      const count = meta.stonesCount ?? 0;
      const mult = meta.pointsPerStone ?? 1;
      return `${catLabel}: ${count} × ${mult}`;
    }
    const doubled = meta.housesDoubled ? ' × 2' : '';
    return `${catLabel}: ${meta.districtValue ?? 0} × ${meta.stars ?? 0}${doubled}`;
  },
};
