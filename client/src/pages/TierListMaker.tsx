import React, { useState } from 'react';
import { Download, Plus, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Chart, ChartFilter, Tier, TierList } from '@/data/data-types';
import TierListHeader from '@/components/TierListHeader';
import TierBoard from '@/components/TierBoard';
import ExportModal from '@/components/modals/ExportModal';
import TierEditorDialog from '@/components/modals/TierEditorDialog';
import { Button } from '@/components/ui/button';

const DEFAULT_TIERS: Tier[] = [
  { tierId: 'tier-impossible', name: 'Impossible', color: '#EF4444', charts: [] },
  { tierId: 'tier-hard', name: 'Hard', color: '#F97316', charts: [] },
  { tierId: 'tier-medium', name: 'Medium', color: '#EAB308', charts: [] },
  { tierId: 'tier-easy', name: 'Easy', color: '#84CC16', charts: [] },
  { tierId: 'tier-free', name: 'Free', color: '#22C55E', charts: [] },
];

const TierListMaker: React.FC = () => {
  const [chartFilter, setChartFilter] = useState<Required<ChartFilter> | null>(null);
  const [charts, setCharts] = useState<Chart[] | null>(null);
  const [tierList, setTierList] = useState<TierList | null>(null);
  const [isLoadingCharts, setIsLoadingCharts] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [tierEditor, setTierEditor] = useState<{ tierId: string | null; name: string; color: string } | null>(null);
  const { toast } = useToast();

  const handlePoolConfirm = async (pool: Required<ChartFilter>) => {
    setIsLoadingCharts(true);
    try {
      const loadedCharts = charts ?? (await import('@/data/phoenix-data')).getPhoenixCharts();
      setCharts(loadedCharts);
      setChartFilter(pool);
      setTierList({
        name: `${pool.mode === 'singles' ? 'S' : 'D'}${pool.level} Tier List`,
        mode: pool.mode,
        tiers: DEFAULT_TIERS.map((tier) => ({ ...tier, charts: [] })),
      });
    } catch (error) {
      console.error('Failed to load chart data:', error);
      toast({ title: 'Unable to load charts', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setIsLoadingCharts(false);
    }
  };

  const handleReset = () => {
    setTierList((current) => current ? {
      ...current,
      tiers: DEFAULT_TIERS.map((tier) => ({ ...tier, charts: [] })),
    } : current);
    toast({ title: 'Tier list reset', description: 'All charts have been returned to the library.' });
  };

  const handleAddTier = () => {
    if (!tierList) return;
    setTierEditor({ tierId: null, name: `Tier ${tierList.tiers.length + 1}`, color: '#64748B' });
  };

  const handleEditTier = (tierId: string) => {
    const tier = tierList?.tiers.find((item) => item.tierId === tierId);
    if (tier) setTierEditor({ tierId, name: tier.name, color: tier.color });
  };

  const handleSaveTier = (name: string, color: string) => {
    if (!tierEditor) return;

    if (tierEditor.tierId) {
      setTierList((current) => current ? ({
        ...current,
        tiers: current.tiers.map((tier) => tier.tierId === tierEditor.tierId ? { ...tier, name, color } : tier),
      }) : current);
    } else {
      const tier: Tier = {
        tierId: `tier-${crypto.randomUUID()}`,
        name,
        color,
        charts: [],
      };
      setTierList((current) => current ? { ...current, tiers: [...current.tiers, tier] } : current);
    }

    setTierEditor(null);
  };

  const hasLoadedPool = Boolean(chartFilter && tierList && charts);
  const defaultListName = chartFilter
    ? `${chartFilter.mode === 'singles' ? 'S' : 'D'}${chartFilter.level} Tier List`
    : '';
  const hasTierListEdits = Boolean(tierList && (
    tierList.name !== defaultListName ||
    tierList.tiers.length !== DEFAULT_TIERS.length ||
    tierList.tiers.some((tier, index) => {
      const defaultTier = DEFAULT_TIERS[index];
      return !defaultTier || tier.tierId !== defaultTier.tierId || tier.name !== defaultTier.name ||
        tier.color !== defaultTier.color || tier.charts.length > 0;
    })
  ));

  return (
    <div className="min-h-screen flex flex-col font-inter">
      <header className="bg-[#4C1D95] text-white shadow-md">
        <div className="container mx-auto p-4 flex flex-col md:flex-row justify-between items-center gap-3">
          <h1 className="font-poppins font-bold text-2xl">Pump It Up Tier List Maker</h1>
          {hasLoadedPool ? (
            <div className="flex gap-3">
              <Button variant="outline" className="bg-white text-[#4C1D95] hover:bg-gray-100 border-none" onClick={handleReset}>
                <RotateCcw className="mr-1 h-4 w-4" /> Reset
              </Button>
              <Button variant="outline" className="bg-white text-[#4C1D95] hover:bg-gray-100 border-none" onClick={() => setShowExportModal(true)}>
                <Download className="mr-1 h-4 w-4" /> Export
              </Button>
            </div>
          ) : null}
        </div>
      </header>

      <main className="flex-grow container mx-auto p-4 flex flex-col gap-5">
        <section className="max-w-5xl mx-auto w-full">
          <TierListHeader
            tierList={tierList}
            filter={chartFilter}
            hasEdits={hasTierListEdits}
            isLoading={isLoadingCharts}
            onNameChange={(name) => setTierList((current) => current ? { ...current, name } : current)}
            onApplyPool={handlePoolConfirm}
          />
          {hasLoadedPool && chartFilter && tierList && charts ? (
            <>
            <div className="mb-3 flex justify-end">
              <Button variant="outline" onClick={handleAddTier}>
                <Plus className="mr-1 h-4 w-4" /> Add tier
              </Button>
            </div>
            <TierBoard
              charts={charts}
              tiers={tierList.tiers}
              filter={chartFilter}
              onTiersChange={(tiers) => setTierList((current) => current ? { ...current, tiers } : current)}
              onEditTier={handleEditTier}
              onRemoveTier={(tierId) => setTierList((current) => current ? ({
                ...current,
                tiers: current.tiers.length > 1 ? current.tiers.filter((tier) => tier.tierId !== tierId) : current.tiers,
              }) : current)}
            />
            </>
          ) : null}
        </section>
      </main>

      {tierList ? (
        <>
          <ExportModal
            isOpen={showExportModal}
            onClose={() => setShowExportModal(false)}
            tierList={tierList}
          />
          <TierEditorDialog
            open={tierEditor !== null}
            isEditing={tierEditor?.tierId !== null && tierEditor?.tierId !== undefined}
            name={tierEditor?.name ?? ''}
            color={tierEditor?.color ?? '#64748B'}
            onClose={() => setTierEditor(null)}
            onSave={handleSaveTier}
          />
        </>
      ) : null}

    </div>
  );
};

export default TierListMaker;
