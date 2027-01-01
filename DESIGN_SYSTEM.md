# Cineflex Design System

This document outlines the visual identity, UI tokens, and component guidelines for the Cineflex streaming platform. This system is designed to replicate the premium, immersive experience of Netflix while maintaining high performance and responsiveness.

---

## 1. Design Philosophy
- **Immersive Dark Mode**: The UI uses a deep black palette to minimize eye strain and make content (posters and backdrops) the focus.
- **Content-First Hierarchy**: High-resolution imagery with subtle gradient overlays ensures metadata remains readable without distracting from the artwork.
- **Tactile Transitions**: Every interaction (hover, navigation, toggle) uses smooth, intentional easing (0.2s to 0.4s) to provide a premium "fluid" feel.
- **Netflix Signifiers**: Use of the signature red accent (`#E50914`), bold typography, and cinematic "poster rows" with horizontal scrolling.

---

## 2. Color Palette

### Core Palette
| Token | Hex / RGBA | Usage |
| :--- | :--- | :--- |
| Background Primary | `#141414` | Global body background, main page sections. |
| Background Secondary | `#181818` | Hover popups, card backgrounds, dropdown options. |
| Accent Red | `#E50914` | Primary brand color, selection, buttons, progress indicators. |
| Text Primary | `#FFFFFF` | Main headings, active nav links, white buttons. |
| Text Secondary | `#E5E5E5` | Row titles, secondary labels. |
| Text Muted | `#808080` | Footer text, disclaimer text, year labels. |
| Match Green | `#46D369` | Match percentage indicators in popups. |

### Overlays & Gradients
| Type | Value | Usage |
| :--- | :--- | :--- |
| Hero Left | `linear-gradient(to right, rgba(0,0,0,0.7), transparent)` | Fades backdrop image for text readability. |
| Hero Bottom | `linear-gradient(to top, #141414, transparent)` | Smoothly blends hero into content rows. |
| Top Bar Overlay | `linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)` | Player controls and Navbar shadows. |
| Bottom Bar Overlay | `linear-gradient(to top, rgba(0,0,0,0.85), transparent)` | Episode info in player. |
| Row Edge Fade | `linear-gradient(to right, #141414, transparent)` | Soft edge for media rows. |

---

## 3. Typography
- **Font Family**: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;`
- **Antialiasing**: `-webkit-font-smoothing: antialiased;`

### Type Scale
| Size | Weight | Usage |
| :--- | :--- | :--- |
| `text-6xl` | `900 (Black)` | Hero titles (Desktop). |
| `text-4xl` | `900 (Black)` | Hero titles (Mobile), Detail page titles. |
| `text-xl` | `600 (Semibold)` | Media row titles. |
| `text-sm` | `400 (Regular)` | Global body text, descriptions. |
| `text-xs` | `700 (Bold)` | Badges, labels (S1E1), metadata tags. |

- **Text Shadow**: `2px 2px 4px rgba(0,0,0,0.5)` (used on hero/overlay text for readability).

---

## 4. Spacing & Layout
- **Global Padding**: `px-4` (Mobile), `px-12` (Desktop).
- **Section Spacing**: `space-y-8` (Mobile), `space-y-12` (Desktop).
- **Max Width**: `max-w-7xl` for contained sections (Footer), full-width for media rows.
- **Gaps**: `gap-2` to `gap-4` in flex layouts and grids.

---

## 5. Breakpoints
| Prefix | Value | Usage |
| :--- | :--- | :--- |
| `sm` | `640px` | Small mobile devices. |
| `md` | `768px` | Tablets and desktop transition. Navbar switches layout here. |
| `lg` | `1024px` | Standard laptop screens. |
| `xl` | `1280px` | Large monitors. |

---

## 6. Components

### Navbar
- **Height**: 64px.
- **Background**: Dark gradient at the top of the page, `#141414` at 95% once scrolled (`window.scrollY > 20`).
- **Styles**: Sticky top, `z-index: 50`.
- **Search**: Expandable input with `300ms` width transition.

### Media Cards
- **Aspect Ratio**: `16/9` (Landscape).
- **Width**: `--card-w` (168px, 210px from `sm`, 250px from `lg`, 290px from `2xl`). Use `fluid` in grids.
- **Border Radius**: `6px`.
- **Caption**: Title, then year and rating, always visible under the image.
- **Hover Behavior** (mouse only): backward tilt, sheen sweep, and the name, play and other buttons fade in on the picture. The trailer plays under them after a moment. Nothing may stick out over other cards.

### Buttons
- **Primary (Play)**: `.btn .btn-primary`, white with black text, 4px radius.
- **Secondary (More Info, My List)**: `.btn .btn-secondary`, translucent grey.
- **Icon Button**: `.btn .btn-icon`, round with a light border.
- **Filter**: `.chip`, with `aria-pressed` for the selected state.
- **Tab**: `.tab`, with `aria-selected`; red underline when active.
- **Surprise Me**: Outlined pill, `border: 1px solid #4b5563`, `hover:border-white`.

---

## 7. Animations & Transitions
- **Standard Transition**: `0.2s ease` on the specific properties that change. Never a global `*` transition; it makes scrolling and Motion animations lag.
- **Reduced motion**: Respected everywhere through `MotionConfig` and a media query.
- **Hero Fade**: `0.6s easeOut` (using `framer-motion` / `motion`).
- **Modal Entry**: `0.3s` fade and scale.
- **Scroll Behavior**: `scroll-smooth` for all container scrolling.

---

## 8. Z-index Scale
| Level | Value | Components |
| :--- | :--- | :--- |
| Base | `1` | Normal page flow. |
| Overlays | `10` | Media row edge fades, player bars. |
| Hovered Card | `50` | Active media card scaling. |
| Navigation | `50` | Global Navbar. |
| Popups/Modals | `1000+` | React Portals, Trailer modals. |

---

## 9. Gradients Reference (CSS)
```css
/* Hero Left Shadow */
background: linear-gradient(to right, rgba(0,0,0,0.7), transparent);

/* Hero Bottom Blend */
background: linear-gradient(to top, #141414 0%, rgba(20,20,20,0.5) 20%, transparent 50%);

/* Watch Page Bar Top */
background: linear-gradient(to bottom, rgba(0,0,0,0.9), rgba(0,0,0,0.7));

/* Watch Page Bar Bottom */
background: linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.7));
```

---

## 10. How to Apply This System
1. **Reset Styles**: Use a standard CSS reset or `Tailwind Preflight`.
2. **Define Variables**: Set `--netflix-dark: #141414` and `--netflix-red: #E50914` in `:root`.
3. **Background**: Apply `#141414` to the `body` and `html`.
4. **Layout**: Use `display: flex` and `flex-column` for the main wrapper to ensure Footers stick to the bottom.
5. **Transitions**: Add `transition-colors` (or similar) per element.
   Text on dark backgrounds should be at least `white/60` so it stays readable.
6. **Icons**: Use `lucide-react` with standard sizes (`16px`, `20px`, `24px`).
