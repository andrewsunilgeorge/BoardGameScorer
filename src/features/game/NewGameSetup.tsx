import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  ChevronDown,
  ChevronUp,
  Play,
  Plus,
  Shuffle,
  Users,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { GamePlayer, GameSession, WinCondition } from '../../domain/models';
import { gameModeRegistry } from '../../domain/plugins/registry';
import { db } from '../../storage/dexie/db';

interface NewGameSetupProps {
  onStartGame: (session: GameSession) => Promise<void>;
}

function getTodayLocalDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function NewGameSetup({ onStartGame }: NewGameSetupProps) {
  const { t } = useTranslation();
  const modes = gameModeRegistry.list();
  const defaultMode = gameModeRegistry.getOrDefault('generic');

  const savedPlayers = useLiveQuery(() => db.players.orderBy('name').toArray(), []) ?? [];
  const savedGroups = useLiveQuery(() => db.groups.orderBy('name').toArray(), []) ?? [];

  const [selectedModeId, setSelectedModeId] = useState(defaultMode.id);
  const [playedDate, setPlayedDate] = useState<string>(getTodayLocalDateString);
  const [title, setTitle] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedPlayers, setSelectedPlayers] = useState<GamePlayer[]>([]);
  const [guestName, setGuestName] = useState('');
  const [winCondition, setWinCondition] = useState<WinCondition>(defaultMode.defaultRules.winCondition);
  const [startingScore, setStartingScore] = useState<string>(String(defaultMode.defaultRules.startingScore));
  const [targetScore, setTargetScore] = useState<string>(
    defaultMode.defaultRules.targetScore !== null ? String(defaultMode.defaultRules.targetScore) : '',
  );
  const [modeConfig, setModeConfig] = useState<Record<string, unknown>>(defaultMode.defaultModeConfig);
  const [error, setError] = useState<string | null>(null);

  const activeMode = gameModeRegistry.getOrDefault(selectedModeId);
  const ModeConfigComponent = activeMode.ConfigComponent;
  const allowRules = activeMode.allowRuleOverrides ?? {
    winCondition: true,
    startingScore: true,
    targetScore: true,
  };
  const showRulesCard =
    Boolean(allowRules.winCondition) ||
    Boolean(allowRules.startingScore) ||
    Boolean(allowRules.targetScore);

  const handleSelectMode = (modeId: string) => {
    const mode = gameModeRegistry.getOrDefault(modeId);
    setSelectedModeId(mode.id);
    setWinCondition(mode.defaultRules.winCondition);
    setStartingScore(String(mode.defaultRules.startingScore));
    setTargetScore(mode.defaultRules.targetScore !== null ? String(mode.defaultRules.targetScore) : '');
    setModeConfig(mode.defaultModeConfig);
  };

  const handleLoadGroup = (groupId: string) => {
    const group = savedGroups.find((g) => g.id === groupId);
    if (!group) return;

    setSelectedGroupId(group.id);
    const playerMap = new Map(savedPlayers.map((p) => [p.id, p]));
    const loaded: GamePlayer[] = [];
    let seat = 0;
    for (const pid of group.playerIds) {
      const p = playerMap.get(pid);
      if (p) {
        loaded.push({
          playerId: p.id,
          nameSnapshot: p.name,
          isGuest: false,
          seatOrder: seat++,
        });
      }
    }
    setSelectedPlayers(loaded);
    setError(null);
  };

  const toggleSavedPlayer = (playerId: string, name: string) => {
    setSelectedPlayers((prev) => {
      const exists = prev.some((p) => p.playerId === playerId);
      if (exists) {
        return prev
          .filter((p) => p.playerId !== playerId)
          .map((p, idx) => ({ ...p, seatOrder: idx }));
      }
      return [
        ...prev,
        {
          playerId,
          nameSnapshot: name,
          isGuest: false,
          seatOrder: prev.length,
        },
      ];
    });
    setError(null);
  };

  const handleAddGuest = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = guestName.trim();
    if (!trimmed) return;
    setSelectedPlayers((prev) => [
      ...prev,
      {
        playerId: crypto.randomUUID(),
        nameSnapshot: trimmed,
        isGuest: true,
        seatOrder: prev.length,
      },
    ]);
    setGuestName('');
    setError(null);
  };

  const removePlayer = (playerId: string) => {
    setSelectedPlayers((prev) =>
      prev.filter((p) => p.playerId !== playerId).map((p, idx) => ({ ...p, seatOrder: idx })),
    );
  };

  const movePlayer = (index: number, direction: -1 | 1) => {
    setSelectedPlayers((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy.map((p, idx) => ({ ...p, seatOrder: idx }));
    });
  };

  const shufflePlayers = () => {
    setSelectedPlayers((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.map((p, idx) => ({ ...p, seatOrder: idx }));
    });
  };

  const handleStart = async () => {
    if (selectedPlayers.length < 1) {
      setError(t('setup.minPlayersError'));
      return;
    }

    const parsedStart = parseInt(startingScore, 10);
    const parsedTarget = targetScore.trim() === '' ? null : parseInt(targetScore, 10);
    const group = selectedGroupId ? savedGroups.find((g) => g.id === selectedGroupId) : null;
    const now = new Date().toISOString();

    const session: GameSession = {
      id: crypto.randomUUID(),
      gameModeId: activeMode.id,
      title: title.trim() || undefined,
      groupId: group?.id ?? null,
      groupNameSnapshot: group?.name,
      status: 'active',
      rules: {
        winCondition,
        startingScore: Number.isNaN(parsedStart) ? 0 : parsedStart,
        targetScore: parsedTarget !== null && !Number.isNaN(parsedTarget) ? parsedTarget : null,
      },
      modeConfig,
      players: selectedPlayers.map((p, idx) => ({ ...p, seatOrder: idx })),
      entries: [],
      winnerIds: [],
      playedDate: playedDate || getTodayLocalDateString(),
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    };

    await onStartGame(session);
  };

  const selectedIds = new Set(selectedPlayers.map((p) => p.playerId));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('setup.title')}</h1>
      </header>

      {/* Game Mode Selector (Dropdown + Date + Optional Name) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3.5 shadow-xs">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t('setup.gameMode')}
        </h2>

        <div className="space-y-1.5">
          <select
            aria-label={t('setup.gameMode')}
            value={selectedModeId}
            onChange={(e) => handleSelectMode(e.target.value)}
            className="w-full min-h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {modes.map((mode) => (
              <option key={mode.id} value={mode.id}>
                {t(mode.nameKey)}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(activeMode.descriptionKey)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">{t('setup.gameDate')}</label>
            <input
              type="date"
              value={playedDate}
              onChange={(e) => setPlayedDate(e.target.value)}
              className="w-full min-w-0 min-h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              {t('setup.sessionTitle')}{' '}
              <span className="text-slate-400 font-normal">({t('common.optional')})</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('setup.sessionTitlePlaceholder')}
              className="w-full min-w-0 min-h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {ModeConfigComponent && (
          <ModeConfigComponent config={modeConfig} onChange={setModeConfig} />
        )}
      </section>

      {/* Players & Groups Selection */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t('setup.players')}
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            {t('setup.selectedPlayers', { count: selectedPlayers.length })}
          </span>
        </div>

        {/* One-tap Groups */}
        {savedGroups.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('setup.loadGroup')}
            </p>
            <div className="flex flex-wrap gap-2">
              {savedGroups.map((group) => {
                const isSelected = selectedGroupId === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => handleLoadGroup(group.id)}
                    className={`min-h-10 px-3.5 rounded-xl text-sm font-semibold border flex items-center gap-1.5 transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                    <span>{group.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Saved Players */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('setup.addSavedPlayers')}
          </p>
          {savedPlayers.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('setup.noSavedPlayers')}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {savedPlayers.map((player) => {
                const active = selectedIds.has(player.id);
                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => toggleSavedPlayer(player.id, player.name)}
                    className={`min-h-10 px-3.5 rounded-xl text-sm font-medium border transition-colors ${
                      active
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

        {/* Add Guest */}
        <form onSubmit={handleAddGuest} className="flex items-stretch gap-2 w-full">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder={t('setup.addGuestPlaceholder')}
            className="flex-1 min-w-0 min-h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="shrink-0 min-h-11 px-3.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>{t('common.add')}</span>
          </button>
        </form>

        {/* Numbered Seat Order List */}
        {selectedPlayers.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('setup.seatOrderTitle')}
              </p>
              {selectedPlayers.length > 1 && (
                <button
                  type="button"
                  onClick={shufflePlayers}
                  className="min-h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>{t('setup.shuffleSeats')}</span>
                </button>
              )}
            </div>

            <ul className="space-y-1.5">
              {selectedPlayers.map((p, idx) => (
                <li
                  key={p.playerId}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-6 w-6 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-sm break-words">{p.nameSnapshot}</span>
                    {idx === 0 && (
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 shrink-0">
                        {t('setup.firstDealer')}
                      </span>
                    )}
                    {p.isGuest && (
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                        {t('common.guest')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, -1)}
                      disabled={idx === 0}
                      aria-label={t('setup.moveUp')}
                      className="h-8 w-8 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 flex items-center justify-center"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, 1)}
                      disabled={idx === selectedPlayers.length - 1}
                      aria-label={t('setup.moveDown')}
                      className="h-8 w-8 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 flex items-center justify-center"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePlayer(p.playerId)}
                      aria-label={t('common.delete')}
                      className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Rules (shown only when the selected game mode allows rule overrides) */}
      {showRulesCard && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-xs">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t('setup.rules')}
          </h2>

          {allowRules.winCondition && (
            <div className="space-y-1.5">
              <p className="text-sm font-medium">{t('setup.winCondition')}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWinCondition('highest')}
                  className={`min-h-11 px-3 py-2 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 text-center transition-colors ${
                    winCondition === 'highest'
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <ArrowDownNarrowWide className="h-4 w-4 shrink-0" />
                  <span>{t('setup.highestWins')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWinCondition('lowest')}
                  className={`min-h-11 px-3 py-2 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 text-center transition-colors ${
                    winCondition === 'lowest'
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <ArrowUpNarrowWide className="h-4 w-4 shrink-0" />
                  <span>{t('setup.lowestWins')}</span>
                </button>
              </div>
            </div>
          )}

          {(allowRules.startingScore || allowRules.targetScore) && (
            <div className="grid grid-cols-2 gap-3">
              {allowRules.startingScore && (
                <div className="flex flex-col justify-between">
                  <label className="block text-sm font-medium mb-1">
                    {t('setup.startingScore')}
                  </label>
                  <input
                    type="number"
                    value={startingScore}
                    onChange={(e) => setStartingScore(e.target.value)}
                    className="w-full min-h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
              {allowRules.targetScore && (
                <div className="flex flex-col justify-between">
                  <label className="block text-sm font-medium mb-1">
                    {t('setup.targetScore')}{' '}
                    <span className="text-slate-400 font-normal">({t('common.optional')})</span>
                  </label>
                  <input
                    type="number"
                    value={targetScore}
                    onChange={(e) => setTargetScore(e.target.value)}
                    placeholder={t('setup.targetScorePlaceholder')}
                    className="w-full min-h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {error && <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}

      <button
        type="button"
        onClick={() => void handleStart()}
        className="w-full min-h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-md flex items-center justify-center gap-2 transition-colors"
      >
        <Play className="h-5 w-5 fill-current" />
        <span>{t('setup.startGame')}</span>
      </button>
    </div>
  );
}
