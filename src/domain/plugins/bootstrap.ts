import { akropolisGameMode } from './akropolis/akropolisPlugin';
import { fiveCrownsGameMode } from './fiveCrowns/fiveCrownsPlugin';
import { genericGameMode } from './generic/genericPlugin';
import { gameModeRegistry } from './registry';
import { skullKingGameMode } from './skullKing/skullKingPlugin';

let initialized = false;

/**
 * Registers built-in Phase 1 and Phase 2 game mode plugins.
 */
export function registerBuiltInGameModes(): void {
  if (initialized) return;
  gameModeRegistry.register(genericGameMode);
  gameModeRegistry.register(skullKingGameMode);
  gameModeRegistry.register(akropolisGameMode);
  gameModeRegistry.register(fiveCrownsGameMode);
  initialized = true;
}
