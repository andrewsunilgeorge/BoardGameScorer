import { Delete, Minus, Plus, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface NumpadModalProps {
  playerName: string;
  currentScore: number;
  initialDelta?: number;
  onApply: (delta: number) => void;
  onClose: () => void;
}

const PRESETS = [1, 5, 10, -1, -5, -10];

export function NumpadModal({
  playerName,
  currentScore,
  initialDelta = 0,
  onApply,
  onClose,
}: NumpadModalProps) {
  const { t } = useTranslation();
  const [sign, setSign] = useState<1 | -1>(initialDelta < 0 ? -1 : 1);
  const [digits, setDigits] = useState<string>(
    initialDelta !== 0 ? String(Math.abs(initialDelta)) : '',
  );

  const numericValue = digits === '' ? 0 : parseInt(digits, 10);
  const delta = numericValue === 0 ? 0 : sign * numericValue;
  const newTotal = currentScore + delta;

  const appendDigit = useCallback((d: string) => {
    setDigits((prev) => {
      if (prev.length >= 6) return prev;
      if (prev === '0') return d;
      return prev + d;
    });
  }, []);

  const backspace = useCallback(() => {
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  const clear = useCallback(() => {
    setDigits('');
    setSign(1);
  }, []);

  const applyPreset = (amount: number) => {
    const next = delta + amount;
    if (next === 0) {
      setDigits('');
      setSign(1);
    } else {
      setSign(next < 0 ? -1 : 1);
      setDigits(String(Math.abs(next)));
    }
  };

  const handleConfirm = useCallback(() => {
    if (delta === 0) {
      onClose();
      return;
    }
    onApply(delta);
  }, [delta, onApply, onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === '-') {
        e.preventDefault();
        setSign(-1);
      } else if (e.key === '+') {
        e.preventDefault();
        setSign(1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, backspace, handleConfirm, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-sm rounded-t-3xl md:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('game.numpad.title')}
            </p>
            <h2 className="text-lg font-bold truncate">{playerName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Calculation Display */}
        <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('game.numpad.current')}</p>
            <p className="text-xl font-bold tabular-nums">{currentScore}</p>
          </div>
          <div className="text-center">
            <p
              className={`text-3xl font-extrabold tabular-nums ${
                delta > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : delta < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-400'
              }`}
            >
              {delta >= 0 ? `+${delta}` : delta}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('game.numpad.newTotal')}</p>
            <p className="text-xl font-bold tabular-nums">{newTotal}</p>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="grid grid-cols-6 gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`min-h-10 rounded-xl text-sm font-bold tabular-nums transition-colors ${
                preset > 0
                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300'
              }`}
            >
              {preset > 0 ? `+${preset}` : preset}
            </button>
          ))}
        </div>

        {/* Sign Toggle */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSign(1)}
            className={`min-h-11 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-colors ${
              sign === 1
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>+</span>
          </button>
          <button
            type="button"
            onClick={() => setSign(-1)}
            className={`min-h-11 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-colors ${
              sign === -1
                ? 'bg-rose-600 border-rose-600 text-white'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Minus className="h-4 w-4" />
            <span>-</span>
          </button>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => appendDigit(d)}
              className="min-h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xl font-bold tabular-nums transition-colors"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={clear}
            className="min-h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold text-slate-600 dark:text-slate-300"
          >
            {t('common.clear')}
          </button>
          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="min-h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xl font-bold tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            onClick={backspace}
            aria-label="Backspace"
            className="min-h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {/* Apply Button */}
        <button
          type="button"
          onClick={handleConfirm}
          className="w-full min-h-13 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-sm transition-colors"
        >
          {t('game.numpad.apply')}
        </button>
      </div>
    </div>
  );
}
