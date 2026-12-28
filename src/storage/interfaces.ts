import type { AppSettings, GameSession, Player, PlayerGroup } from '../domain/models';

export interface PlayerRepository {
  list(): Promise<Player[]>;
  getById(id: string): Promise<Player | undefined>;
  create(name: string): Promise<Player>;
  rename(id: string, name: string): Promise<Player>;
  delete(id: string): Promise<void>;
}

export interface GroupRepository {
  list(): Promise<PlayerGroup[]>;
  getById(id: string): Promise<PlayerGroup | undefined>;
  create(name: string, playerIds: string[]): Promise<PlayerGroup>;
  update(id: string, patch: { name?: string; playerIds?: string[] }): Promise<PlayerGroup>;
  delete(id: string): Promise<void>;
}

export interface GameSessionRepository {
  getActive(): Promise<GameSession | undefined>;
  listCompleted(): Promise<GameSession[]>;
  getById(id: string): Promise<GameSession | undefined>;
  save(session: GameSession): Promise<GameSession>;
  delete(id: string): Promise<void>;
}

export interface SettingsRepository {
  get(): Promise<AppSettings>;
  update(patch: Partial<Omit<AppSettings, 'id' | 'updatedAt'>>): Promise<AppSettings>;
}

export interface StorageProvider {
  players: PlayerRepository;
  groups: GroupRepository;
  sessions: GameSessionRepository;
  settings: SettingsRepository;
}
