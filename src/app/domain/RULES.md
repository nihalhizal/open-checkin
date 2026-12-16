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
