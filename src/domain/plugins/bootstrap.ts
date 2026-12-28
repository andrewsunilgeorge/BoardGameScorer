import { genericGameMode } from './generic/genericPlugin';
import { gameModeRegistry } from './registry';

let initialized = false;

/**
 * Registers built-in Phase 1 and future Phase 2 game mode plugins.
 */
export function registerBuiltInGameModes(): void {
  if (initialized) return;
  gameModeRegistry.register(genericGameMode);
  initialized = true;
}
