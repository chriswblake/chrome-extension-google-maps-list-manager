// Material Symbols Outlined; see material-symbols.LICENSE.
const listToolIcons = {
  none: 'M4 11h16v2H4z',
  title: 'M20 15H17Q16 15 16 14V10Q16 9 17 9H20Q21 9 21 10V11H19.5V10.5H17.5V13.5H19.5V13H21V14Q21 15 20 15ZM13.5 15H9.5V9H13.5Q14.5 9 14.5 10V11Q14.5 12 13.5 12Q14.5 12 14.5 13V14Q14.5 15 13.5 15ZM11 10.5V11.25H13V10.5ZM11 12.75V13.5H13V12.75ZM4.5 15H3V10Q3 9 4 9H7Q8 9 8 10V15H6.5V13.5H4.5ZM4.5 10.5V12H6.5V10.5Z',
  recency: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 2v7l5 3 1-1.6-4-2.4V6z',
  label: 'M4 4h11a2 2 0 0 1 1.6.8L22 12l-5.4 7.2a2 2 0 0 1-1.6.8H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v12h11l4.5-6L15 6z',
  labelPrefix: 'M3 3h18v2H3zm0 4h12v2H3zm0 4h18v2H3zm0 4h12v2H3zm0 4h18v2H3z',
  asc: 'M13 20h-2V7.82l-5.6 5.6L4 12l8-8 8 8-1.4 1.42L13 7.82z',
  desc: 'M13 4h-2v12.18l-5.6-5.6L4 12l8 8 8-8-1.4-1.42L13 16.18z'
};

function listToolIcon(shape) {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(svgNamespace, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svgNamespace, 'path');
  path.setAttribute('d', shape);
  icon.append(path);
  return icon;
}

function decorateListToolSelect(select) {
  const control = document.createElement('span');
  control.className = 'gmlm-list-select';
  const iconByOption = { prefix: 'title', labelValue: 'label' };
  const iconShape = () => listToolIcons[iconByOption[select.value] ?? select.value];
  const icon = listToolIcon(iconShape());
  select.addEventListener('change', () => icon.firstElementChild.setAttribute('d', iconShape()));
  const arrow = document.createElement('span');
  arrow.className = 'gmlm-list-select-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  control.append(select, icon, arrow);
  return control;
}
