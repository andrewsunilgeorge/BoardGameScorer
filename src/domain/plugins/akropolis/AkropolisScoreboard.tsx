import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Layers,
  Minus,
  Plus,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NumpadModal } from '../../../features/game/NumpadModal';
import type { GameSession } from '../../models';
import type { ScoreboardProps } from '../types';
import {
  AKROPOLIS_CATEGORIES,
  buildAkropolisEntries,
  computeDistrictScore,
  computeStonesScore,
  createEmptyPlayerDraft,
  getAkropolisConfig,
  getAkropolisWinnerIds,
  type AkropolisCategoryKey,
  type AkropolisDistrictKey,
  type AkropolisPlayerDraft,
} from './scoring';

const CATEGORY_TAB_STYLES: Record<AkropolisCategoryKey, { active: string; banner: string }> = {
  houses: {
    active: 'bg-blue-600 border-blue-600 text-white',
    banner:
      'bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/40 dark:border-blue-900/70 dark:text-blue-200',
  },
  markets: {
    active: 'bg-amber-500 border-amber-500 text-slate-950',
    banner:
      'bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-900/70 dark:text-amber-200',
  },
  barracks: {
    active: 'bg-rose-600 border-rose-600 text-white',
    banner:
      'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-900/70 dark:text-rose-200',
  },
  temples: {
    active: 'bg-purple-600 border-purple-600 text-white',
    banner:
      'bg-purple-50 border-purple-200 text-purple-900 dark:bg-purple-950/40 dark:border-purple-900/70 dark:text-purple-200',
  },
  gardens: {
    active: 'bg-emerald-600 border-emerald-600 text-white',
    banner:
      'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-900/70 dark:text-emerald-200',
  },
  stones: {
    active: 'bg-slate-800 border-slate-800 text-white dark:bg-slate-200 dark:border-slate-200 dark:text-slate-950',
    banner:
      'bg-slate-100 border-slate-200 text-slate-800 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-200',
  },
};

export function AkropolisScoreboard({
  session,
  onUpdateSession,
  onFinishGame,
  onAbandonGame,
}: ScoreboardProps) {
  const { t } = useTranslation();
  const config = getAkropolisConfig(session.modeConfig);
  const orderedPlayers = [...session.players].sort((a, b) => a.seatOrder - b.seatOrder);

  const [stepIdx, setStepIdx] = useState(0);
  const [expandedLevels, setExpandedLevels] = useState<Record<string, boolean>>({});
  const [numpadTarget, setNumpadTarget] = useState<{
    playerId: string;
    playerName: string;
    field: 'value' | 'stars' | 'stones';
    currentValue: number;
  } | null>(null);

  const activeCategory: AkropolisCategoryKey = AKROPOLIS_CATEGORIES[stepIdx];
  const isStonesStep = activeCategory === 'stones';

  const drafts: Record<string, AkropolisPlayerDraft> = config.draftScores ?? {};

  const getPlayerDraft = (playerId: string): AkropolisPlayerDraft =>
    drafts[playerId] ?? createEmptyPlayerDraft();

  const saveDraft = (playerId: string, nextDraft: AkropolisPlayerDraft) => {
    const nextDrafts = { ...drafts, [playerId]: nextDraft };
    void onUpdateSession({
      ...session,
      modeConfig: {
        ...session.modeConfig,
        draftScores: nextDrafts,
      },
    });
  };

  const updateDistrictField = (
    playerId: string,
    district: AkropolisDistrictKey,
    patch: Partial<AkropolisPlayerDraft[AkropolisDistrictKey]>,
  ) => {
    const current = getPlayerDraft(playerId);
    const prevDistrict = current[district] ?? { value: 0, stars: 0 };
    const merged = { ...prevDistrict, ...patch };
    merged.value = Math.max(0, Math.round(merged.value));
    merged.stars = Math.max(0, Math.round(merged.stars));
    saveDraft(playerId, { ...current, [district]: merged });
  };

  const adjustLevelCount = (
    playerId: string,
    district: AkropolisDistrictKey,
    level: 'l1' | 'l2' | 'l3',
    step: number,
  ) => {
    const current = getPlayerDraft(playerId);
    const prev = current[district] ?? { value: 0, stars: 0 };
    const l1 = Math.max(0, (prev.l1 ?? 0) + (level === 'l1' ? step : 0));
    const l2 = Math.max(0, (prev.l2 ?? 0) + (level === 'l2' ? step : 0));
    const l3 = Math.max(0, (prev.l3 ?? 0) + (level === 'l3' ? step : 0));
    const value = l1 * 1 + l2 * 2 + l3 * 3;
    updateDistrictField(playerId, district, { l1, l2, l3, value });
  };

  const updateStones = (playerId: string, nextStones: number) => {
    const current = getPlayerDraft(playerId);
    saveDraft(playerId, { ...current, stones: Math.max(0, Math.round(nextStones)) });
  };

  const toggleAthenaStatue = (playerId: string) => {
    const current = getPlayerDraft(playerId);
    saveDraft(playerId, {
      ...current,
      athenaStatueCompleted: !current.athenaStatueCompleted,
    });
  };

  const handleRevealFinalScores = async () => {
    const now = new Date().toISOString();
    const entries = buildAkropolisEntries(session, drafts, config, now);
    const draftCompleted: GameSession = {
      ...session,
      status: 'completed',
      entries,
      completedAt: now,
      updatedAt: now,
    };
    const winnerIds = getAkropolisWinnerIds(draftCompleted);
    await onFinishGame({ ...draftCompleted, winnerIds });
  };

  const handleAbandon = async () => {
    if (!window.confirm(t('game.confirmDiscard'))) return;
    await onAbandonGame(session.id);
  };

  const activeStyle = CATEGORY_TAB_STYLES[activeCategory];
  const variantEnabledForActive =
    !isStonesStep && config.variants[activeCategory as AkropolisDistrictKey];

  return (
    <div className="space-y-3.5">
      {/* Compact Header */}
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight break-words leading-tight">
            {session.title || t('modes.akropolis.name')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('akropolis.suspenseHint')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleAbandon()}
          className="min-h-9 px-2.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-1 shrink-0 transition-colors"
        >
          <XCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{t('game.abandonGame')}</span>
        </button>
      </header>

      {/* 6 Color-Coded Category Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {AKROPOLIS_CATEGORIES.map((cat, idx) => {
          const active = idx === stepIdx;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`min-h-10 px-2 rounded-xl text-xs font-bold border transition-colors truncate ${
                active
                  ? CATEGORY_TAB_STYLES[cat].active
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {t(`akropolis.categories.${cat}`)}
            </button>
          );
        })}
      </div>

      {/* Rule Reminder Banner */}
      <div className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-1 ${activeStyle.banner}`}>
        <p className="font-semibold">
          {t(`akropolis.rules.${activeCategory}`)}
        </p>
        {variantEnabledForActive && (
          <p className="opacity-90">
            <span className="font-bold">{t('akropolis.variantPrefix')}: </span>
            {t(`akropolis.variantRules.${activeCategory}`)}
          </p>
        )}
      </div>

      {/* Fixed Seat-Order Player Cards (No Live Cumulative Totals!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {orderedPlayers.map((player) => {
          const draft = getPlayerDraft(player.playerId);

          if (isStonesStep) {
            const { points, pointsPerStone } = computeStonesScore({
              stones: draft.stones,
              athenaExpansion: config.athenaExpansion,
              athenaStatueCompleted: draft.athenaStatueCompleted,
            });

            return (
              <div
                key={player.playerId}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5 shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-[15px] leading-snug break-words">
                    {player.nameSnapshot}
                  </span>
                  <span className="text-sm font-extrabold tabular-nums px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                    = {points}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t('akropolis.stonesLabel')} (×{pointsPerStone})
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateStones(player.playerId, draft.stones - 1)}
                      disabled={draft.stones <= 0}
                      aria-label={`-1 stones ${player.nameSnapshot}`}
                      className="h-9 w-9 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setNumpadTarget({
                          playerId: player.playerId,
                          playerName: player.nameSnapshot,
                          field: 'stones',
                          currentValue: draft.stones,
                        })
                      }
                      className="h-9 min-w-11 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-base tabular-nums"
                    >
                      {draft.stones}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStones(player.playerId, draft.stones + 1)}
                      aria-label={`+1 stones ${player.nameSnapshot}`}
                      className="h-9 w-9 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {config.athenaExpansion && (
                  <button
                    type="button"
                    onClick={() => toggleAthenaStatue(player.playerId)}
                    className={`w-full min-h-9 px-3 rounded-lg text-xs font-semibold border flex items-center justify-between transition-colors ${
                      draft.athenaStatueCompleted
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      {t('akropolis.athenaStatueToggle')}
                    </span>
                    <span className="font-bold">×5</span>
                  </button>
                )}
              </div>
            );
          }

          const district = activeCategory as AkropolisDistrictKey;
          const input = draft[district] ?? { value: 0, stars: 0 };
          const { points, housesDoubled } = computeDistrictScore({
            district,
            value: input.value,
            stars: input.stars,
            housesVariantEnabled: config.variants.houses,
          });
          const levelKey = `${player.playerId}:${district}`;
          const levelsOpen = Boolean(expandedLevels[levelKey]);

          return (
            <div
              key={player.playerId}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5 shadow-xs space-y-2"
            >
              {/* Row 1: Full Unwrapped Name + Category Subtotal */}
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-[15px] leading-snug break-words">
                  {player.nameSnapshot}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {housesDoubled && (
                    <span className="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                      ×2
                    </span>
                  )}
                  <span className="text-sm font-extrabold tabular-nums px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                    = {points}
                  </span>
                </div>
              </div>

              {/* Row 2: District Value × Plaza Stars */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t('akropolis.districtValue')}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateDistrictField(player.playerId, district, { value: input.value - 1 })
                      }
                      disabled={input.value <= 0}
                      className="h-9 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center shrink-0"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setNumpadTarget({
                          playerId: player.playerId,
                          playerName: `${player.nameSnapshot} — ${t('akropolis.districtValue')}`,
                          field: 'value',
                          currentValue: input.value,
                        })
                      }
                      className="flex-1 min-w-0 h-9 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-base tabular-nums"
                    >
                      {input.value}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDistrictField(player.playerId, district, { value: input.value + 1 })
                      }
                      className="h-9 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t('akropolis.plazaStars')}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateDistrictField(player.playerId, district, { stars: input.stars - 1 })
                      }
                      disabled={input.stars <= 0}
                      className="h-9 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center shrink-0"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setNumpadTarget({
                          playerId: player.playerId,
                          playerName: `${player.nameSnapshot} — ${t('akropolis.plazaStars')}`,
                          field: 'stars',
                          currentValue: input.stars,
                        })
                      }
                      className="flex-1 min-w-0 h-9 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-extrabold text-base tabular-nums"
                    >
                      {input.stars}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDistrictField(player.playerId, district, { stars: input.stars + 1 })
                      }
                      className="h-9 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Expandable Level 1/2/3 Helper */}
              <button
                type="button"
                onClick={() =>
                  setExpandedLevels((prev) => ({ ...prev, [levelKey]: !prev[levelKey] }))
                }
                className="w-full pt-1 border-t border-slate-100 dark:border-slate-800/80 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 flex items-center justify-between"
              >
                <span className="flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" />
                  {t('akropolis.levelHelper')}
                </span>
                {levelsOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {levelsOpen && (
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {(['l1', 'l2', 'l3'] as const).map((lvl, idx) => {
                    const count = input[lvl] ?? 0;
                    const mult = idx + 1;
                    return (
                      <div
                        key={lvl}
                        className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-1.5 text-center space-y-1"
                      >
                        <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                          L{mult} (×{mult})
                        </p>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => adjustLevelCount(player.playerId, district, lvl, -1)}
                            disabled={count <= 0}
                            className="h-7 w-7 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-35 flex items-center justify-center"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-bold tabular-nums">{count}</span>
                          <button
                            type="button"
                            onClick={() => adjustLevelCount(player.playerId, district, lvl, 1)}
                            className="h-7 w-7 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Step Navigation & Final Reveal */}
      <div className="flex items-center gap-2 pt-1">
        {stepIdx > 0 && (
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="min-h-12 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('common.back')}</span>
          </button>
        )}

        {stepIdx < AKROPOLIS_CATEGORIES.length - 1 ? (
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.min(AKROPOLIS_CATEGORIES.length - 1, i + 1))}
            className="flex-1 min-h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
          >
            <span>
              {t('common.next')}: {t(`akropolis.categories.${AKROPOLIS_CATEGORIES[stepIdx + 1]}`)}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleRevealFinalScores()}
            className="flex-1 min-h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            <Trophy className="h-5 w-5" />
            <span>{t('akropolis.revealFinalScores')}</span>
          </button>
        )}
      </div>

      {/* Numpad Modal for fast direct number entry */}
      {numpadTarget && (
        <NumpadModal
          playerName={numpadTarget.playerName}
          currentScore={0}
          initialDelta={numpadTarget.currentValue}
          onApply={(val) => {
            const safeVal = Math.max(0, val);
            if (numpadTarget.field === 'stones') {
              updateStones(numpadTarget.playerId, safeVal);
            } else {
              updateDistrictField(numpadTarget.playerId, activeCategory as AkropolisDistrictKey, {
                [numpadTarget.field]: safeVal,
              });
            }
            setNumpadTarget(null);
          }}
          onClose={() => setNumpadTarget(null)}
        />
      )}
    </div>
  );
}
