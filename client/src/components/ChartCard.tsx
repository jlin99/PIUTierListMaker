import React from 'react';
import { Chart } from '@/data/data-types';

interface ChartCardProps {
  chart: Chart;
}

const ChartCard: React.FC<ChartCardProps> = ({ chart }) => (
  <img className="h-20 w-20 rounded object-cover" src={chart.imagePath} alt={chart.name} />
);

export default ChartCard;
