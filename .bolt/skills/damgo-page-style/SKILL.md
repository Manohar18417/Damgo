---
name: damgo-page-style
description: DAMGO page design and implementation standards. Use whenever building, redesigning, extending, or reviewing a DAMGO page, section, form, dashboard, or user-facing flow so the result matches the existing agricultural brand, works on mobile, and uses practical plain-language copy.
---

# DAMGO Page Style

Build every DAMGO page as a cohesive part of the existing agricultural platform rather than as a standalone template.

## Visual and layout standards

- Use the existing light agricultural palette with green and blue accents, readable dark text, rounded cards, subtle shadows, and restrained hover transitions.
- Match the current page-section navigation pattern and reuse existing layout patterns before introducing new ones.
- Make layouts responsive from mobile through desktop. Stack multi-column content on narrow screens, keep controls easy to tap, and prevent horizontal scrolling.
- Keep spacing consistent and provide clear visual hierarchy with practical headings, short descriptions, and obvious primary actions.
- Use imagery only when it supports the agricultural context. Keep overlays and decorative effects subtle enough that text remains readable.

## Content and interaction standards

- Write practical, task-oriented copy for farmers, suppliers, and buyers. Avoid vague marketing language and unnecessary technical terms.
- Give every form a complete usable flow: clear labels, required-field guidance, visible validation, success feedback, and a way to reset or return.
- Preserve existing DAMGO interactions, including section navigation and established button behavior, unless the user explicitly requests a change.
- Keep secondary actions visually quieter than the primary action and reveal optional details progressively when the screen would otherwise feel crowded.

## Implementation standards

- Work within DAMGO's existing static HTML, CSS, and JavaScript structure. Do not add a framework or UI library for a page-level change unless explicitly requested.
- Reuse existing styles and scripts where possible. Add narrowly scoped styles and behavior so new pages do not change unrelated sections.
- Verify the page at mobile and desktop widths by inspecting the edited markup and styles, then run the available build check before reporting completion.

## Examples

- A supplier form should use the existing light green-and-blue card style, chip-based crop selection, clear field labels, and a mobile-friendly stacked layout.
- A new marketplace section should use the same page header, cards, buttons, and section navigation as the rest of DAMGO instead of importing a visually unrelated dark template.
