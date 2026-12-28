import Dexie, { type Table } from 'dexie';
import type { AppSettings, GameSession, Player, PlayerGroup } from '../../domain/models';

export class BoardGameScorerDB extends Dexie {
  players!: Table<Player, string>;
  groups!: Table<PlayerGroup, string>;
  sessions!: Table<GameSession, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('BoardGameScorerDB');
    this.version(1).stores({
      players: 'id, name, createdAt',
      groups: 'id, name, createdAt',
      sessions: 'id, status, gameModeId, groupId, startedAt, completedAt',
      settings: 'id',
    });
  }
}

export const db = new BoardGameScorerDB();
