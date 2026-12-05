/**
 * Uber Design Lab — semantic tokens.
 * Uber ink-on-paper: near-black, soft off-white and neutral grays.
 * Color is reserved for meaning only: blue = information / sharing,
 * amber = alerting, green = confirmed safe, red = escalation.
 */
const colors = {
  light: {
    text: '#141414',
    tint: '#141414',

    background: '#FAFAF8',
    foreground: '#141414',

    card: '#F1F1EF',
    cardForeground: '#141414',

    primary: '#141414',
    primaryForeground: '#FAFAF8',

    secondary: '#E8E8E5',
    secondaryForeground: '#141414',

    muted: '#EDEDEA',
    mutedForeground: '#62625F',

    accent: '#276EF1',
    accentForeground: '#F7F9FE',
    accentSoft: '#E6EEFD',
    accentInk: '#1A4BAA',

    success: '#0E7A45',
    successSoft: '#DFF1E6',
    warning: '#9A5800',
    warningSoft: '#FBEFD6',

    destructive: '#C23324',
    destructiveForeground: '#FFF6F4',
    destructiveSoft: '#FBE6E2',

    border: '#E0E0DC',
    input: '#E8E8E5',

    map: '#ECECE8',
    mapStreet: '#FCFCFA',
    mapPark: '#DCE6D6',
    mapWater: '#D5E1EC',
    overlay: 'rgba(20,20,20,0.45)',
  },
  radius: 12,
};

export default colors;
