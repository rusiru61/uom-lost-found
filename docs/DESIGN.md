# Design system

Reference: Dribbble "AI SaaS Landing Page Design" (Nixtio). Light, rounded, purple-to-orange.

## Tokens (defined in `frontend/src/index.css`)
| Token | Value | Use |
|---|---|---|
| `ink` | #0f0f14 | Text |
| `muted` | #6b6672 | Secondary text |
| `line` | #ece4e0 | Borders |
| `cream` | #fff4f0 | Page and shell background |
| `brand-500` | #7c3aed | Purple, focus rings, active states |
| `accent-500` | #f97316 | Orange, end of gradient |
| `lost` / `found` | #e11d48 / #059669 | Status colors |
| `rounded-card` | 1.75rem | Cards |
| `shadow-soft` | purple tint | Raised surfaces |

Gradient utilities: `bg-brand-gradient`, `text-brand-gradient`, `bg-backdrop`.
Font: Plus Jakarta Sans (self-hosted via @fontsource-variable).

## Rules
- Light theme only.
- Gradient backdrop + big cream card: landing and auth only. App pages sit on plain cream.
- Buttons are fully rounded. Primary = gradient, secondary = white with border, danger = red outline.
- Cards: white, `rounded-card`, thin `line` border, soft shadow on hover. No glassmorphism.
- Phones get a bottom tab bar. Desktop gets a floating pill navbar.
- Every list needs a skeleton, an empty state and an error state.
- Use `useToast()` for success and error feedback. Keep action names consistent (button "Post item" -> toast "Item posted").

## Components (`components/ui`)
Button, Badge, Skeleton, Toast (+ `useToast`).
