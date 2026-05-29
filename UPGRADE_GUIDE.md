# ResilioNet — Premium UI Upgrade Guide
## What replaces what, in priority order

---

## PRIORITY ORDER (biggest visual impact first)

### 🔴 P1 — Do these FIRST (30 min total, 10x visual upgrade)
| File | Replaces | Impact |
|------|----------|--------|
| `src/index.css` | Your existing index.css | Background HEX grid, neon glow variables, scanline fix |
| `src/components/DashboardLayout.jsx` | Existing DashboardLayout | Animated HEX grid bg, cinematic ambient orbs |
| `src/hooks/useCountUp.js` | New file | Animated number counters for all score cards |
| `src/components/StatCard.jsx` | New file | Glowing stat cards with animated borders |

### 🟡 P2 — Do these second (45 min, makes it look cinematic)
| File | Replaces | Impact |
|------|----------|--------|
| `src/pages/ThreatMap.jsx` | Existing ThreatMap | Redesigned with animated orbs, premium stat cards |
| `src/components/RiskGauge.jsx` | New file | Circular SVG gauge with animated stroke |
| `src/components/StreamingText.jsx` | New file | Token-by-token streaming text with cursor |

### 🟢 P3 — Do last (polish pass, 20 min)
| File | Replaces | Impact |
|------|----------|--------|
| `src/components/GlowButton.jsx` | New file | Premium CTA buttons with particle burst |
| `src/components/PageHeader.jsx` | New file | Consistent futuristic page headers |
| `src/components/AlertBadge.jsx` | New file | Pulsing severity badges |

---

## WHAT TO AVOID
- ❌ Don't add more pages before polishing existing ones
- ❌ Don't use CSS backdrop-filter on everything (kills mobile perf)
- ❌ Don't add particle libraries (too heavy, not worth it)
- ❌ Don't animate every single element (visual noise)
- ❌ Don't use purple/gradient combos (overdone AI look)

## THE 3 THINGS JUDGES WILL REMEMBER
1. The HEX grid background that subtly moves
2. Numbers counting up on page load
3. The streaming AI text cursor blinking as the plan generates
