export const Colors = {
  obsidianBg: '#12100E',
  walnutSurface: '#1D1916',
  walnutSurfaceHigh: '#29231E',
  brassGold: '#D99B52',
  brassGoldSoft: '#4A3720',
  creamText: '#F4EDE2',
  warmMutedText: '#A09588',
  subtleBorder: '#332C26',
  vinylBlack: '#161514',
  vinylGroove: '#2B2825',
  crimsonAccent: '#C94A3E',
  sageSuccess: '#56A87A',
} as const;

export const VinylLabelPalettes = [
  '#D99B52', // Warm Amber Gold
  '#B84A39', // Vintage Crimson
  '#4A7C6F', // Sage Teal
  '#7E5A9B', // Velvet Plum
  '#C96F44', // Burnt Terracotta
  '#46698F', // Midnight Denim
] as const;

export function randomVinylColor(): string {
  const idx = Math.floor(Math.random() * VinylLabelPalettes.length);
  return VinylLabelPalettes[idx];
}
