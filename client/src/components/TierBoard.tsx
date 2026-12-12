import React from 'react';
import { Draggable, DraggableRenderer, translate } from 'dragology';
import { Chart, ChartFilter, Tier } from '@/data/data-types';

type BoardState = {
  tiers: Tier[];
  tierDropTarget?: { chartId: number; tierId: string; anchorX: number; anchorY: number };
};

interface TierBoardProps {
  charts: Chart[];
  tiers: Tier[];
  filter: ChartFilter;
  onTiersChange: (tiers: Tier[]) => void;
  onEditTier: (tierId: string) => void;
  onRemoveTier: (tierId: string) => void;
}

const WIDTH = 1000;
const CHART_SIZE = 76;
const PITCH = 88;
const TIER_COLUMNS = 10;
const AVAILABLE_COLUMNS = 10;
const TIER_HEADER_HEIGHT = 38;
const TIER_CONTENT_TOP = 46;
const CHARTS_X = 24;
const TIER_DROP_X = [62, 262, 462, 662, 862];

function getTierRowHeight(tier: Tier): number {
  if (tier.charts.length === 0) return 74;
  const chartRows = Math.max(1, Math.ceil(tier.charts.length / TIER_COLUMNS));
  return TIER_CONTENT_TOP + chartRows * PITCH + 10;
}

function moveChart(state: BoardState, chart: Chart, destinationTierId: string | null, index: number): BoardState {
  const tiers = state.tiers.map((tier) => ({
    ...tier,
    charts: tier.charts.filter((item) => item.id !== chart.id),
  }));

  if (destinationTierId !== null) {
    const destination = tiers.find((tier) => tier.tierId === destinationTierId);
    if (destination) {
      destination.charts.splice(index, 0, chart);
    }
  }

  return { tiers };
}

function samePlacement(a: BoardState, b: BoardState): boolean {
  return a.tiers.every((tier, tierIndex) =>
    tier.charts.length === b.tiers[tierIndex].charts.length &&
    tier.charts.every((chart, chartIndex) => chart.id === b.tiers[tierIndex].charts[chartIndex].id),
  );
}

function getTierDropYs(tier: Tier): number[] {
  if (tier.charts.length === 0) {
    return [TIER_HEADER_HEIGHT / 2, TIER_HEADER_HEIGHT + (getTierRowHeight(tier) - TIER_HEADER_HEIGHT) / 2];
  }

  const rows = Math.ceil(tier.charts.length / TIER_COLUMNS);
  return [TIER_HEADER_HEIGHT / 2, ...Array.from(
    { length: rows },
    (_, index) => TIER_CONTENT_TOP + index * PITCH + CHART_SIZE / 2,
  )];
}

function getTierMoveOptions(state: BoardState, chart: Chart): BoardState[] {
  const sourceTier = state.tiers.find((tier) => tier.charts.some((item) => item.id === chart.id));
  const options: BoardState[] = [];

  for (const destination of state.tiers) {
    const destinationLength = destination.charts.length - (destination.tierId === sourceTier?.tierId ? 1 : 0);
    for (let index = 0; index <= destinationLength; index++) {
      const candidate = moveChart(state, chart, destination.tierId, index);
      if (!samePlacement(candidate, state)) options.push(candidate);
    }

    const removedFromDestination = destination.tierId === sourceTier?.tierId;
    const appendIndex = destination.charts.length - (removedFromDestination ? 1 : 0);
    const appendState = moveChart(state, chart, destination.tierId, appendIndex);
    if (!samePlacement(appendState, state)) {
      const destinationWithoutSource = {
        ...destination,
        charts: removedFromDestination ? destination.charts.filter((item) => item.id !== chart.id) : destination.charts,
      };
      for (const anchorX of TIER_DROP_X) {
        for (const anchorY of getTierDropYs(destinationWithoutSource)) {
          options.push({
            ...appendState,
            tierDropTarget: { chartId: chart.id, tierId: destination.tierId, anchorX, anchorY },
          });
        }
      }
    }
  }

  const returnedToLibrary = moveChart(state, chart, null, 0);
  if (!samePlacement(returnedToLibrary, state)) options.push(returnedToLibrary);
  return options;
}

function getAvailableChartMoveOptions(state: BoardState, chart: Chart): BoardState[] {
  return state.tiers.flatMap((tier) =>
    Array.from({ length: tier.charts.length + 1 }, (_, index) => moveChart(state, chart, tier.tierId, index)),
  ).filter((candidate) => !samePlacement(candidate, state));
}

function reorderTier(state: BoardState, tierId: string, destinationIndex: number): BoardState {
  const tiers = [...state.tiers];
  const sourceIndex = tiers.findIndex((tier) => tier.tierId === tierId);
  if (sourceIndex === -1 || sourceIndex === destinationIndex) return state;
  const [tier] = tiers.splice(sourceIndex, 1);
  tiers.splice(destinationIndex, 0, tier);
  return { tiers };
}

function getTierReorderOptions(state: BoardState, tierId: string): BoardState[] {
  // Keep the current order as a valid drop state so clicks and small pointer movement never force a swap.
  return state.tiers.map((_, index) => reorderTier(state, tierId, index));
}

const TierBoard: React.FC<TierBoardProps> = ({
  charts,
  tiers,
  filter,
  onTiersChange,
  onEditTier,
  onRemoveTier,
}) => {
  const chartById = new Map(charts.map((chart) => [chart.id, chart]));
  const availableCharts = charts.filter((chart) => {
    const levels = filter.mode === 'singles' ? chart.singlesLevels : chart.doublesLevels;
    return levels?.includes(filter.level ?? 21) ?? false;
  });

  const draggable: Draggable<BoardState> = ({ state, d, draggedId }) => {
    const assignedIds = new Set(state.tiers.flatMap((tier) => tier.charts.map((chart) => chart.id)));
    const visibleAvailable = availableCharts.filter((chart) => !assignedIds.has(chart.id));
    const draggedChartId = draggedId?.startsWith('chart-') ? Number(draggedId.slice('chart-'.length)) : null;
    const draggedChart = draggedChartId === null ? undefined : chartById.get(draggedChartId);
    if (draggedChart && !assignedIds.has(draggedChart.id) && !visibleAvailable.some((chart) => chart.id === draggedChart.id)) {
      visibleAvailable.push(draggedChart);
    }
    const tierHeights = state.tiers.map(getTierRowHeight);
    let y = 38;

    const tierNodes = state.tiers.map((tier, tierIndex) => {
      const rowY = y;
      const rowHeight = tierHeights[tierIndex];
      y += rowHeight + 8;

      const tierLayerId = `tier-${tier.tierId}`;

      return (
        <g
          id={tierLayerId}
          transform={translate(0, rowY)}
          dragologyZIndex={draggedId === tierLayerId ? '/1' : false}
          dragologyOnDrag={state.tiers.length > 1 ? () => d.closest(getTierReorderOptions(state, tier.tierId)).withFloating() : undefined}
          style={{ cursor: 'grab' }}
        >
          <rect transform={translate(12, 0)} width={WIDTH - 24} height={rowHeight} rx={8} fill="#fff" stroke={tier.color} strokeWidth={2} />
          <rect transform={translate(12, 0)} width={WIDTH - 24} height={TIER_HEADER_HEIGHT} rx={8} fill={tier.color} />
          <rect
            transform={translate(12, 0)}
            width={WIDTH - 24}
            height={rowHeight}
            rx={8}
            fill="none"
            stroke="#2563EB"
            strokeWidth={state.tierDropTarget?.tierId === tier.tierId ? 3 : 0}
            strokeDasharray="7 4"
            pointerEvents="none"
          />
          <text
            transform={translate(52, TIER_HEADER_HEIGHT / 2)}
            dominantBaseline="middle"
            fill="#FFFFFF"
            stroke="#000000"
            strokeOpacity={0.3}
            strokeWidth={1.5}
            paintOrder="stroke"
            fontSize={18}
            fontWeight={700}
          >
            {tier.name}
          </text>
          <text transform={translate(20, TIER_HEADER_HEIGHT / 2)} dominantBaseline="middle" fill="#FFFFFF" fontSize={18} aria-label="Drag to reorder tier">⠿</text>
          <g
            id={`edit-${tier.tierId}`}
            transform={translate(WIDTH - 80, 5)}
            role="button"
            tabIndex={0}
            aria-label={`Edit ${tier.name} tier`}
            style={{ cursor: 'pointer' }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onEditTier(tier.tierId)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onEditTier(tier.tierId);
              }
            }}
          >
            <rect width={28} height={28} rx={4} fill="#FFFFFF" fillOpacity={0.18} />
            <path d="M6 19.5 7 15l9.7-9.7a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L10 20l-4 .5Z M14.9 7.1l3 3" fill="none" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g
            id={`remove-${tier.tierId}`}
            transform={translate(WIDTH - 46, 5)}
            role="button"
            tabIndex={state.tiers.length > 1 ? 0 : -1}
            aria-label={state.tiers.length > 1 ? `Remove ${tier.name} tier` : 'At least one tier is required'}
            aria-disabled={state.tiers.length <= 1}
            style={{ cursor: state.tiers.length > 1 ? 'pointer' : 'not-allowed', opacity: state.tiers.length > 1 ? 1 : 0.5 }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => { if (state.tiers.length > 1) onRemoveTier(tier.tierId); }}
            onKeyDown={(event) => {
              if ((event.key === 'Enter' || event.key === ' ') && state.tiers.length > 1) {
                event.preventDefault();
                onRemoveTier(tier.tierId);
              }
            }}
          >
            <rect width={28} height={28} rx={4} fill="#FFFFFF" fillOpacity={0.18} />
            <path d="m9 9 10 10m0-10L9 19" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
          </g>
          {tier.charts.map((chart, index) => {
            const itemId = `chart-${chart.id}`;
            const isTierDropTarget = state.tierDropTarget?.chartId === chart.id && state.tierDropTarget.tierId === tier.tierId;
            const chartX = isTierDropTarget
              ? state.tierDropTarget!.anchorX
              : CHARTS_X + (index % TIER_COLUMNS) * PITCH;
            const chartY = isTierDropTarget
              ? state.tierDropTarget!.anchorY - CHART_SIZE / 2
              : TIER_CONTENT_TOP + Math.floor(index / TIER_COLUMNS) * PITCH;

            return (
              <g
                id={itemId}
                transform={translate(chartX, chartY)}
                dragologyZIndex={draggedId === itemId ? '/1' : false}
                dragologyOnDrag={() => d.closest(getTierMoveOptions(state, chart)).withFloating().onDrop((finalState) => ({ tiers: finalState.tiers }))}
                style={{ cursor: 'grab' }}
              >
                <rect width={CHART_SIZE} height={CHART_SIZE} rx={5} fill="#f3f4f6" />
                <image href={chart.imagePath} width={CHART_SIZE} height={CHART_SIZE} preserveAspectRatio="xMidYMid slice" />
                <title>{chart.name}</title>
              </g>
            );
          })}
        </g>
      );
    });

    const availableY = y + 4;
    const availableRows = Math.max(1, Math.ceil(visibleAvailable.length / AVAILABLE_COLUMNS));
    const height = availableY + 54 + availableRows * PITCH + 18;

    return (
      <g>
        <rect width={WIDTH} height={height} fill="#f8fafc" />
        <text transform={translate(16, 25)} fill="#334155" fontSize={16} fontWeight={700}>Tiers</text>
        {tierNodes}
        <g id="available-charts" transform={translate(0, availableY)}>
          <rect transform={translate(12, 0)} width={WIDTH - 24} height={height - availableY - 10} rx={8} fill="#fff" stroke="#cbd5e1" strokeWidth={2} />
          <text transform={translate(24, 29)} fill="#334155" fontSize={17} fontWeight={700}>Available charts</text>
          <text
            transform={translate(24, 68)}
            fill="#64748b"
            fontSize={14}
            opacity={visibleAvailable.length === 0 ? 1 : 0}
            pointerEvents="none"
          >
            No available charts match this mode and level.
          </text>
          {visibleAvailable.map((chart, index) => {
            const chartX = 24 + (index % AVAILABLE_COLUMNS) * PITCH;
            const chartY = 42 + Math.floor(index / AVAILABLE_COLUMNS) * PITCH;
            const itemId = `chart-${chart.id}`;

            return (
              <g
                id={itemId}
                transform={translate(chartX, chartY)}
                dragologyZIndex={draggedId === itemId ? '/1' : false}
                dragologyOnDrag={() => d.closest(getAvailableChartMoveOptions(state, chart)).withFloating().onDrop((finalState) => ({ tiers: finalState.tiers }))}
                style={{ cursor: 'grab' }}
              >
                <rect width={CHART_SIZE} height={CHART_SIZE} rx={5} fill="#f3f4f6" />
                <image href={chart.imagePath} width={CHART_SIZE} height={CHART_SIZE} preserveAspectRatio="xMidYMid slice" />
                <title>{chart.name}</title>
              </g>
            );
          })}
        </g>
      </g>
    );
  };

  const boardHeight = 38 + tiers.reduce((total, tier) => total + getTierRowHeight(tier) + 8, 0)
    + 4 + 54 + Math.max(1, Math.ceil(availableCharts.length / AVAILABLE_COLUMNS)) * PITCH + 18 + PITCH * 2;

  return (
    <div className="overflow-x-auto rounded-lg border bg-slate-50 shadow-sm [&>svg]:block [&>svg]:w-full [&>svg]:min-w-[760px]">
      <DraggableRenderer
        draggable={draggable}
        state={{ tiers }}
        onDropState={(state) => onTiersChange(state.tiers)}
        width={WIDTH}
        height={boardHeight}
      />
    </div>
  );
};

export default TierBoard;
