# Office module conventions

## Scope rules
- Create and edit files only inside src/features/office/. The single exception is the dev harness file office.html at the repository root, created once in the foundation task.
- Never edit, move, rename or delete any file outside that folder: not src/App.tsx, src/i18n/*, src/index.css, package.json, lockfiles, configs, README, docs, nor anything in src/features/disputes, src/features/auth, src/pages (including admin), src/data, src/components, src/lib.
- Later tasks may edit files that already exist inside src/features/office/, but only additively (new keys, functions, components) without breaking other pages. Mention what you extended in the report.
- No new dependencies. No git commands that change state (add, commit, switch, checkout, stash, reset). Do not reformat or change line endings of existing files.
- Allowed imports from outside the module: shared primitives in src/components (brand/Logo, ui/Button, ui/Modal, ui/Field, ui/Checkbox, ui/SectionLabel, ui/LanguageToggle, ui/Toast, ui/Accordion, ui/SmartImage and similar), src/lib/cn, src/lib/useDocumentTitle, src/i18n/context, and `import type` only from src/features/disputes/types/dispute.types. In the dev harness only: src/i18n/LanguageProvider and the Toast provider.
- Never import runtime code from features/disputes, features/auth, pages/admin or src/data. If you need something that lives there (format helpers, selectors, TextareaField, SelectField, badges), write your own copy inside the office module following the same pattern.
- No auth, no route guards, no sign-in logic in this module.

## Code style (match the existing code exactly)
- tsconfig: verbatimModuleSyntax (use `import type`), erasableSyntaxOnly (NO enums, NO constructor parameter properties, NO namespaces), noUnusedLocals and noUnusedParameters.
- No semicolons, single quotes, 2 spaces, trailing commas, '@/...' alias imports (no long relative paths).
- Named exports for layouts, providers, components and hooks; DEFAULT export for route pages. Context is split in two files: office-context.ts (createContext + hook) and OfficeContext.tsx (provider).
- Business logic lives in lib/ and the service, never inside components. Components never touch localStorage.
- Styling: Tailwind classes with design tokens only (ivory, linen, sand, stone, olive, sage, forest, ink, copper, clay). No hard-coded colours or fonts, no rounded-2xl, no emoji, no new greys (use ink/NN opacity). Use container-page, the display class, SectionLabel and cn(). Use logical properties and rtl: variants (start/end, ms/me, border-s, rtl:tracking-[0.02em], rtl:-scale-x-100 on directional arrows). Icons from lucide-react; decorative icons get aria-hidden.
- Design RTL first, then verify LTR. Arabic is never italic.

## i18n
- Copy lives in src/features/office/i18n: en.ts exports officeEn (canonical shape) and type OfficeCopy; ar.ts exports officeAr: OfficeCopy; useOfficeCopy.ts exports useOfficeCopy(). Each task adds its own top-level key block.
- No hard-coded user-visible strings in components. Data text uses LocalizedText { en, ar }. Arabic must be natural, same tone as src/i18n/ar.ts.

## UI quality
- Every page has: loading skeleton, error state with retry, empty state, document title via useDocumentTitle, responsive layout from 390px to 1440px, correct RTL and LTR, keyboard-accessible forms (labels, aria-invalid, aria-describedby, following the existing Field components), modals through ui/Modal.
- After an action give feedback the same way the dispute pages do (toast or inline); check how they do it.

## Workflow for every task
- Read this file, docs/design-system.md and the reference files named in the task. Mirror them.
- Run `npx tsc -b` and `npm run lint`; fix problems in office files only.
- Final report: files created or changed, ambiguous decisions and why, and confirmation that `git status` shows only src/features/office/ (and office.html).
