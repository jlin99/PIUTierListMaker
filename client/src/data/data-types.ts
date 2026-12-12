export type Tier = {
    tierId: string;
    name: string;
    color: string;
    charts: Chart[];
}
  
export type Chart = {
    id: number;
    name: string;
    imagePath: string;
    singlesLevels: number[] | null;
    doublesLevels: number[] | null;
}
  
export type TierList = {
    name: string;
    mode: 'singles' | 'doubles';
    tiers: Tier[];
}

export type ChartFilter = {
    mode: 'singles' | 'doubles';
    level?: number;
};
