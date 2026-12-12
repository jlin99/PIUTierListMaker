import React, { useEffect, useState } from 'react';
import { ChartFilter, TierList } from '@/data/data-types';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface TierListHeaderProps {
  tierList: TierList | null;
  filter: Required<ChartFilter> | null;
  hasEdits: boolean;
  isLoading: boolean;
  onNameChange: (name: string) => void;
  onApplyPool: (pool: Required<ChartFilter>) => void;
}

const TierListHeader: React.FC<TierListHeaderProps> = ({
  tierList,
  filter,
  hasEdits,
  isLoading,
  onNameChange,
  onApplyPool,
}) => {
  const [mode, setMode] = useState<ChartFilter['mode'] | ''>(filter?.mode ?? '');
  const [level, setLevel] = useState<number | null>(filter?.level ?? null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    setMode(filter?.mode ?? '');
    setLevel(filter?.level ?? null);
    setConfirmingReset(false);
  }, [filter]);

  const maxLevel = mode === 'singles' ? 26 : 28;
  const hasChangedPool = filter !== null && (filter.mode !== mode || filter.level !== level);
  const canApply = mode !== '' && level !== null && !isLoading && (!filter || hasChangedPool);
  const selectedPool = mode && level !== null ? { mode, level } : null;

  const applyPool = () => {
    if (selectedPool) onApplyPool(selectedPool);
  };

  const handleApplyClick = () => {
    if (!selectedPool) return;
    if (filter && hasChangedPool && hasEdits) {
      setConfirmingReset(true);
      return;
    }
    applyPool();
  };

  const cancelReset = () => {
    setMode(filter?.mode ?? '');
    setLevel(filter?.level ?? null);
    setConfirmingReset(false);
  };

  return (
    <div className="mb-6 rounded-lg bg-white p-4 shadow-md">
      {tierList ? (
        <input
          type="text"
          value={tierList.name}
          onChange={(event) => onNameChange(event.target.value)}
          aria-label="Tier list title"
          className="mb-4 w-full border-b border-gray-200 pb-2 font-poppins text-xl font-bold focus:border-brand-light focus:outline-none"
        />
      ) : (
        <div className="mb-4">
          <h2 className="font-poppins text-xl font-bold">Set up your tier list</h2>
          <p className="mt-1 text-sm text-slate-600">Choose the chart mode and level to load its chart pool.</p>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="w-40 space-y-1.5 text-sm font-medium">
          <span className="block">Mode</span>
          <Select
            value={mode}
            onValueChange={(value: ChartFilter['mode']) => {
              setMode(value);
              setLevel((current) => current !== null && current <= (value === 'singles' ? 26 : 28) ? current : null);
              setConfirmingReset(false);
            }}
          >
            <SelectTrigger aria-label="Select chart mode">
              <SelectValue placeholder="Choose a mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="singles">Singles</SelectItem>
                <SelectItem value="doubles">Doubles</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>

        <label className="w-32 space-y-1.5 text-sm font-medium">
          <span className="block">Level</span>
          <Select
            value={level?.toString() ?? ''}
            onValueChange={(value) => { setLevel(Number(value)); setConfirmingReset(false); }}
            disabled={!mode}
          >
            <SelectTrigger aria-label="Select chart level">
              <SelectValue placeholder="Level" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {Array.from({ length: maxLevel }, (_, index) => index + 1).map((value) => (
                  <SelectItem key={value} value={value.toString()}>{value}</SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>

        <Button onClick={handleApplyClick} disabled={!canApply}>
          {isLoading ? 'Loading charts…' : filter ? 'Apply chart pool' : 'Load charts'}
        </Button>
      </div>

      {confirmingReset ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <p>Changing the chart pool will reset your tier list to the default tiers and clear its chart placements.</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={cancelReset}>Keep current list</Button>
            <Button type="button" size="sm" onClick={applyPool} disabled={isLoading}>
              {isLoading ? 'Loading charts…' : 'Reset and change pool'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default TierListHeader;
