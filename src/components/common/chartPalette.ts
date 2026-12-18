// Fixed-order categorical palette (validated for CVD-safety per the design
// system's dataviz guidance). Always assign by series identity, never cycle.
export const CATEGORICAL = [
  '#257de0', // 1 blue
  '#f47230', // 2 orange
  '#00b894', // 3 aqua
  '#f2a600', // 4 yellow
  '#ee7fac', // 5 magenta
  '#008a17', // 6 green
  '#6a4ce2', // 7 violet
  '#ec4647', // 8 red
];

export const STATUS = {
  good: '#0aac23',
  warning: '#fbb315',
  serious: '#f18a59',
  critical: '#dc3c3d',
};

export const CHART_INK = {
  primary: '#191919',
  secondary: '#666666',
  grid: '#e7e7e7',
  axis: '#c2c2c2',
};
