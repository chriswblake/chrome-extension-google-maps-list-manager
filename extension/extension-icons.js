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

function extensionIconSourcePath(design) {
  return `icons/${design}.svg`;
}

async function loadExtensionIconSource(design) {
  const response = await fetch(extensionIconSourcePath(design));
  if (!response.ok) throw new Error(`Could not load icon design: ${design}`);
  return response.text();
}

function extensionIconDataUrl(source, palette, theme) {
  const [tile, ink, accent, fold] = extensionIconPalettes[palette][theme];
  const colors = { tile, ink, accent, fold };
  const svg = source.replace(/var\(--icon-(tile|ink|accent|fold), #[0-9A-Fa-f]{6}\)/g, (_, role) => colors[role]);
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

async function loadExtensionIconImage(design, palette, theme) {
  const image = new Image();
  image.src = extensionIconDataUrl(await loadExtensionIconSource(design), palette, theme);
  await image.decode();
  return image;
}

function drawExtensionIcon(image, size) {
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, size, size);
  return context;
}

async function generateDefaultExtensionIconPngs() {
  const image = await loadExtensionIconImage(defaultExtensionIconDesign, defaultExtensionIconPalette, 'light');
  const entries = await Promise.all([16, 32, 48, 128].map(async size => {
    const { canvas } = drawExtensionIcon(image, size);
    return [size, await canvas.convertToBlob({ type: 'image/png' })];
  }));
  return Object.fromEntries(entries);
}
