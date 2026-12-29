import { Check, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameSession, ScoreEntry } from '../../domain/models';
import { gameModeRegistry } from '../../domain/plugins/registry';

interface ScoreHistoryModalProps {
  session: GameSession;
  playerId?: string; // If omitted, shows full game round log
  readOnly?: boolean;
  onEditEntry?: (entryId: string, newDelta: number) => void;
  onDeleteEntry?: (entryId: string) => void;
  onClose: () => void;
}

export function ScoreHistoryModal({
  session,
  playerId,
  readOnly = false,
  onEditEntry,
  onDeleteEntry,
  onClose,
}: ScoreHistoryModalProps) {
  const { t } = useTranslation();
  const plugin = gameModeRegistry.getOrDefault(session.gameModeId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  const playerMap = new Map(session.players.map((p) => [p.playerId, p.nameSnapshot]));
  const targetPlayerName = playerId ? playerMap.get(playerId) ?? '' : '';

  // Compute running totals per player in chronological order
  const runningTotals = new Map<string, number>();
  for (const p of session.players) {
    runningTotals.set(p.playerId, session.rules.startingScore);
  }

  const enriched: { entry: ScoreEntry; totalAfter: number }[] = [];
  for (const entry of session.entries) {
    const nextTotal = (runningTotals.get(entry.playerId) ?? session.rules.startingScore) + entry.delta;
    runningTotals.set(entry.playerId, nextTotal);
    if (!playerId || entry.playerId === playerId) {
      enriched.push({ entry, totalAfter: nextTotal });
    }
  }

  const reversed = [...enriched].reverse();

  const saveEdit = (entryId: string) => {
    const parsed = parseInt(editValue, 10);
    if (!Number.isNaN(parsed) && onEditEntry) {
      onEditEntry(entryId, parsed);
    }
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold truncate">
            {playerId
              ? t('game.historyModal.playerTitle', { name: targetPlayerName })
              : t('game.historyModal.gameTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-5">
          {reversed.length === 0 ? (
            <p className="text-center text-slate-500 py-8">{t('game.historyModal.empty')}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {reversed.map(({ entry, totalAfter }) => {
                const detailSummary = plugin.formatEntrySummary
                  ? plugin.formatEntrySummary(entry, (k, opts) => t(k, opts))
                  : '';
                return (
                <li key={entry.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {t('common.round', { count: entry.roundNumber })}
                      </span>
                      {!playerId && (
                        <span className="font-medium truncate">
                          {playerMap.get(entry.playerId) ?? ''}
                        </span>
                      )}
                    </div>
                    {detailSummary && (
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">
                        {detailSummary}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {t('game.historyModal.totalAfter', { total: totalAfter })}
                    </p>
                  </div>

                  {editingId === entry.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit(entry.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="w-20 min-h-9 px-2 rounded-lg border border-indigo-500 bg-slate-50 dark:bg-slate-800 text-right font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => saveEdit(entry.id)}
                        className="h-9 w-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-lg font-bold tabular-nums ${
                          entry.delta > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : entry.delta < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                      </span>
                      {!readOnly && (
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(entry.id);
                              setEditValue(String(entry.delta));
                            }}
                            aria-label={t('game.historyModal.editDelta')}
                            className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry?.(entry.id)}
                            aria-label={t('common.delete')}
                            className="h-9 w-9 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
