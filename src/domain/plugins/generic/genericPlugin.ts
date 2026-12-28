import { checkDefaultTargetScore } from '../../ranking';
import type { GameModePlugin } from '../types';
import { GenericRoundEntry } from './GenericRoundEntry';

export const genericGameMode: GameModePlugin = {
  id: 'generic',
  i18nNamespace: 'common',
  nameKey: 'modes.generic.name',
  descriptionKey: 'modes.generic.description',
  defaultRules: {
    winCondition: 'highest',
    startingScore: 0,
    targetScore: null,
  },
  defaultModeConfig: {},
  allowRuleOverrides: {
    winCondition: true,
    startingScore: true,
    targetScore: true,
  },
  allowInlineQuickAdjust: true,
  RoundEntryComponent: GenericRoundEntry,
  checkEndGame: checkDefaultTargetScore,
};
