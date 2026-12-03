const extensionIconDesigns = {
  'pin-and-list': 'Pin and List',
  'map-index': 'Map Index',
  'list-finder': 'List Finder',
  'lens-frame': 'Lens Frame',
  'search-panel': 'Search Panel'
};

const extensionIconPalettes = {
  gray: { light: ['#414B55', '#FCFDFF', '#D3DFE8', '#A8B6C2'], dark: ['#D3DFE8', '#202832', '#344451', '#526370'] },
  red: { light: ['#9F323A', '#FFF6F6', '#FFD3D3', '#F6A2A8'], dark: ['#FFCBCB', '#581B24', '#78262E', '#9E414A'] },
  orange: { light: ['#904318', '#FFF8F0', '#FFDCBD', '#F5B079'], dark: ['#FFD9B9', '#51270E', '#723B16', '#8F5226'] },
  yellow: { light: ['#6F520A', '#FFF9E5', '#FFE6A2', '#EAC569'], dark: ['#FFE49A', '#3F2B04', '#58410A', '#775A15'] },
  green: { light: ['#205C3B', '#F2FFF7', '#BEEAD0', '#86C7A1'], dark: ['#BDEBD0', '#143A28', '#215136', '#39694C'] },
  blue: { light: ['#23559A', '#F3F8FF', '#C9E0FF', '#8BB5F3'], dark: ['#C6DEFF', '#142E55', '#224577', '#395A8C'] },
  purple: { light: ['#643A8A', '#FBF5FF', '#EAD6FF', '#CDA7ED'], dark: ['#E5CDFF', '#361C50', '#51296F', '#69428C'] }
};

const extensionIconDesignKey = 'extensionIconDesign';
const extensionIconPaletteKey = 'extensionIconPalette';
const defaultExtensionIconDesign = 'pin-and-list';
const defaultExtensionIconPalette = 'green';

function readExtensionIcon(settings) {
  const design = settings[extensionIconDesignKey];
  const palette = settings[extensionIconPaletteKey];
  return {
    design: typeof design === 'string' && Object.hasOwn(extensionIconDesigns, design)
      ? design : defaultExtensionIconDesign,
    palette: typeof palette === 'string' && Object.hasOwn(extensionIconPalettes, palette)
      ? palette : defaultExtensionIconPalette
  };
}

function extensionIconPath(design, palette, theme, size) {
  return `icons/${design}/${palette}-${theme}-${size}.png`;
}
