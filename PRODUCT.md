# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Strength athletes, especially competitive powerlifters and serious recreational lifters, who wear WHOOP or Apple Watch and need a morning answer: how hard can I train today, and what is holding me back? Coaches are a secondary audience who may read trends on desktop web.

## Product Purpose

Myo is a recovery dashboard that combines wearable signals, training logs, calendar load, and a muscle and nervous-system readiness map into one daily call. Success is a clear readiness score, the likely causes, and a practical next action. It is not medical advice.

## Positioning

Myo speaks to heavy lifting: CNS readiness, muscle recovery, bar speed, and session context sit beside HRV, resting heart rate, and sleep, rather than collapsing the day into a single wearable recovery number.

## Operating Context

Athletes check the dashboard in the morning, log food, workouts, and sleep, import WHOOP or Apple Health exports, and use Training for session tools. The selected day is shared across views.

## Capabilities and Constraints

- Static web app assembled by `build.sh` from `src/` and `data/`.
- Public build starts with an empty WHOOP table; imported or built-in data fills scores.
- Nervous-system, brain, and muscle scores are estimates from HRV, resting heart rate, sleep, and logged training.
- Existing Overview, Training, Trends, and Coach views stay available.
- Confirmed for this work: keep the product truth above; add the three nervous-system desktop views (Overview, Lumbar & sacral, Brain); drive numbers from the existing model when live data exists, and fall back to the design values when none is loaded.

## Brand Commitments

Product name: Myo. Voice is calm, specific, and non-diagnostic. Footer language includes “Not medical advice.”

## Evidence on Hand

- App source in `src/`, built page `index.html`
- Product requirements in `prd.html`
- Sample WHOOP export in `data/whoop.json` (owner data; public build uses `data/starter.json`)
- Figma file `myo-designs` frames `49:21889`, `51:21889`, and `51:22285`

## Product Principles

1. One clear daily call, with the reasons behind it.
2. Strength-specific signals, not only generic recovery.
3. Estimates stay labeled as estimates.
4. Existing logging, import, and view behavior keep working.

## Accessibility & Inclusion

Keyboard access, visible focus, and readable contrast on the Dawn sky background. Reduced motion is already respected by the app.
