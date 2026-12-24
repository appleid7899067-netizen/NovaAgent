# PANUPHAN AI Improvement Plan

## Goal

Improve PANUPHAN AI without regressing the existing Agent Canvas, Agent Server,
Cloud, mobile, desktop, or provider integrations.

## Repository boundaries

This repository is the PANUPHAN AI Agent Canvas application. It owns the
React interface, frontend API adapters, backend selection and compatibility
contracts, and the in-app Cloud Gateway client surface.

The Agent Server runtime and its execution tools are separately versioned
components. Changes to runtime planning, tool execution, persistence, or server
APIs must be made in the owning SDK/server repository and coordinated through
the typed client contract. Do not duplicate runtime behavior in the browser.

## Workstreams

### UI/UX

- Preserve the existing theme system and user appearance preferences.
- Improve keyboard focus visibility and reduced-motion behavior.
- Audit mobile navigation, chat composition, conversation panels, preview,
  activity, and file-change workflows.
- Keep loading, streaming, tool-running, success, and failure states explicit.
- Validate responsive layouts and accessible contrast before changing shared
  components.

### Agent experience

- Audit event rendering, task tracking, tool-call visibility, and conversation
  recovery before changing orchestration-facing UI.
- Keep Agent Server calls behind the typed SDK/client adapters.
- Preserve MCP, skills, profiles, tool permissions, and conversation resume
  behavior.
- Make failures actionable and distinguish retryable provider failures from
  configuration and permission errors.

### Backend and provider integration

- Preserve backend registry ownership, auth modes, and compatibility floors.
- Keep provider definitions and routing logic shared with the Cloud Gateway
  server implementation where applicable.
- Validate Local and Cloud transport paths, credential redaction, timeouts,
  retries, and streaming behavior.
- Add tests for contract changes and raise the minimum Agent Server version
  only when a required server capability is introduced.

## Delivery sequence

1. Establish a feature branch and protect the default branch.
2. Make small, reviewable UI/accessibility improvements with focused tests.
3. Audit Agent UX and frontend/server contracts before changing behavior.
4. Implement runtime/backend changes in their owning repository and update the
   typed client contract here when required.
5. Run typecheck, lint, focused unit tests, and relevant build/e2e checks.
6. Open a pull request with known limitations and test results; do not merge
   automatically.

## Initial change

The first UI foundation change adds a consistent visible focus indicator for
keyboard users, removes tap-highlight flashes on primary interactive elements,
and ensures reduced-motion users do not receive smooth-scroll behavior.
