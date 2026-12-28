import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Pencil, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlayerGroup } from '../../domain/models';
import { db } from '../../storage/dexie/db';
import { storage } from '../../storage/dexie/repositories';

export function PlayersPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'players' | 'groups'>('players');

  const players = useLiveQuery(() => db.players.orderBy('name').toArray(), []) ?? [];
  const groups = useLiveQuery(() => db.groups.orderBy('name').toArray(), []) ?? [];

  // Player state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [duplicateError, setDuplicateError] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editingPlayerName, setEditingPlayerName] = useState('');

  // Group state
  const [groupFormOpen, setGroupFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PlayerGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);

  const handleAddPlayer = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;

    const exists = players.some((p) => p.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setDuplicateError(true);
      return;
    }

    setDuplicateError(false);
    await storage.players.create(trimmed);
    setNewPlayerName('');
  };

  const handleSaveRename = async (id: string) => {
    const trimmed = editingPlayerName.trim();
    if (!trimmed) return;
    await storage.players.rename(id, trimmed);
    setEditingPlayerId(null);
    setEditingPlayerName('');
  };

  const handleDeletePlayer = async (id: string, name: string) => {
    if (!window.confirm(t('players.deletePlayerConfirm', { name }))) return;
    await storage.players.delete(id);
  };

  const openCreateGroup = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupMemberIds([]);
    setGroupFormOpen(true);
  };

  const openEditGroup = (group: PlayerGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupMemberIds(group.playerIds);
    setGroupFormOpen(true);
  };

  const toggleGroupMember = (playerId: string) => {
    setGroupMemberIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId],
    );
  };

  const handleSaveGroup = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed) return;

    if (editingGroup) {
      await storage.groups.update(editingGroup.id, {
        name: trimmed,
        playerIds: groupMemberIds,
      });
    } else {
      await storage.groups.create(trimmed, groupMemberIds);
    }

    setGroupFormOpen(false);
    setEditingGroup(null);
    setGroupName('');
    setGroupMemberIds([]);
  };

  const handleDeleteGroup = async (group: PlayerGroup) => {
    if (!window.confirm(t('players.deleteGroupConfirm', { name: group.name }))) return;
    await storage.groups.delete(group.id);
  };

  const playerNameById = new Map(players.map((p) => [p.id, p.name]));

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{t('players.title')}</h1>
      </header>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setTab('players')}
          className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
            tab === 'players'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('players.playersTab')} ({players.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('groups')}
          className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
            tab === 'groups'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('players.groupsTab')} ({groups.length})
        </button>
      </div>

      {tab === 'players' ? (
        <section className="space-y-4">
          <form onSubmit={handleAddPlayer} className="flex items-stretch gap-2 w-full">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => {
                setNewPlayerName(e.target.value);
                if (duplicateError) setDuplicateError(false);
              }}
              placeholder={t('players.addPlayerPlaceholder')}
              className="flex-1 min-w-0 min-h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="shrink-0 min-h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <UserPlus className="h-5 w-5 shrink-0" />
              <span className="hidden sm:inline">{t('players.addPlayer')}</span>
            </button>
          </form>

          {duplicateError && (
            <p className="text-sm text-amber-600 dark:text-amber-400">
              {t('players.duplicateWarning')}
            </p>
          )}

          {players.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-slate-500 dark:text-slate-400">
              {t('players.emptyPlayers')}
            </div>
          ) : (
            <ul className="space-y-2">
              {players.map((player) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs"
                >
                  {editingPlayerId === player.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingPlayerName}
                        onChange={(e) => setEditingPlayerName(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveRename(player.id);
                          if (e.key === 'Escape') setEditingPlayerId(null);
                        }}
                        className="flex-1 min-h-10 px-3 rounded-lg border border-indigo-500 bg-slate-50 dark:bg-slate-800 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveRename(player.id)}
                        aria-label={t('common.save')}
                        className="h-10 w-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPlayerId(null)}
                        aria-label={t('common.cancel')}
                        className="h-10 w-10 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="font-medium text-base truncate">{player.name}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlayerId(player.id);
                            setEditingPlayerName(player.name);
                          }}
                          aria-label={t('players.renamePlayer')}
                          className="h-10 w-10 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePlayer(player.id, player.name)}
                          aria-label={t('common.delete')}
                          className="h-10 w-10 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          {!groupFormOpen ? (
            <button
              type="button"
              onClick={openCreateGroup}
              className="w-full min-h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="h-5 w-5" />
              <span>{t('players.createGroup')}</span>
            </button>
          ) : (
            <form
              onSubmit={handleSaveGroup}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base">
                  {editingGroup ? t('players.editGroup') : t('players.createGroup')}
                </h2>
                <button
                  type="button"
                  onClick={() => setGroupFormOpen(false)}
                  className="h-9 w-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder={t('players.groupNamePlaceholder')}
                required
                className="w-full min-h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {t('players.selectMembers')}
                </p>
                {players.length === 0 ? (
                  <p className="text-sm text-slate-500">{t('players.emptyPlayers')}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {players.map((player) => {
                      const selected = groupMemberIds.includes(player.id);
                      return (
                        <button
                          key={player.id}
                          type="button"
                          onClick={() => toggleGroupMember(player.id)}
                          className={`min-h-10 px-3.5 rounded-xl text-sm font-medium border transition-colors ${
                            selected
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {player.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGroupFormOpen(false)}
                  className="min-h-11 px-4 rounded-xl bg-slate-200 dark:bg-slate-800 font-medium"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="min-h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {t('common.save')}
                </button>
              </div>
            </form>
          )}

          {groups.length === 0 && !groupFormOpen ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-slate-500 dark:text-slate-400">
              {t('players.emptyGroups')}
            </div>
          ) : (
            <ul className="space-y-3">
              {groups.map((group) => {
                const memberNames = group.playerIds
                  .map((id) => playerNameById.get(id))
                  .filter(Boolean) as string[];
                return (
                  <li
                    key={group.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="h-5 w-5 text-indigo-500 shrink-0" />
                        <span className="font-semibold text-base truncate">{group.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditGroup(group)}
                          aria-label={t('common.edit')}
                          className="h-10 w-10 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteGroup(group)}
                          aria-label={t('common.delete')}
                          className="h-10 w-10 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {memberNames.length > 0 ? memberNames.join(', ') : t('players.noMembers')}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
