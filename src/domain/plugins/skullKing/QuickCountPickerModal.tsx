import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface QuickCountPickerModalProps {
  title: string;
  playerName: string;
  max: number;
  currentValue: number;
  onSelect: (value: number) => void;
  onClose: () => void;
}

export function QuickCountPickerModal({
  title,
  playerName,
  max,
  currentValue,
  onSelect,
  onClose,
}: QuickCountPickerModalProps) {
  const { t } = useTranslation();
  const options = Array.from({ length: max + 1 }, (_, i) => i);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-sm rounded-t-3xl md:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {title}
            </p>
            <h2 className="text-lg font-bold break-words">{playerName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {options.map((n) => {
            const active = n === currentValue;
            return (
              <button
                key={n}
                type="button"
                onClick={() => onSelect(n)}
                className={`min-h-12 rounded-xl text-lg font-bold tabular-nums transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
