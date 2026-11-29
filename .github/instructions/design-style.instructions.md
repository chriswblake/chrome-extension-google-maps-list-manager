---
description: Guidelines for adding and modifying UI in the Google Maps desktop extension
applyTo: "extension/**/*"
---

UI added to Google Maps must look native. Before building, inspect the nearest existing Maps element (DevTools) and copy its computed styles and DOM pattern.

## References
Google Maps UI follows Google's Material Design. Consult these before choosing any value:
- Material Design 3 (components, color, typography, shape, state layers): https://m3.material.io
- Material Symbols (icons): https://fonts.google.com/icons
- Google Sans / Roboto (type): https://fonts.google.com/specimen/Roboto
- Material Web (reference component implementations): https://github.com/material-components/material-web
- Accessibility (WCAG 2.1 AA): https://www.w3.org/WAI/WCAG21/quickref/

Source-of-truth order:
1. The live Maps element nearest to the new UI (DevTools computed styles, CSS variables).
2. Material Design 3 spec for that component type.
3. Fallback values in this file.

Values below are fallbacks observed in Maps, not requirements. Prefer 1 and 2 when they differ.

## Principles
- Reuse, don't invent: clone an existing Maps component (button, chip, menu, list row) instead of designing a new one.
- Inherit from the host: use `font-family: inherit`, `color: inherit` where possible. Never load external fonts or icon libraries.
- Flat and quiet: no gradients, heavy shadows, or decorative borders.
- Don't break host layout: no fixed widths on panel content; avoid shifting existing elements.
- Scope all CSS with a `gmlm-` prefix. Never style bare tags or Maps' obfuscated classes in ways that leak.

## Typography
- Font: inherit from page (Google Sans / Roboto). Sizes and weights follow the M3 type scale; match the neighboring element.
- Fallback: body 14px, secondary 12px, weights 400 body / 500 labels. Avoid bold (700).
- Sentence case labels ("Sort lists", not "SORT LISTS").

## Color
Read live colors from Maps via computed styles or CSS variables. Roles follow the M3 color system (surface, on-surface, outline, primary). Fallbacks:

| Use | Value |
| --- | --- |
| Primary text | `#202124` |
| Secondary text | `#5f6368` |
| Disabled text | `#9aa0a6` |
| Divider / border | `#dadce0` |
| Hover background | `rgba(60,64,67,0.08)` |
| Pressed/focus background | `rgba(60,64,67,0.12)` |
| Surface | `#fff` |
| Accent (Maps teal/blue) | `#1a73e8` (links, active), `#007783` (selected list chips) |

- Support dark mode: don't hardcode text/surface colors when inheriting works.
- Selected/active state = tinted background + accent text, not a thick border.

## Shape and spacing
- Sizes, shape, and state layers follow the M3 component spec; match neighboring Maps elements. Fallbacks:
- Spacing on a 4px grid (4, 8, 12, 16, 24).
- Icon buttons: 40×40px hit target, 24px icon, fully round (`border-radius: 50%`).
- Text buttons/chips: height 32–36px, `border-radius: 16–18px` (pill) for chips; 4–8px for cards and menus.
- Menus/popups: white, `border-radius: 8px`, shadow `0 2px 6px rgba(60,64,67,.3)`.
- List rows: 8–16px horizontal padding; separate with 1px `#dadce0` dividers, not boxes.

## Icons
- Take icons from Material Symbols (see References); copy the SVG path inline.
- Style: outline, 24px viewBox, single color via `fill: currentColor`.
- Inline SVG only. Color `#5f6368` default, accent when active.

## Interaction
- Hover: background tint (see Color); transition ≤150ms.
- Focus: visible ring, `outline: 2px solid #1a73e8` (offset 2px); never `outline: none` without a replacement.
- Cursor: `pointer` on clickable items only.
- Provide `aria-label` on icon-only controls and `title` tooltips; support keyboard (Enter/Space/Esc).
- Menus close on outside click and Esc.

## Placement
- Put controls where Maps users already look: in the existing toolbar/header row, beside similar controls.
- Match neighbor alignment, height, and gap exactly.
- Keep to one primary control per feature; hide secondary options in a menu.

## Examples
Illustrative only; replace values with those from the live Maps element or M3 spec.

Icon button (native look):
```css
.gmlm-icon-btn {
  width: 40px; height: 40px;
  border: 0; border-radius: 50%;
  background: transparent;
  color: #5f6368;
  cursor: pointer;
}
.gmlm-icon-btn:hover { background: rgba(60,64,67,0.08); }
.gmlm-icon-btn:focus-visible { outline: 2px solid #1a73e8; outline-offset: 2px; }
.gmlm-icon-btn svg { width: 24px; height: 24px; fill: currentColor; }
```

Selected chip:
```css
.gmlm-chip {
  height: 32px; padding: 0 12px;
  border: 1px solid #dadce0; border-radius: 16px;
  background: #fff; color: #3c4043;
  font: inherit; font-size: 14px; font-weight: 500;
}
.gmlm-chip[aria-pressed="true"] { background: #cef4fa; color: #006d78; border-color: transparent; }
```

Menu:
```css
.gmlm-menu {
  background: #fff; border-radius: 8px; padding: 8px 0;
  box-shadow: 0 2px 6px rgba(60,64,67,.3);
}
.gmlm-menu-item { padding: 0 16px; height: 40px; font-size: 14px; color: #202124; }
.gmlm-menu-item:hover { background: rgba(60,64,67,0.08); }
```

## Avoid
- Custom brand colors, emojis as icons, uppercase labels, drop shadows on inline controls, animations >200ms, modals for simple choices.
