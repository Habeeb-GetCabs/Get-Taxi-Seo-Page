# Stage 3 — Design audit

## Palette contrast snapshot

Calculated from the current token values using WCAG relative luminance contrast:

| Foreground | Background | Contrast | Text guidance |
|---|---|---:|---|
| Yellow `#FACC15` | Navy `#0A1124` | 12.26:1 | Passes AAA for normal text |
| Yellow `#FACC15` | Deep navy `#060B16` | 12.85:1 | Passes AAA for normal text |
| Yellow `#FACC15` | Slate `#0F172A` | 11.66:1 | Passes AAA for normal text |
| White `#FFFFFF` | Navy `#0A1124` | 18.77:1 | Passes AAA for normal text |
| White `#FFFFFF` | Slate `#0F172A` | 17.85:1 | Passes AAA for normal text |
| Slate `#334155` | White `#FFFFFF` | 10.35:1 | Passes AAA for normal text |
| Muted slate `#64748B` | White `#FFFFFF` | 4.76:1 | Passes AA for normal text |
| Yellow `#FACC15` | White `#FFFFFF` | 1.53:1 | Fails; do not use yellow for text on white |

## Implementation guidance

- Use dark navy/slate text on yellow buttons.
- Use yellow text on navy/dark-slate surfaces.
- Do not use amber/yellow as small text on white or pale-yellow backgrounds.
- Preserve visible focus indicators and labels for all form controls.
- Screenshot-based visual diff and full keyboard/screen-reader review remain pending.
