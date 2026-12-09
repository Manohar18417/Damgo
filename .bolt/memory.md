# Project memory

## Product intent & audience

- **DAMGO**: an agricultural web app for managing supply relationships (farmers/suppliers and buyers).
- Includes a Supplier Request Form for onboarding suppliers with crop selection, business profile, and logistics details.

## Brand personality & voice

- Agricultural, professional, practical; user-facing language is plain and task-oriented.

## Visual design & UX direction

- **Stack**: static HTML/CSS/JS — no build tool, no framework in use (package.json empty). Single `script.js`, single stylesheet, HTML sections.
- **Theme**: light agricultural palette — green and blue accents, rounded cards, hover effects.
- **Navigation**: section-based SPA pattern. `showSection(name)` toggles visibility via `<sectionName>-section` id convention. Top menu links + home-page service cards both open sections.
- **Forms**: card-based layout, chip-style multi-select buttons for crop categories (Rice, Wheat, Cotton, Sugarcane, Maize, Pulses, Vegetables, Fruits). Standard form fields for contact, business profile, quantity/unit, budget, delivery, preferences, notes, consent checkbox.
- **Form actions**: Save Draft (localStorage), Reset, Submit with validation (consent + ≥1 crop) → confirmation message.
- **Responsive**: works on mobile; styles appended to end of stylesheet.
- **Incoming code adapted to match existing app theme** rather than imported as-is when styling conflicts exist.

## Decisions, constraints & rationale

- Integrated the supplier request form as a native DAMGO section instead of a standalone dark-themed page to preserve visual consistency.
- Original dark theme of the imported form was discarded in favor of the app's light theme; user was offered the option to revert.
- No new packages installed; pure HTML/CSS/JS additions.

## Open questions & assumptions

- **Dark vs light theme for supplier form**: user has not confirmed whether to keep the adapted light theme or switch back to the original dark look.
- Assumed localStorage is acceptable for draft persistence (single-device, no backend noted).
- Assumed the app has no backend/form-submission endpoint — submit currently shows only a client-side confirmation.