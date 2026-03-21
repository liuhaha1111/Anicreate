# Phase 6 Project Linkage Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Finish project-scoped deletion, live project statistics, active-project linkage, and final verification for the prototype.

**Architecture:** The reducer remains the single source of truth for persisted entity state, while selectors and project-scoped UI derive live views from that state. Project deletion is handled as a cascade in the reducer, and the projects plus characters UIs are updated to consume the active project consistently.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library

---

### Task 1: Add reducer coverage for project cascade deletion

**Files:**
- Modify: `frontend/src/state/appReducer.test.ts`
- Modify: `frontend/src/state/appReducer.ts`

**Step 1: Write the failing test**

Add reducer tests that seed two projects plus linked characters, scripts, scenes, visuals, assets, QA sessions, and QA messages, then delete one project and assert:

- all linked entities for the deleted project are removed
- unrelated project entities remain
- `currentProjectId` falls back to another valid project when the active project is deleted
- `currentProjectId` becomes `null` when the last project is deleted

**Step 2: Run test to verify it fails**

Run: `npm test -- src/state/appReducer.test.ts`

Expected: FAIL because `DELETE_PROJECT` currently removes only the project record.

**Step 3: Write minimal implementation**

Update `DELETE_PROJECT` in `frontend/src/state/appReducer.ts` to:

- gather the deleted project
- remove linked characters, scripts, visuals, assets, QA sessions, QA messages
- remove scenes for deleted scripts
- choose the fallback project by latest `lastUpdated`

**Step 4: Run test to verify it passes**

Run: `npm test -- src/state/appReducer.test.ts`

Expected: PASS

### Task 2: Add live project detail stats and real drawer actions

**Files:**
- Modify: `frontend/src/features/projects/projects.test.tsx`
- Modify: `frontend/src/features/projects/ProjectManagementView.tsx`
- Modify: `frontend/src/features/projects/ProjectDetailsDrawer.tsx`
- Modify: `frontend/src/state/appSelectors.ts`

**Step 1: Write the failing test**

Add UI tests that:

- create project-linked scripts, visuals, assets, and QA sessions
- open the project details drawer
- assert the counts are derived from current state
- delete the project from the drawer
- assert the app falls back to another project or no-project state

**Step 2: Run test to verify it fails**

Run: `npm test -- src/features/projects/projects.test.tsx`

Expected: FAIL because the drawer currently lacks delete behavior and live stats.

**Step 3: Write minimal implementation**

Update selectors and project UI so that:

- the drawer receives `projectId` and reads the live project from state
- stats are computed from current entity state filtered by project
- `Open Project`, `Edit`, and `Delete Project` perform real actions
- deleting the open project closes the drawer safely

**Step 4: Run test to verify it passes**

Run: `npm test -- src/features/projects/projects.test.tsx`

Expected: PASS

### Task 3: Scope characters to the active project

**Files:**
- Modify: `frontend/src/features/characters/characters.test.tsx`
- Modify: `frontend/src/features/characters/CharactersView.tsx`

**Step 1: Write the failing test**

Add UI tests that:

- create characters in two different projects
- switch the active project
- assert only current-project characters are shown
- delete the active project and assert the visible character set follows the fallback project or empty state

**Step 2: Run test to verify it fails**

Run: `npm test -- src/features/characters/characters.test.tsx`

Expected: FAIL because characters currently allow cross-project browsing.

**Step 3: Write minimal implementation**

Refactor `CharactersView` so that:

- it derives the active project from `currentProjectId`
- it removes the ¡°Portfolio¡± mixed-project mode
- it renders an empty state when there is no active project
- create/edit flows still keep `currentProjectId` synchronized

**Step 4: Run test to verify it passes**

Run: `npm test -- src/features/characters/characters.test.tsx`

Expected: PASS

### Task 4: Add cross-module regression coverage

**Files:**
- Modify: `frontend/src/app/appShell.test.tsx`

**Step 1: Write the failing test**

Add an integration test that:

- creates linked project data
- deletes the current project
- navigates across scripts, visuals, QA, and assets
- asserts the fallback project or no-project empty states appear consistently

**Step 2: Run test to verify it fails**

Run: `npm test -- src/app/appShell.test.tsx`

Expected: FAIL because deletion currently leaves stale project-linked records.

**Step 3: Write minimal implementation**

Make only the UI adjustments still needed after Tasks 1-3 to keep module-level selected state synchronized with project deletion.

**Step 4: Run test to verify it passes**

Run: `npm test -- src/app/appShell.test.tsx`

Expected: PASS

### Task 5: Full verification

**Files:**
- Verify only

**Step 1: Run the complete test suite**

Run: `npm test`

Expected: PASS with zero failing tests.

**Step 2: Run the production build**

Run: `npm run build`

Expected: PASS with exit code 0.

**Step 3: Re-check phase requirements**

Verify against the phase checklist:

- delete project entry exists
- deletion cascades correctly
- `currentProjectId` fallback works
- live stats use real state
- all target modules follow active project
- no-op core buttons are resolved
- tests and build pass
