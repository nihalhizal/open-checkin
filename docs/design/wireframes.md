# Wireframes (mobile first, 360px)

Low fidelity. Layout and content priority only; visuals come from [direction.md](./direction.md).
Wider screens keep the same order and add a side column where noted.

Shared header on every screen:

```
┌──────────────────────────────────┐
│ [logo] Orvenna      EN | TR      │
│ DEMO · fictional airline         │
│ ● Find ─ ○ Passengers ─ ○ Seats ─ ○ Review │  ← step indicator, current step has aria-current
└──────────────────────────────────┘
```

## 1. Find booking

```
┌──────────────────────────────────┐
│ Online check-in                  │  h1
│ Check in from 48h to 1h before   │  (text comes from brand config)
│                                  │
│ Booking reference                │
│ [ ORV7K2              ]          │  6 chars, uppercase, monospace
│ Last name                        │
│ [ Yılmaz              ]          │
│                                  │
│ [      Find my booking      ]    │  primary; shows spinner + "Searching…" while loading
│                                  │
│ ┌ Try a demo booking ──────────┐ │
│ │ ORV7K2 · Yılmaz  (2 adults)  │ │  buttons fill the form
│ │ ORV3INF · Demir (adult+infant)│ │
│ │ ORV9CF · Kaya  (seat conflict)│ │
│ └──────────────────────────────┘ │
│ Switch airline: Pikko →          │  demo-only link
└──────────────────────────────────┘
States: field errors (inline + summary), not found (404), server error (500, retry), offline.
```

## 2. Passengers

```
┌──────────────────────────────────┐
│ IST → AMS · OV 218 · 18 Dec 09:40│  flight summary card
│                                  │
│ Who is checking in?              │  h1
│ [x] Ayşe Yılmaz      Adult       │
│     ✓ Details complete           │
│ [x] Can Yılmaz       Adult       │
│     ! Passport details missing   │
│     ┌ Passport number  [      ] ┐│  expands inline (Signal Forms)
│     │ Nationality      [ ▾    ] ││
│     │ Expiry date      [      ] ││
│     └───────────────────────────┘│
│                                  │
│ [   Continue to seats (2)   ]    │  disabled with reason until valid
└──────────────────────────────────┘
States: loading skeleton, nobody selected (empty), save error with retry.
```

## 3. Seat map

```
┌──────────────────────────────────┐
│ Choose seats                     │  h1
│ (1 Ayşe · 12C ◉ 4:32) (2 Can · –)│  passenger rail; active chip outlined
│ Legend: ○ free  ▨ taken  ◉ held  ⊘ not allowed  $ paid │
│        ╭───────────╮             │
│        │ A B C  D E F │          │
│      1 │ ○ ○ ○  ○ ▨ ○ │          │
│      … │              │          │
│ EXIT 12│ $ $ ◉  $ $ $ │EXIT      │
│      … │              │          │
│ ┌ Seat 12C ───────────────────┐  │  detail panel follows focus
│ │ Aisle · Exit row · €25       │  │  (side column on ≥ 900px)
│ │ Held for Ayşe · 4:32 left    │  │
│ │ [Release]                    │  │
│ └──────────────────────────────┘ │
│ ● Live: connected                │  reconnecting… / offline states
│ [ Continue · €25 ]  [Skip seats] │  Pikko only: [Assign free random seat]
└──────────────────────────────────┘
States: loading map, feed reconnecting (with backoff), seat taken while holding (toast + suggestion),
hold expired (seat released, announcement), map load error with retry.
```

## 4. Review → Boarding pass

```
┌──────────────────────────────────┐
│ Review and confirm               │
│ Ayşe Yılmaz   12C   €25          │
│ Can Yılmaz    14A   free         │
│ Total         €25                │
│ [x] I confirm the dangerous goods notice │
│ [      Confirm check-in     ]    │
└──────────────────────────────────┘
        ↓ success
┌──────────────────────────────────┐
│ You're checked in                │
│ ┌────────────────────┬─────────┐ │
│ │ ORVENNA     BOARDING PASS    │ │
│ │ YILMAZ/AYSE                  │ │
│ │ IST → AMS   OV 218           │ │
│ │ SEAT 12C  GATE B4  BOARD 09:00│ │
│ ├ ─ ─ ─ ─ perforation ─ ─ ─ ─ ┤ │
│ │ [code]  DEMO – not valid     │ │
│ └──────────────────────────────┘ │
│ [Print]  [Next passenger ›]      │
└──────────────────────────────────┘
States: confirm loading, confirm error (holds kept, retry), hold expired before confirm (back to seats).
```
