# Phase 6 Project Linkage Design

**Date:** 2026-03-19

**Scope:** Finish the final shared-state linkage work for projects, project-scoped statistics, deletion flows, and full verification.

## Goals

- Add a real delete entry to the projects module.
- Make deleting a project cascade through all project-owned entities.
- Keep `currentProjectId` valid after deletion.
- Replace project detail stats with live values from shared state.
- Ensure characters, scripts, visuals, QA, and assets all stay scoped to the active project.
- Remove or disable obvious no-op core actions.
- Add missing tests, then run the full test suite and production build.

## Current State

- Shared reducer actions already exist for projects, characters, scripts, scenes, visuals, QA sessions, QA messages, and assets.
- `scripts`, `visuals`, `qa`, and `assets` already read from `currentProject`.
- `projects` still deletes only the project record and leaves related entities behind.
- `projects` detail UI reads a project snapshot instead of live derived state.
- `characters` still allows a cross-project ¡°Portfolio¡± mode that can drift from `currentProject`.

## Design Decisions

### 1. Cascade project deletion

Deleting a project will also delete:

- characters in that project
- scripts in that project
- scenes that belong to those scripts
- visuals in that project
- assets in that project
- QA sessions in that project
- QA messages that belong to those QA sessions

This keeps the local state graph valid and avoids orphaned entities that still reference a missing project.

### 2. Current project fallback

If the deleted project is not the active one, `currentProjectId` stays unchanged.

If the deleted project is the active one:

- fall back to the remaining project with the most recent `lastUpdated`
- if no projects remain, set `currentProjectId` to `null`

This keeps all project-scoped modules in a valid state without requiring manual recovery.

### 3. Live project detail statistics

Project detail statistics will be derived from current shared state instead of trusting stored ID arrays alone.

The project detail drawer will show live counts for:

- characters
- scripts
- visuals
- assets
- QA sessions

The drawer will read the project by `projectId` from state so that related updates are reflected immediately while it is open.

### 4. Projects drawer actions

The project details drawer will expose real local actions:

- `Open Project`: sets `currentProjectId` and navigates to the dashboard
- `Edit`: opens the existing project form
- `Delete Project`: asks for confirmation, performs cascade deletion, and closes the drawer

### 5. Characters aligned to active project

The characters module will stop acting as a mixed project browser and instead follow the active project like the other production modules.

Behavior:

- when an active project exists, show only its characters
- new characters default to the active project
- opening a character keeps the module scoped to that character¡¯s project only through `currentProjectId`
- when the active project changes or is deleted, the visible list updates automatically
- when no project exists, show an empty state instead of stale cross-project content

### 6. No-op button cleanup

Core buttons will follow one of two rules:

- keep the button only if it mutates local state or changes navigation
- otherwise disable it only when the action genuinely depends on missing context

For this phase the main no-op cleanup is to convert project drawer actions into real behavior and remove drift-prone project browsing in characters.

## Testing Strategy

- reducer coverage for cascade project deletion and active-project fallback
- UI coverage for live project stats and delete behavior
- UI coverage for character list scoping to the active project
- integration checks for cross-module updates after project deletion
- full `npm test`
- full `npm run build`

## Risks And Mitigations

- **Risk:** deleting a project leaves stale selected entities in module-local state.
  **Mitigation:** keep existing `useEffect` selection reset behavior and add tests that delete the active project.

- **Risk:** project stats diverge from reducer-maintained ID arrays.
  **Mitigation:** derive display stats from entity records filtered by `projectId`.

- **Risk:** the characters module loses discoverability when ¡°Portfolio¡± is removed.
  **Mitigation:** treat project selection as the single source of truth and rely on project switching from dashboard/projects navigation.
