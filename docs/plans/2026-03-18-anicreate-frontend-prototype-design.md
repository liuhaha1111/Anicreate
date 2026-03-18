# Anicreate Frontend Prototype Design

**Date:** 2026-03-18

**Goal:** Turn the current single-page visual mock into a pure frontend interactive prototype backed by local mock data and `localStorage`, while preserving the current visual style and information architecture.

## Scope

This phase delivers a frontend-only prototype. All data stays local, all AI behaviors are mocked, and all user actions should form visible, demo-ready loops.

Included:
- Local mock data with shared state
- `localStorage` persistence
- Cross-module data linkage
- CRUD flows for core entities
- Simulated AI/task states for demo value

Excluded:
- Real backend APIs
- Real file uploads
- Real AI inference
- Multi-user collaboration
- Full routing redesign
- Complex rich-text editing or drag-and-drop systems

## Current State Summary

The current frontend is a high-fidelity static prototype:
- Most UI lives in `src/App.tsx`
- `src/components/Assets.tsx` uses its own isolated mock data
- Data is embedded directly in components
- Module actions do not affect other modules
- Chinese copy has encoding issues
- The app is not yet structured around reusable state or persistence

## Product Direction

Keep the current:
- Top navigation and side navigation
- Dark cinematic visual theme
- Module layout and page hierarchy
- Existing feature framing: dashboard, projects, characters, scripts, visuals, QA, assets

Improve the current:
- Data consistency
- Interaction completeness
- Module linkage
- Persistence
- Maintainability

## Recommended Approach

Use a light modular refactor rather than a full rebuild.

Rationale:
- Preserves the current visual design
- Avoids over-investing in backend-like abstractions
- Creates clean enough boundaries for iterative module delivery
- Supports demo-quality interactions without large architecture churn

## Target Frontend Architecture

### 1. App Shell

Owns:
- Header
- Sidebar
- Current module selection
- Global search entry
- Global feedback area

### 2. Feature Modules

Modules remain aligned with the current IA:
- Dashboard
- Projects
- Characters
- Scripts
- Visual Generation
- Knowledge QA
- Assets

### 3. Shared State Layer

Introduce one frontend state layer responsible for:
- Loading initial mock data
- Exposing read/write actions
- Managing current project context
- Synchronizing changes to `localStorage`

### 4. Mock Data Layer

Move all hardcoded data out of view files into centralized mock definitions so the UI renders from consistent entities.

### 5. Shared UI Layer

Extract reusable UI pieces:
- Cards
- Empty states
- Filter bars
- Detail drawers
- Modal forms
- Status badges
- Section headers

### 6. Persistence Layer

Implement a minimal persistence utility:
- Load demo state
- Save current state
- Reset demo state
- Handle schema version mismatch by restoring defaults

## Core Data Model

### Project

Fields:
- `id`
- `name`
- `type`
- `status`
- `progress`
- `role`
- `summary`
- `coverImage`
- `tags`
- `teamSize`
- `lastUpdated`
- `characterIds`
- `scriptIds`
- `visualIds`
- `assetIds`
- `qaSessionIds`

### Character

Fields:
- `id`
- `projectId`
- `name`
- `role`
- `status`
- `tags`
- `description`
- `styleNotes`
- `image`
- `versionCount`
- `updatedAt`

### ScriptDocument

Fields:
- `id`
- `projectId`
- `title`
- `episode`
- `summary`
- `updatedAt`

### Scene

Fields:
- `id`
- `scriptId`
- `order`
- `title`
- `location`
- `timeOfDay`
- `pages`
- `content`
- `aiSuggestion`
- `storyboardAssetId`

### VisualGeneration

Fields:
- `id`
- `projectId`
- `sourceSceneId`
- `sourceCharacterId`
- `prompt`
- `negativePrompt`
- `model`
- `aspectRatio`
- `referenceImage`
- `resultImages`
- `selectedImageId`
- `status`
- `createdAt`

### QASession

Fields:
- `id`
- `projectId`
- `title`
- `updatedAt`

### QAMessage

Fields:
- `id`
- `sessionId`
- `role`
- `content`
- `citations`
- `createdAt`

### Asset

Fields:
- `id`
- `projectId`
- `title`
- `type`
- `size`
- `date`
- `thumbnail`
- `sourceModule`
- `isStarred`
- `folderId`
- `tags`
- `linkedCharacterId`
- `linkedSceneId`
- `linkedVisualId`

## Module Interaction Design

### Dashboard

Responsibilities:
- Show recent projects
- Show recent assets
- Show recent task activity
- Provide entry points into project, QA, and creation flows

Interactive loops:
- Create project -> dashboard updates
- Save generated image -> recent assets updates
- Start QA from dashboard -> new session appears in QA module

### Projects

Responsibilities:
- Create, edit, filter, and browse projects
- Set current project context
- Show derived counts from linked data

Interactive loops:
- Create project -> project list, dashboard, and filters update
- Edit project -> linked summaries update
- Delete project -> linked entities are either archived or detached based on final implementation choice

### Characters

Responsibilities:
- Create, edit, delete, filter, and inspect characters
- Mock AI-assisted character creation

Interactive loops:
- Create character -> project counts update
- Edit character -> detail and list update
- Save character image -> asset appears in assets module

### Scripts

Responsibilities:
- Manage script documents and scenes
- Edit scene content
- Accept or regenerate mock AI suggestions

Interactive loops:
- Edit scene -> local save persists
- Accept AI suggestion -> scene content updates
- Send scene to visuals -> visual generation page prefilled with scene context

### Visual Generation

Responsibilities:
- Manage prompt form state
- Simulate generation lifecycle
- Maintain history
- Save selected outputs as assets

Interactive loops:
- Generate -> history gains new result set
- Select result -> main canvas updates
- Save result -> asset library updates and source links remain attached

### Knowledge QA

Responsibilities:
- Create and switch sessions
- Store local conversation history
- Return project-aware mock answers

Interactive loops:
- Ask question -> session updates with answer
- First question in new session -> session title auto-generated
- Switch project context -> suggested prompts and answer framing vary

### Assets

Responsibilities:
- Unified view of saved content across the app
- Search, filter, star, upload-mock, and delete assets

Interactive loops:
- Other modules save content -> assets list updates immediately
- Star/delete asset -> dashboard and project summaries update

## Persistence Rules

- If no local state exists, initialize from embedded mock data
- After any state mutation, persist the full app state to `localStorage`
- Store a `schemaVersion`
- If the stored version mismatches the app version, restore default demo data
- Provide a manual reset action for demo recovery

## Error Handling

Focus on predictable local interactions rather than network failures.

Required behaviors:
- Validate required form fields
- Show useful empty states for each module
- Guard destructive actions with confirmation
- Surface `localStorage` write failures with non-blocking feedback
- Simulate lightweight AI failure states where useful for realism

## Verification Strategy

### Build Verification

- `npm install`
- `npm run lint`
- `npm run build`

### Manual Functional Verification

Verify at minimum:
- Project CRUD persists after refresh
- Character changes affect project stats
- Scene edits persist after refresh
- Visual generation history can be created and saved to assets
- QA sessions persist and switch correctly
- Asset filters and destructive actions behave correctly

### Optional Automated Verification

Keep automation light and high-value:
- Shared state initialization
- Persistence helpers
- Core filters/selectors
- Reset behavior

## Delivery Sequence

Recommended implementation order:
1. Shared types, mock data, persistence, and state layer
2. Project management
3. Dashboard linkage
4. Character management
5. Script creation
6. Visual generation
7. Knowledge QA
8. Asset library integration and global polish

## Risks

- Keeping the current UI while modularizing can still expose hidden coupling in `src/App.tsx`
- Text encoding cleanup may touch a large amount of UI copy
- Adding persistence too late would force rework, so it must happen first
- Asset and project linkage rules need to stay simple to avoid pseudo-backend complexity

## Success Criteria

The prototype is successful when:
- Each module is interactive rather than static
- Changes persist locally across refreshes
- Actions in one module are reflected in related modules
- The current visual language remains intact
- The app can be demoed end-to-end without backend services
