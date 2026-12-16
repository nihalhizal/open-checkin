# Business rules (simplified)

These rules are **deliberately simplified for a demo**. Real airlines apply many more
conditions (regulations, aircraft type, nationality, special assistance, fares).
All rules here are pure functions with unit tests next to them.

| Rule                                                                                       | File                           | Simplification                                    |
| ------------------------------------------------------------------------------------------ | ------------------------------ | ------------------------------------------------- |
| Booking lookup matches reference + any passenger's last name, ignoring case and diacritics | `rules/booking-lookup.ts`      | No transliteration tables, no name order handling |
| Infants are always checked in together with their accompanying adult                       | `rules/passenger-selection.ts` | One infant per adult is not enforced here         |
| Everyone selected needs travel document details before seat selection                      | `rules/passenger-selection.ts` | Only passport-like documents                      |
| Document number has 6–9 letters or digits                                                  | `rules/travel-document.ts`     | Real formats depend on the issuing country        |
| Document must be valid on the departure date (UTC)                                         | `rules/travel-document.ts`     | Real rules often require 3–6 months of validity   |
| Infants sit on an adult's lap and never get their own seat                                 | `rules/seat-eligibility.ts`    | No extra rules per row for infant oxygen masks    |
| Exit rows need passengers aged 16+ on the departure date (UTC)                             | `rules/seat-eligibility.ts`    | Real rules also ask about ability and language    |
| Passengers travelling with an infant cannot sit in an exit row                             | `rules/seat-eligibility.ts`    | —                                                 |
| Seat price depends on the airline's pricing policy (standard seats free, or all paid)      | `rules/seat-pricing.ts`        | No fare classes, dynamic pricing or taxes         |
| A seat hold lasts 3 minutes; remaining time is rounded up to whole seconds                 | `rules/seat-hold.ts`           | Holds are not extended on activity                |
| Boarding starts 40 minutes before departure                                                | `rules/boarding.ts`            | Real times depend on airport and aircraft         |
| Three boarding groups by row; the rear third boards first                                  | `rules/boarding.ts`            | No priority boarding or fare-based groups         |
| A free random seat is a free standard seat: never exit row or extra legroom                | `rules/boarding.ts`            | Groups are not seated together                    |
