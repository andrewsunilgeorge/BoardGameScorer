import type { GameModePlugin } from './types';

class GameModeRegistry {
  private readonly plugins = new Map<string, GameModePlugin>();

  register(plugin: GameModePlugin): void {
    this.plugins.set(plugin.id, plugin);
  }

  get(id: string): GameModePlugin | undefined {
    return this.plugins.get(id);
  }

  getOrDefault(id: string): GameModePlugin {
    const found = this.plugins.get(id) ?? this.plugins.get('generic');
    if (!found) {
      throw new Error(`No game mode registered for "${id}" and default "generic" mode is missing.`);
    }
    return found;
  }

  list(): GameModePlugin[] {
    return Array.from(this.plugins.values());
  }
}

export const gameModeRegistry = new GameModeRegistry();
