# PANUPHAN AI - Product and Engineering Roadmap

## Goal

Make PANUPHAN AI the simplest Thai-first workspace for running coding agents from browser or desktop.

## Current foundation

- React/TypeScript frontend with a mock mode and real agent-server backends.
- Desktop builds for Windows, macOS, and Linux.
- Docker deployment support.
- Thai-first branding and 17 locales.
- Automation, repository selection, chat, file diff, and app marketplace capabilities.

## Milestone 1: Stabilize and ship the brand

1. Merge PR 15 and make `PANUPHAN AI` the only self-facing product name.
2. Remove remaining Nova-only copy from docs and runtime messages.
3. Synchronize PWA, desktop, README, package metadata, and in-app title.
4. Verify the 30 focused brand tests in CI.

**Exit criteria:** no old brand name in user-facing screens, web manifest, desktop package, or docs.

## Milestone 2: Reliable deployment

1. Use one supported production deployment path: Vercel for the web app or Docker for the unified stack.
2. Configure production environment variables and a health check.
3. Add preview deployments for every pull request.
4. Publish a deployment status URL and smoke-test the main pages.

**Exit criteria:** one repeatable command and one documented rollback procedure produce a healthy deployment.

## Milestone 3: Faster first run

1. Add a Thai-first onboarding flow with three choices:
   - connect a hosted backend,
   - run locally,
   - continue with mock mode.
2. Detect missing configuration and show actionable setup steps.
3. Add one-click sample tasks for coding, debugging, testing, and automation.
4. Preserve onboarding progress when switching locales or backends.

**Exit criteria:** a new user can reach the first usable conversation within five minutes.

## Milestone 4: Better coding workflow

1. Improve repository context selection and branch switching.
2. Add conversation search and saved task templates.
3. Improve diff review with file grouping and clear change summaries.
4. Add an activity timeline for commands, tests, tool calls, and agent results.
5. Make stop, retry, and resume behavior consistent across every backend.

**Exit criteria:** users can start, observe, stop, and resume a coding task without switching tools.

## Milestone 5: Automation and collaboration

1. Add ready-made Thai automation templates for PR review, tests, releases, and issue triage.
2. Add run history with status, duration, and logs.
3. Add schedule and notification configuration.
4. Support shared workspace presets for teams.

**Exit criteria:** a user can create and run an automation without writing an automation definition from scratch.

## Milestone 6: Thai localization and accessibility

1. Translate the remaining Thai gaps in Settings, Automation, and Schema screens.
2. Run localization completeness checks in CI.
3. Verify keyboard navigation, focus states, contrast, and mobile layouts.
4. Add Thai font and text-length coverage to visual tests.

**Exit criteria:** core workflows work in Thai and remain usable from 320px mobile widths through desktop.

## Milestone 7: Quality and release

1. Expand unit and Playwright coverage for onboarding, deployment, automation, and diff review.
2. Run mock and live E2E suites in CI.
3. Add release smoke tests for web, Docker, Windows, macOS, and Linux.
4. Publish release notes in Thai and English.

**Exit criteria:** every release has automated build, test, smoke, and rollback evidence.

## Recommended implementation order

1. Merge branding and complete the brand sweep.
2. Establish preview and production deployment.
3. Improve onboarding and first-run configuration.
4. Improve repository and diff workflows.
5. Add automation templates and run history.
6. Complete Thai localization and accessibility.
7. Automate cross-platform release validation.

## Suggested issue breakdown

| Priority | Issue | Primary acceptance result |
| --- | --- | --- |
| P0 | Brand merge and cleanup | PANUPHAN AI is consistent everywhere |
| P0 | Production deployment | A stable public URL and rollback path exist |
| P0 | First-run onboarding | A new user reaches a conversation quickly |
| P1 | Repository and branch experience | Repository context is explicit and easy to change |
| P1 | Conversation search and templates | Past work is reusable |
| P1 | Diff and activity experience | Changes and agent actions are easy to review |
| P1 | Automation templates | Common routines run without manual setup |
| P2 | Thai localization completion | Core workflows are fully usable in Thai |
| P2 | Accessibility and responsive QA | Core workflows work by keyboard and on small screens |
| P2 | Release automation | Every platform has a repeatable release path |
