# Stage 7 — Diff / requirement coverage

## Comparison boundary

The Replica Skill's original diff tool compares a clone against a supplied reference application. No reference taxi app was selected for this project, and copying a competitor's brand or assets is explicitly out of scope. A competitor parity score would therefore be misleading.

This file compares the current Get Taxi Kovai implementation against the business requirements already recorded for this project.

## Coverage snapshot

| Requirement group | Current coverage | Remaining gap |
|---|---|---|
| Local Sedan/SUV pricing | Implemented in calculator and tariff table | Regression tests pass; manual device checks remain |
| One-way Sedan/SUV pricing | Implemented with 130 km minimum and ₹500 bata | Generated-page regression tests pass; manual device checks remain |
| Round-trip Sedan/SUV pricing | Implemented with base fare and 250 km/day minimum | Confirm duration/day calculation on device |
| Fixed destination fares | Implemented for approved route cards | Validate all aliases and origin matching |
| Other vehicle classes | Quote-only in the React fleet and tariff cards | Scan tour and destination copy for any remaining unapproved numeric rates |
| Booking request | Locally saved and accurately described as pending | Dispatch API is not connected to this flow |
| WhatsApp handoff | CTA exists | Manual Android/desktop message verification |
| Tracking | Local-device history only | Live dispatch tracking is not integrated |
| Enquiries | Separate server-side persistence exists | Verify every form reaches the intended endpoint |
| SEO and analytics | Static SEO pages and consent-aware tracking exist | Validate every generated page and actual tag requests |
| Customer feedback | Direct Google listing links | Low review sample; gather more genuine feedback |
| Mobile/accessibility | Responsive styling exists | Manual viewport, keyboard, and screen-reader checks |

## Release rule

Do not assign a numeric parity score until the target requirements and their weights are agreed. A high-looking percentage without an agreed denominator would be a vanity metric.
