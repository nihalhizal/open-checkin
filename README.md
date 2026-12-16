# open-checkin

A white-label airline online check-in, built with Angular 22. Two fictional airlines share one
codebase: Orvenna Airways (full-service) and Pikko (low-cost). The seat map is the centerpiece:
it is drawn as an aircraft cabin, updates live as simulated passengers take seats, and works
with a keyboard and a screen reader.

> **This is a demo.** The airlines, people, flights and bookings are fictional. Nothing is booked
> and no payment is taken. There is no real backend: a mock API runs in the browser.

**Live demo:** https://open-checkin.vercel.app

![Check-in from booking lookup to boarding pass, then the same flow for the second airline in Turkish](docs/demo.gif)

## Try it

Open the demo, pick an airline and use one of these bookings (they are also listed on the first
screen). Any of the passengers' last names works.

| Airline | Reference | Last name | What it shows                                                                                           |
| ------- | --------- | --------- | ------------------------------------------------------------------------------------------------------- |
| Orvenna | `ORV7K2`  | Yılmaz    | Two adults; one has to add passport details first                                                       |
| Orvenna | `ORV3IN`  | Demir     | An adult with an infant on their lap; add the infant's passport, then exit rows are closed to the adult |
| Orvenna | `ORV9CF`  | Kaya      | Seat conflict: choose seat **3C** and another passenger gets it first                                   |
| Pikko   | `PKK4LW`  | Aydın     | Family with a child (passport missing); every seat is paid, or take a free random seat                  |
| Pikko   | `PKK0DN`  | Arslan    | Everyone is already checked in (empty state)                                                            |
| Either  | `ERR500`  | any       | Simulated server error                                                                                  |

The seat map simulates other passengers taking and freeing seats, and drops the connection now
and then to show reconnecting. To switch that off (as the end-to-end tests do), run
`localStorage.setItem('open-checkin.simulation', 'off')` in the browser console and reload.

## What it does

1. **Find booking**: reference and last name, validated on the client and again by the mock API.
2. **Passengers**: choose who checks in; infants stay with their adult; add missing passport
   details in a form that shows the server's field errors on the right input.
3. **Seats**: a drawn cabin with exit rows, extra legroom, wing and prices. Choosing a seat
   holds it on the server for 3 minutes with a visible countdown. Seats taken by others appear
   live. If someone else wins the race for a seat, the app says so, marks it taken and keeps
   focus on the map.
4. **Review**: seats, prices and running holds, a required dangerous goods statement, then
   check-in. If a hold has run out, the app asks for a new seat instead of failing silently.
5. **Boarding pass**: one pass per seated passenger, with gate, group, sequence and boarding
   time in the departure airport's local time. Prints one pass per page.

Everything is available in English and Turkish, switchable at any time. Dates, times and
currency follow the language.

## Architecture

```mermaid
flowchart TB
  subgraph UI["features/checkin (Angular components, signals)"]
    Shell["BrandShell<br/>header, steps, focus on navigation"]
    Pages["FindBooking → Passengers → Seats → Review → BoardingPasses"]
    Store["CheckinStore<br/>signals, one per airline route"]
    Selection["SeatSelection<br/>per visit of the seat page"]
  end

  subgraph Core["core"]
    Brand["BRAND token<br/>typed BrandConfig"]
    I18n["I18n service<br/>typed messages, Intl"]
    Interceptor["mockApiInterceptor<br/>latency, errors"]
  end

  subgraph Data["data"]
    Api["BookingApi (HttpClient)"]
    Feed["SEAT_FEED<br/>ReconnectingSeatFeed"]
    Socket["SEAT_SOCKET<br/>SimulatedSeatSocket"]
    Mock["Mock backend<br/>handlers + in-memory database"]
  end

  Domain["domain (pure TypeScript)<br/>rules for lookup, documents, eligibility,<br/>pricing, holds, seats, boarding"]

  Pages --> Store
  Pages --> Selection
  Selection --> Api
  Selection --> Feed
  Feed --> Socket
  Socket --> Mock
  Api --> Interceptor --> Mock
  Pages --> Brand
  Pages --> I18n
  Store --> Domain
  Selection --> Domain
  Mock --> Domain
```

- **`domain/`** holds the business rules as pure functions without Angular or RxJS (an ESLint
  rule enforces this). They are simplified on purpose; [RULES.md](src/app/domain/RULES.md)
  lists each rule and what it leaves out.
- **`core/`** has the brand config, translations and the HTTP interceptor that answers `/api/*`.
- **`data/`** has the API client, the seat feed and the mock backend. The seat feed is an
  interface behind an injection token, so the simulated socket can be swapped for a WebSocket
  without touching components.
- **`features/checkin/`** has the screens. Each airline is a route (`/orvenna`, `/pikko`) with
  its own `BRAND` and `CheckinStore`, so nothing leaks between airlines.

## Decisions and trade-offs

| Decision                                                                      | Why                                                                                                                       | Trade-off                                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Brand differences only in a typed `BrandConfig`, never `if (airline ===)`     | Adding a third airline is a config file, not a hunt through components                                                    | Rules that differ need a policy type (for example `SeatPricingPolicy`)      |
| Airline from the URL prefix (`/pikko/...`)                                    | Shareable links, and route-level providers give each airline its own state                                                | A real product would more likely use the domain name                        |
| Signals for state, RxJS only for streams                                      | Signals fit screen state; the seat feed, reconnect backoff, hold countdown and request cancellation are streams by nature | Two models to learn; bridged with `toSignal` and `toObservable`             |
| No state library                                                              | One store service with signals and `computed` covers this flow                                                            | Would revisit for many features sharing state                               |
| Own typed i18n service instead of a library                                   | Message keys are checked by the compiler; switching language needs no reload                                              | No ICU plural syntax or extraction tooling                                  |
| Mock API behind an HTTP interceptor                                           | Components use real `HttpClient` calls with latency and errors, and the server validates again                            | The mock database lives in the tab and resets on reload                     |
| Seat map as a native table with `role="grid"` and a roving tab stop           | One tab stop for 180 seats; arrow keys, Home/End and Page Up/Down; row and column headers are read out                    | More code than a plain list of buttons                                      |
| Each seat's full description is visually hidden text, not `aria-label`        | The visible glyph (price, initials, ×) and the spoken name never disagree, which axe checks                               | Slightly larger DOM                                                         |
| Unavailable seats stay focusable with `aria-disabled`                         | A screen reader user can still hear why a seat is not available                                                           | They need an explicit "not selectable" check on click                       |
| Seat fees are shown but not charged                                           | Payment is out of scope for a demo                                                                                        | The flow stops short of a real airline's                                    |
| Boarding pass shows a readable code instead of a barcode                      | Generating a real IATA BCBP barcode was cut for time                                                                      | Not scannable                                                               |
| Hash-based CSP in the HTML (`security.autoCsp`) plus headers in `vercel.json` | Inline scripts need a matching hash; framing, plugins and other origins are blocked                                       | Styles still allow `'unsafe-inline'`, which Angular's component styles need |

The visual direction and wireframes written before the UI are in [docs/design](docs/design).

## Accessibility

- The end-to-end tests run axe on the find booking, passengers, seats, review and boarding
  pass screens, for both airlines where their flows differ. The last run reported 0 violations.
- Seat state is never shown by colour alone: taken seats are hatched with ×, restricted seats
  are dashed with ⊘, your seats show initials, and every seat has a full spoken description.
- Live changes are announced politely and only when they matter: a seat taken under your
  focus, a hold that is about to run out (30 seconds) or has run out, a lost race for a seat.
- After each step, focus moves to the main region; after a failed form submit, to the first
  invalid field.

## Testing

| Layer          | Tool                             | What is covered                                                                                                                  |
| -------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Business rules | Vitest                           | Lookup, documents, passenger selection, eligibility (ages on the departure date, 29 February), pricing, holds, boarding          |
| Streams        | Vitest + RxJS `TestScheduler`    | Reconnect with exponential backoff and jitter, reset after reconnect, giving up; simulated socket                                |
| Components     | Vitest + Angular Testing Library | Behaviour through roles and names: seat map keyboard, conflicts, live updates, countdown with fake timers, review, boarding pass |
| Mock API       | Vitest                           | Lookup, document validation, seat map, holds and conflicts, check-in rules                                                       |
| End to end     | Playwright + axe                 | Happy path to a printed boarding pass, seat conflict, keyboard-only seat choice, random seats, Turkish, print view, deep links   |

Measured on the last run: **220 unit and component tests** in 31 files, and **34 end-to-end
runs** (17 tests, each on desktop Chromium and an emulated Pixel 7). GitHub Actions runs
format check, lint, unit tests, build and the end-to-end tests on every pull request.

## Bundle size

Production build (`npm run build`), as reported by the Angular CLI:

| Chunk                           | Raw      | Estimated transfer |
| ------------------------------- | -------- | ------------------ |
| Initial (main + styles)         | 338.7 kB | 91.2 kB            |
| Seat page (lazy)                | 29.1 kB  | 7.9 kB             |
| Passengers page (lazy)          | 12.9 kB  | 3.9 kB             |
| Review and boarding pass (lazy) | 17.3 kB  | 5.3 kB             |

The initial chunk includes the mock backend and its fixtures, which a real app would not ship.

## Limitations

- **Client only.** There is no server, database or authentication. Anyone with a reference and
  last name sees the booking, which is fine for fictional data only.
- **State lives in memory.** A reload starts the check-in again, and the mock database resets.
- **Simplified rules.** See [RULES.md](src/app/domain/RULES.md): no fare classes, no seat
  blocking for groups, no APIS checks, no real exit row briefing.
- **No payment.** Seat fees are shown but not charged.
- **No barcode** on the boarding pass, and no wallet pass.
- **Not measured yet:** Lighthouse scores, real screen reader runs beyond the automated checks
  above, and performance on low-end devices.

## Run it locally

Needs Node 26 (see `.nvmrc`).

```bash
npm ci
npm start              # http://localhost:4200
npm test               # unit and component tests
npm run lint
npm run e2e            # Playwright; starts the dev server itself
npm run build          # production build in dist/
```

Tech: Angular 22.3 (standalone components, zoneless, signals, Signal Forms, lazy routes,
functional guards and interceptors), TypeScript 6 in strict mode, RxJS, Sass with CSS custom
properties and logical properties, Angular CDK (live announcer), Vitest, Angular Testing
Library, Playwright, axe-core, ESLint, Prettier, GitHub Actions, Vercel.
