# Visual direction

> Status: written before the UI and implemented in milestones M1–M4; see the README for what was cut.
> All airlines, logos and data are fictional. This is a demo.

## Idea in one line

**"The cabin is the interface."** Most check-in flows look like generic forms with a seat
grid dropped in. Here the seat map is drawn as a top-down cross-section of the aircraft, and
the rest of the flow borrows from real travel paper (boarding-pass stubs, perforations,
monospace codes) so the product feels like one object, not a template.

## Two fictional brands, one component set

Everything below is a token. Components never know which brand is active.

| Token role         | Orvenna Airways (full-service)                        | Pikko (low-cost)                                                         |
| ------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------ |
| Personality        | calm, unhurried, premium                              | loud, quick, cheerful                                                    |
| `--color-surface`  | warm paper `#FBF7F0`                                  | white `#FFFFFF`                                                          |
| `--color-ink`      | deep ink `#14213D`                                    | near-black `#111111`                                                     |
| `--color-accent`   | terracotta `#C2502E` (6.4:1 on white)                 | signal yellow `#FFD23F` (used as a fill under black text, never as text) |
| `--color-seat`     | ink outline on paper                                  | black outline on white                                                   |
| Display font       | Source Serif 4 (self-hosted)                          | Barlow Condensed (self-hosted)                                           |
| Body font          | Public Sans                                           | Barlow                                                                   |
| `--radius-control` | 6px                                                   | 999px (pill)                                                             |
| Seat pricing rule  | standard seats free; extra legroom and exit rows paid | every seat paid; "assign me a free random seat" option                   |

Shared across brands: 4px spacing scale, a monospace face (`ui-monospace`) for booking
codes, seat numbers, gates and times, and status colors that always come with an icon
or pattern.

## Seat map (the memorable part)

```
            ╭─────────╮          ← nose, cockpit (decorative, aria-hidden)
         ╭──┴─────────┴──╮
         │  A  B  C   D  E  F │  ← column headers
     1   │ [ ][ ][ ] │ [ ][ ][ ] │ 1
     2   │ [ ][▨][ ] │ [ ][ ][ ] │ 2      ▨ occupied: hatched + ×
  ═EXIT══╡ [$][$][$] │ [$][$][$] ╞══EXIT═  ← door gaps in the fuselage mark exit rows
    12   │ [ ][◉][ ] │ [ ][ ][ ] │ 12     ◉ held by you: thick ring + mm:ss
   ░░░░░ wing zone (subtle tint on the fuselage edge) ░░░░░
```

- **Shape language**: each seat is a rounded "seat back" shape, not a square cell. Extra
  legroom seats are visibly deeper. Aisle is real empty space with row numbers in it.
- **States never rely on color alone**:
  available = outline; selected for current passenger = filled + passenger initials;
  held by you = thick ring + countdown; occupied = diagonal hatch + "×";
  not eligible (e.g. infant in exit row) = dashed outline + "⊘" and a reason on focus.
- **Price** appears on the seat only when it is paid (`€`/`₺` short form). Full price, seat
  features and eligibility reason live in a detail panel that follows focus.
- **Live feed**: when another (simulated) passenger takes a seat, it fades to hatched with
  a short ring pulse (disabled under `prefers-reduced-motion`) and a polite screen reader
  announcement only if it affects the seat you are on or holding.
- **Conflict**: if your hold request loses the race, the seat shakes once (no motion under
  reduced motion), a toast explains "12C was just taken", and focus stays on the map with
  the nearest comparable seat suggested.
- **Passenger rail**: chips above the map ("1 Ayşe · 12C", "2 Can · –"); the active one
  decides who the next seat is for.

## Motion

Short and functional only: 150–200ms state transitions, one pulse for live changes, a
progress bar that drains in the hold timer. Everything respects `prefers-reduced-motion`.

## Accessibility contract

- WCAG 2.1 AA contrast for text and UI boundaries in both brands.
- Seat map: `role="grid"` with row and column headers, roving tabindex, arrow keys,
  Home/End, Enter/Space to select. Every seat has a full name, e.g.
  "Seat 12C, aisle, exit row, 25 euros, available".
- Visible focus ring in a brand-independent style (2px ink + 2px surface offset).
- Live updates through a single polite live region; errors through `role="alert"`.
- Logical CSS properties everywhere so RTL can be added later.

## Boarding pass

A ticket with a perforated stub (CSS mask), big monospace seat and gate, passenger name,
flight, boarding time in the airport's local time zone, and a QR-like code (decorative,
labelled as demo). A print stylesheet removes chrome and prints one pass per page.

> Built differently: the stub uses a dashed rule with two notches instead of a CSS mask, and
> the QR-like code was cut in favour of a readable boarding code, so nothing pretends to scan.

See [wireframes.md](./wireframes.md) for the four screens.
