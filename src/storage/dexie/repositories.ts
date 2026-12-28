import type { AppSettings, GameSession, Player, PlayerGroup } from '../../domain/models';
import type {
  GameSessionRepository,
  GroupRepository,
  PlayerRepository,
  SettingsRepository,
  StorageProvider,
} from '../interfaces';
import { db } from './db';

const nowIso = () => new Date().toISOString();

const defaultSettings = (): AppSettings => ({
  id: 'default',
  locale: 'auto',
  theme: 'system',
  updatedAt: nowIso(),
});

class DexiePlayerRepository implements PlayerRepository {
  async list(): Promise<Player[]> {
    return db.players.orderBy('name').toArray();
  }

  async getById(id: string): Promise<Player | undefined> {
    return db.players.get(id);
  }

  async create(name: string): Promise<Player> {
    const trimmed = name.trim();
    const ts = nowIso();
    const player: Player = {
      id: crypto.randomUUID(),
      name: trimmed,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.players.add(player);
    return player;
  }

  async rename(id: string, name: string): Promise<Player> {
    const existing = await db.players.get(id);
    if (!existing) throw new Error(`Player ${id} not found`);
    const updated: Player = {
      ...existing,
      name: name.trim(),
      updatedAt: nowIso(),
    };
    await db.players.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await db.transaction('rw', db.players, db.groups, async () => {
      await db.players.delete(id);
      const groups = await db.groups.toArray();
      for (const group of groups) {
        if (group.playerIds.includes(id)) {
          await db.groups.put({
            ...group,
            playerIds: group.playerIds.filter((pid) => pid !== id),
            updatedAt: nowIso(),
          });
        }
      }
    });
  }
}

class DexieGroupRepository implements GroupRepository {
  async list(): Promise<PlayerGroup[]> {
    return db.groups.orderBy('name').toArray();
  }

  async getById(id: string): Promise<PlayerGroup | undefined> {
    return db.groups.get(id);
  }

  async create(name: string, playerIds: string[]): Promise<PlayerGroup> {
    const ts = nowIso();
    const group: PlayerGroup = {
      id: crypto.randomUUID(),
      name: name.trim(),
      playerIds: Array.from(new Set(playerIds)),
      createdAt: ts,
      updatedAt: ts,
    };
    await db.groups.add(group);
    return group;
  }

  async update(
    id: string,
    patch: { name?: string; playerIds?: string[] },
  ): Promise<PlayerGroup> {
    const existing = await db.groups.get(id);
    if (!existing) throw new Error(`Group ${id} not found`);
    const updated: PlayerGroup = {
      ...existing,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      playerIds:
        patch.playerIds !== undefined ? Array.from(new Set(patch.playerIds)) : existing.playerIds,
      updatedAt: nowIso(),
    };
    await db.groups.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await db.groups.delete(id);
  }
}

class DexieGameSessionRepository implements GameSessionRepository {
  async getActive(): Promise<GameSession | undefined> {
    return db.sessions.where('status').equals('active').first();
  }

  async listCompleted(): Promise<GameSession[]> {
    const completed = await db.sessions.where('status').equals('completed').toArray();
    return completed.sort((a, b) =>
      (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt),
    );
  }

  async getById(id: string): Promise<GameSession | undefined> {
    return db.sessions.get(id);
  }

  async save(session: GameSession): Promise<GameSession> {
    const updated: GameSession = {
      ...session,
      updatedAt: nowIso(),
    };
    await db.sessions.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await db.sessions.delete(id);
  }
}

class DexieSettingsRepository implements SettingsRepository {
  async get(): Promise<AppSettings> {
    const existing = await db.settings.get('default');
    if (existing) return existing;
    const created = defaultSettings();
    await db.settings.put(created);
    return created;
  }

  async update(patch: Partial<Omit<AppSettings, 'id' | 'updatedAt'>>): Promise<AppSettings> {
    const current = await this.get();
    const updated: AppSettings = {
      ...current,
      ...patch,
      id: 'default',
      updatedAt: nowIso(),
    };
    await db.settings.put(updated);
    return updated;
  }
}

export const storage: StorageProvider = {
  players: new DexiePlayerRepository(),
  groups: new DexieGroupRepository(),
  sessions: new DexieGameSessionRepository(),
  settings: new DexieSettingsRepository(),
};
