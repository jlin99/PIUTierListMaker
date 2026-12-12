import React from 'react';
import { Tier, Chart } from '@/data/data-types';
import ChartCard from './ChartCard';

interface TierRowProps {
  tier: Tier;
  charts: Chart[];
}

const TierRow: React.FC<TierRowProps> = ({ tier, charts }) => {
  return (
    <div className="w-full overflow-hidden rounded-lg border-2 bg-white" style={{ borderColor: tier.color }}>
      <div className="p-2 text-center font-bold text-white" style={{ backgroundColor: tier.color }}>{tier.name}</div>
      <div className="flex min-h-24 flex-wrap gap-2 p-2">
        {charts.map((chart) => <ChartCard key={chart.id} chart={chart} />)}
      </div>
    </div>
  );
};

export default TierRow;
