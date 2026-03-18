# Anicreate Frontend Prototype Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a pure frontend interactive prototype for Anicreate that preserves the current visual language, replaces embedded static mocks with shared local state, and makes every module demo-ready with `localStorage` persistence.

**Architecture:** Extract the single-file mock UI into a lightweight app shell plus feature modules backed by one shared state provider. Move all domain data into typed mock repositories, persist state with a schema-versioned storage helper, and keep module interactions local-first instead of inventing backend APIs.

**Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4, lucide-react, `motion/react`, Vitest, React Testing Library, `localStorage`

---

## Execution Prerequisites

- Before Task 1, create a dedicated worktree with `@superpowers:using-git-worktrees`.
- Execute every code task with `@superpowers:test-driven-development` discipline.
- Before claiming completion, run `@superpowers:verification-before-completion`.
- After major milestones, use `@superpowers:requesting-code-review`.

### Task 1: Add Test Tooling, Clean Aliases, and Storage Primitives

**Files:**
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/types/app.ts`
- Create: `src/data/mockAppState.ts`
- Create: `src/lib/storage.ts`
- Create: `src/lib/storage.test.ts`
- Modify: `package.json`
- Modify: `vite.config.ts`
- Modify: `tsconfig.json`

**Step 1: Add the test runner and alias cleanup**

```json
{
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist",
    "lint": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@testing-library/user-event": "^14.5.2",
    "jsdom": "^25.0.1",
    "vitest": "^2.1.8"
  }
}
```

```ts
// vitest.config.ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
```

```ts
// src/test/setup.ts
import '@testing-library/jest-dom/vitest';
```

**Step 2: Install the new development dependencies**

Run: `npm install`
Expected: install completes successfully and `npm test` is available.

**Step 3: Write the failing storage test**

```ts
// src/lib/storage.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import {
  APP_STATE_SCHEMA_VERSION,
  APP_STATE_STORAGE_KEY,
  DEFAULT_APP_STATE,
} from '@/data/mockAppState';
import { loadAppState, resetAppState, saveAppState } from '@/lib/storage';

describe('storage helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns the default state when storage is empty', () => {
    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);
  });

  it('drops stale schema versions', () => {
    localStorage.setItem(
      APP_STATE_STORAGE_KEY,
      JSON.stringify({ schemaVersion: APP_STATE_SCHEMA_VERSION - 1, data: { broken: true } }),
    );

    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);
  });

  it('saves and resets app state', () => {
    const updated = {
      ...DEFAULT_APP_STATE,
      ui: { ...DEFAULT_APP_STATE.ui, currentView: 'projects' },
    };

    saveAppState(updated);
    expect(loadAppState().ui.currentView).toBe('projects');

    resetAppState();
    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);
  });
});
```

**Step 4: Run the test to verify it fails**

Run: `npm test -- src/lib/storage.test.ts`
Expected: FAIL with module resolution errors for `@/data/mockAppState` and `@/lib/storage`.

**Step 5: Implement the typed app model and storage helper**

```ts
// src/types/app.ts
export type ViewId = 'dashboard' | 'projects' | 'characters' | 'scripts' | 'visuals' | 'qa' | 'assets';

export interface Project {
  id: string;
  name: string;
  type: string;
  status: string;
  progress: number;
  role: string;
  summary: string;
  coverImage: string;
  tags: string[];
  teamSize: number;
  lastUpdated: string;
  characterIds: string[];
  scriptIds: string[];
  visualIds: string[];
  assetIds: string[];
  qaSessionIds: string[];
}

export interface AppState {
  schemaVersion: number;
  ui: {
    currentView: ViewId;
    currentProjectId: string | null;
    globalSearch: string;
  };
  entities: {
    projects: Record<string, Project>;
    characters: Record<string, unknown>;
    scripts: Record<string, unknown>;
    scenes: Record<string, unknown>;
    visuals: Record<string, unknown>;
    qaSessions: Record<string, unknown>;
    qaMessages: Record<string, unknown>;
    assets: Record<string, unknown>;
  };
}
```

```ts
// src/data/mockAppState.ts
import type { AppState } from '@/types/app';

export const APP_STATE_STORAGE_KEY = 'anicreate.app-state';
export const APP_STATE_SCHEMA_VERSION = 1;

export const DEFAULT_APP_STATE: AppState = {
  schemaVersion: APP_STATE_SCHEMA_VERSION,
  ui: {
    currentView: 'dashboard',
    currentProjectId: 'project-star-harbor',
    globalSearch: '',
  },
  entities: {
    projects: {
      'project-star-harbor': {
        id: 'project-star-harbor',
        name: 'Star Harbor Chronicle',
        type: '3D Sci-Fi',
        status: 'In Production',
        progress: 65,
        role: 'Writer / Art',
        summary: 'A scrappy mechanic becomes the last keeper of a drifting war machine.',
        coverImage: 'https://picsum.photos/seed/scifi/400/225',
        tags: ['mecha', 'space', 'cinematic'],
        teamSize: 5,
        lastUpdated: '2026-03-18T10:00:00.000Z',
        characterIds: [],
        scriptIds: [],
        visualIds: [],
        assetIds: [],
        qaSessionIds: [],
      },
    },
    characters: {},
    scripts: {},
    scenes: {},
    visuals: {},
    qaSessions: {},
    qaMessages: {},
    assets: {},
  },
};
```

```ts
// src/lib/storage.ts
import { APP_STATE_SCHEMA_VERSION, APP_STATE_STORAGE_KEY, DEFAULT_APP_STATE } from '@/data/mockAppState';
import type { AppState } from '@/types/app';

export function loadAppState(): AppState {
  const raw = localStorage.getItem(APP_STATE_STORAGE_KEY);
  if (!raw) return DEFAULT_APP_STATE;

  try {
    const parsed = JSON.parse(raw) as AppState;
    if (parsed.schemaVersion !== APP_STATE_SCHEMA_VERSION) return DEFAULT_APP_STATE;
    return parsed;
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function saveAppState(state: AppState) {
  localStorage.setItem(APP_STATE_STORAGE_KEY, JSON.stringify(state));
}

export function resetAppState() {
  localStorage.removeItem(APP_STATE_STORAGE_KEY);
}
```

**Step 6: Run the tests and type check**

Run: `npm test -- src/lib/storage.test.ts`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 7: Commit**

```bash
git add package.json vite.config.ts tsconfig.json vitest.config.ts src/test/setup.ts src/types/app.ts src/data/mockAppState.ts src/lib/storage.ts src/lib/storage.test.ts
git commit -m "test: add app storage foundation"
```

### Task 2: Build the Shared App State Provider

**Files:**
- Create: `src/state/appReducer.ts`
- Create: `src/state/appSelectors.ts`
- Create: `src/state/AppStateContext.tsx`
- Create: `src/state/appState.test.tsx`
- Modify: `src/main.tsx`
- Modify: `src/types/app.ts`

**Step 1: Write the failing provider test**

```tsx
// src/state/appState.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider, useAppState } from '@/state/AppStateContext';

function Harness() {
  const { state, actions } = useAppState();

  return (
    <>
      <span>{state.ui.currentView}</span>
      <button onClick={() => actions.setCurrentView('projects')}>switch</button>
    </>
  );
}

describe('AppStateProvider', () => {
  it('updates the current view and persists it', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <Harness />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'switch' }));
    expect(screen.getByText('projects')).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/state/appState.test.tsx`
Expected: FAIL with missing provider/reducer modules.

**Step 3: Implement reducer, selectors, and provider actions**

```ts
// src/state/appReducer.ts
import type { AppState, ViewId } from '@/types/app';

export type AppAction =
  | { type: 'SET_CURRENT_VIEW'; view: ViewId }
  | { type: 'SET_CURRENT_PROJECT'; projectId: string | null }
  | { type: 'SET_GLOBAL_SEARCH'; value: string };

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CURRENT_VIEW':
      return { ...state, ui: { ...state.ui, currentView: action.view } };
    case 'SET_CURRENT_PROJECT':
      return { ...state, ui: { ...state.ui, currentProjectId: action.projectId } };
    case 'SET_GLOBAL_SEARCH':
      return { ...state, ui: { ...state.ui, globalSearch: action.value } };
    default:
      return state;
  }
}
```

```tsx
// src/state/AppStateContext.tsx
import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { loadAppState, saveAppState } from '@/lib/storage';
import { appReducer } from '@/state/appReducer';

const AppStateContext = createContext(null as any);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, loadAppState);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const actions = useMemo(
    () => ({
      setCurrentView: (view: any) => dispatch({ type: 'SET_CURRENT_VIEW', view }),
      setCurrentProject: (projectId: string | null) => dispatch({ type: 'SET_CURRENT_PROJECT', projectId }),
      setGlobalSearch: (value: string) => dispatch({ type: 'SET_GLOBAL_SEARCH', value }),
    }),
    [],
  );

  return <AppStateContext.Provider value={{ state, actions }}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  return useContext(AppStateContext);
}
```

**Step 4: Wire the provider into the root render**

```tsx
// src/main.tsx
import { AppStateProvider } from '@/state/AppStateContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppStateProvider>
      <App />
    </AppStateProvider>
  </StrictMode>,
);
```

**Step 5: Run the tests and lint**

Run: `npm test -- src/state/appState.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 6: Commit**

```bash
git add src/state/appReducer.ts src/state/appSelectors.ts src/state/AppStateContext.tsx src/state/appState.test.tsx src/main.tsx src/types/app.ts
git commit -m "feat: add shared app state provider"
```

### Task 3: Split the App Shell and Preserve the Existing Layout

**Files:**
- Create: `src/app/AppShell.tsx`
- Create: `src/app/viewRegistry.ts`
- Create: `src/components/ui/PageHeader.tsx`
- Create: `src/components/ui/StatusBadge.tsx`
- Create: `src/components/ui/EmptyState.tsx`
- Create: `src/features/dashboard/DashboardView.tsx`
- Create: `src/features/dashboard/dashboardShell.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/index.css`

**Step 1: Write the failing shell navigation test**

```tsx
// src/features/dashboard/dashboardShell.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider } from '@/state/AppStateContext';
import App from '@/App';

describe('app shell navigation', () => {
  it('switches views from the sidebar', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: /projects/i }));
    expect(screen.getByRole('heading', { name: /project management/i })).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/dashboard/dashboardShell.test.tsx`
Expected: FAIL because the current app does not expose stable labels and the views are still embedded in `src/App.tsx`.

**Step 3: Extract the shell and a view registry**

```ts
// src/app/viewRegistry.ts
import DashboardView from '@/features/dashboard/DashboardView';
import ProjectsView from '@/features/projects/ProjectManagementView';
import CharactersView from '@/features/characters/CharactersView';
import ScriptsView from '@/features/scripts/ScriptsView';
import VisualsView from '@/features/visuals/VisualGenerationView';
import KnowledgeQAView from '@/features/qa/KnowledgeQAView';
import AssetsView from '@/features/assets/AssetsView';

export const VIEW_REGISTRY = {
  dashboard: DashboardView,
  projects: ProjectsView,
  characters: CharactersView,
  scripts: ScriptsView,
  visuals: VisualsView,
  qa: KnowledgeQAView,
  assets: AssetsView,
};
```

```tsx
// src/app/AppShell.tsx
import { VIEW_REGISTRY } from '@/app/viewRegistry';
import { useAppState } from '@/state/AppStateContext';

export default function AppShell() {
  const { state } = useAppState();
  const ActiveView = VIEW_REGISTRY[state.ui.currentView];

  return (
    <div className="flex h-screen bg-[#0a0a0c] text-stone-200 overflow-hidden font-sans bg-grain">
      <AppHeader />
      <AppSidebar />
      <main className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
        <ActiveView />
      </main>
    </div>
  );
}
```

**Step 4: Slim `src/App.tsx` down to a shell entrypoint**

```tsx
// src/App.tsx
import AppShell from '@/app/AppShell';

export default function App() {
  return <AppShell />;
}
```

**Step 5: Run the shell test, lint, and build**

Run: `npm test -- src/features/dashboard/dashboardShell.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

Run: `npm run build`
Expected: PASS

**Step 6: Commit**

```bash
git add src/App.tsx src/app/AppShell.tsx src/app/viewRegistry.ts src/components/ui/PageHeader.tsx src/components/ui/StatusBadge.tsx src/components/ui/EmptyState.tsx src/features/dashboard/DashboardView.tsx src/features/dashboard/dashboardShell.test.tsx src/index.css
git commit -m "refactor: split the app shell into feature modules"
```
### Task 4: Implement Project CRUD and Dashboard Linkage

**Files:**
- Create: `src/features/projects/ProjectManagementView.tsx`
- Create: `src/features/projects/ProjectFormModal.tsx`
- Create: `src/features/projects/ProjectDetailsDrawer.tsx`
- Create: `src/features/projects/projects.test.tsx`
- Modify: `src/features/dashboard/DashboardView.tsx`
- Modify: `src/state/appReducer.ts`
- Modify: `src/state/appSelectors.ts`
- Modify: `src/types/app.ts`
- Modify: `src/data/mockAppState.ts`

**Step 1: Write the failing project workflow test**

```tsx
// src/features/projects/projects.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider } from '@/state/AppStateContext';
import App from '@/App';

describe('project management', () => {
  it('creates a project and surfaces it on the dashboard', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: /projects/i }));
    await user.click(screen.getByRole('button', { name: /new project/i }));
    await user.type(screen.getByLabelText(/project name/i), 'Cloud City');
    await user.click(screen.getByRole('button', { name: /save project/i }));
    await user.click(screen.getByRole('button', { name: /dashboard/i }));

    expect(screen.getByText('Cloud City')).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/projects/projects.test.tsx`
Expected: FAIL because there is no project modal or project upsert action.

**Step 3: Implement project entities, actions, and clean copy**

```ts
// add to src/state/appReducer.ts
| { type: 'UPSERT_PROJECT'; project: Project }
| { type: 'DELETE_PROJECT'; projectId: string };

case 'UPSERT_PROJECT': {
  const project = action.project;
  return {
    ...state,
    entities: {
      ...state.entities,
      projects: {
        ...state.entities.projects,
        [project.id]: project,
      },
    },
    ui: {
      ...state.ui,
      currentProjectId: project.id,
    },
  };
}
```

```tsx
// src/features/projects/ProjectFormModal.tsx
export default function ProjectFormModal({ initialProject, onSave, onClose }: Props) {
  const [name, setName] = useState(initialProject?.name ?? '');
  const [type, setType] = useState(initialProject?.type ?? '3D Sci-Fi');

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ ...initialProject, name, type });
      }}
    >
      <label>
        Project Name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button type="submit">Save Project</button>
      <button type="button" onClick={onClose}>Cancel</button>
    </form>
  );
}
```

```tsx
// src/features/dashboard/DashboardView.tsx
const recentProjects = useRecentProjects();
const recentAssets = useRecentAssets();
const currentProject = useCurrentProject();
```

**Step 4: Run the targeted test and lint**

Run: `npm test -- src/features/projects/projects.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add src/features/projects/ProjectManagementView.tsx src/features/projects/ProjectFormModal.tsx src/features/projects/ProjectDetailsDrawer.tsx src/features/projects/projects.test.tsx src/features/dashboard/DashboardView.tsx src/state/appReducer.ts src/state/appSelectors.ts src/types/app.ts src/data/mockAppState.ts
git commit -m "feat: add project workflows and dashboard linkage"
```

### Task 5: Implement Character Management and Character-to-Asset Flow

**Files:**
- Create: `src/features/characters/CharactersView.tsx`
- Create: `src/features/characters/CharacterFormModal.tsx`
- Create: `src/features/characters/CharacterDetailsDrawer.tsx`
- Create: `src/features/characters/characters.test.tsx`
- Modify: `src/state/appReducer.ts`
- Modify: `src/state/appSelectors.ts`
- Modify: `src/types/app.ts`
- Modify: `src/data/mockAppState.ts`

**Step 1: Write the failing character workflow test**

```tsx
// src/features/characters/characters.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider } from '@/state/AppStateContext';
import App from '@/App';

describe('character management', () => {
  it('creates a character and updates the selected project stats', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: /characters/i }));
    await user.click(screen.getByRole('button', { name: /new character/i }));
    await user.type(screen.getByLabelText(/character name/i), 'Aelin');
    await user.click(screen.getByRole('button', { name: /save character/i }));
    await user.click(screen.getByRole('button', { name: /projects/i }));

    expect(screen.getByText(/1 character/i)).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/characters/characters.test.tsx`
Expected: FAIL because the character view is still static.

**Step 3: Implement character CRUD, filtering, and save-to-assets hooks**

```ts
// add to src/types/app.ts
export interface Character {
  id: string;
  projectId: string;
  name: string;
  role: string;
  status: string;
  tags: string[];
  description: string;
  styleNotes: string;
  image: string;
  versionCount: number;
  updatedAt: string;
}
```

```ts
// add to src/state/appReducer.ts
| { type: 'UPSERT_CHARACTER'; character: Character }
| { type: 'DELETE_CHARACTER'; characterId: string };
```

```tsx
// src/features/characters/CharactersView.tsx
const filteredCharacters = characters.filter((character) => {
  const matchesProject = activeProjectId === 'all' || character.projectId === activeProjectId;
  const matchesSearch = `${character.name} ${character.tags.join(' ')}`
    .toLowerCase()
    .includes(searchQuery.toLowerCase());
  return matchesProject && matchesSearch;
});
```

**Step 4: Run the targeted test and lint**

Run: `npm test -- src/features/characters/characters.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add src/features/characters/CharactersView.tsx src/features/characters/CharacterFormModal.tsx src/features/characters/CharacterDetailsDrawer.tsx src/features/characters/characters.test.tsx src/state/appReducer.ts src/state/appSelectors.ts src/types/app.ts src/data/mockAppState.ts
git commit -m "feat: add character management flows"
```

### Task 6: Implement Script Editing, Scene Outline, and AI Suggestion Actions

**Files:**
- Create: `src/features/scripts/ScriptsView.tsx`
- Create: `src/features/scripts/SceneOutline.tsx`
- Create: `src/features/scripts/SceneEditor.tsx`
- Create: `src/features/scripts/AiSuggestionPanel.tsx`
- Create: `src/features/scripts/mockSuggestions.ts`
- Create: `src/features/scripts/scripts.test.tsx`
- Modify: `src/state/appReducer.ts`
- Modify: `src/state/appSelectors.ts`
- Modify: `src/types/app.ts`
- Modify: `src/data/mockAppState.ts`

**Step 1: Write the failing script workflow test**

```tsx
// src/features/scripts/scripts.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider } from '@/state/AppStateContext';
import App from '@/App';

describe('script editor', () => {
  it('accepts an AI suggestion and persists the updated scene content', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: /scripts/i }));
    await user.click(screen.getByRole('button', { name: /accept suggestion/i }));

    expect(screen.getByDisplayValue(/The half-open metal shutter slams wide/i)).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/scripts/scripts.test.tsx`
Expected: FAIL because the editor content is static markup.

**Step 3: Implement typed script state and editable scenes**

```ts
// add to src/types/app.ts
export interface ScriptDocument {
  id: string;
  projectId: string;
  title: string;
  episode: string;
  summary: string;
  updatedAt: string;
}

export interface Scene {
  id: string;
  scriptId: string;
  order: number;
  title: string;
  location: string;
  timeOfDay: string;
  pages: number;
  content: string;
  aiSuggestion: string;
  storyboardAssetId: string | null;
}
```

```tsx
// src/features/scripts/SceneEditor.tsx
<textarea
  value={scene.content}
  onChange={(event) => actions.updateSceneContent(scene.id, event.target.value)}
  className="w-full min-h-[420px] bg-transparent text-sm leading-7 text-stone-200 focus:outline-none"
/>
```

```tsx
// src/features/scripts/AiSuggestionPanel.tsx
<button onClick={() => actions.acceptSceneSuggestion(scene.id)}>Accept Suggestion</button>
<button onClick={() => actions.regenerateSceneSuggestion(scene.id)}>Regenerate</button>
<button onClick={() => actions.sendSceneToVisuals(scene.id)}>Send To Visuals</button>
```

**Step 4: Run the targeted test and lint**

Run: `npm test -- src/features/scripts/scripts.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add src/features/scripts/ScriptsView.tsx src/features/scripts/SceneOutline.tsx src/features/scripts/SceneEditor.tsx src/features/scripts/AiSuggestionPanel.tsx src/features/scripts/mockSuggestions.ts src/features/scripts/scripts.test.tsx src/state/appReducer.ts src/state/appSelectors.ts src/types/app.ts src/data/mockAppState.ts
git commit -m "feat: add script editing and ai suggestion flows"
```

### Task 7: Implement Visual Generation History and Save-to-Asset Flow

**Files:**
- Create: `src/features/visuals/VisualGenerationView.tsx`
- Create: `src/features/visuals/PromptForm.tsx`
- Create: `src/features/visuals/GenerationHistoryStrip.tsx`
- Create: `src/features/visuals/mockVisualGeneration.ts`
- Create: `src/features/visuals/visuals.test.tsx`
- Modify: `src/state/appReducer.ts`
- Modify: `src/state/appSelectors.ts`
- Modify: `src/types/app.ts`
- Modify: `src/data/mockAppState.ts`

**Step 1: Write the failing visual workflow test**

```tsx
// src/features/visuals/visuals.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider } from '@/state/AppStateContext';
import App from '@/App';

describe('visual generation', () => {
  it('creates a generation result and saves the selected image to assets', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: /visuals/i }));
    await user.click(screen.getByRole('button', { name: /start generation/i }));
    await user.click(await screen.findByRole('button', { name: /save to assets/i }));
    await user.click(screen.getByRole('button', { name: /assets/i }));

    expect(screen.getByText(/Cyberpunk Workshop/i)).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/visuals/visuals.test.tsx`
Expected: FAIL because generation history is not stateful and cannot save assets.

**Step 3: Implement mock generation, history selection, and asset handoff**

```ts
// src/features/visuals/mockVisualGeneration.ts
export function buildMockVisualResult(prompt: string, aspectRatio: string) {
  const seed = Math.random().toString(36).slice(2, 8);
  return {
    id: `visual-${seed}`,
    title: prompt.slice(0, 32) || 'Untitled Visual',
    aspectRatio,
    resultImages: [
      `https://picsum.photos/seed/${seed}-1/1280/720`,
      `https://picsum.photos/seed/${seed}-2/1280/720`,
      `https://picsum.photos/seed/${seed}-3/1280/720`,
    ],
  };
}
```

```tsx
// src/features/visuals/VisualGenerationView.tsx
const handleGenerate = () => {
  actions.startVisualGeneration({ projectId, prompt, negativePrompt, model, aspectRatio, referenceImage });
  window.setTimeout(() => actions.finishVisualGeneration(), 900);
};
```

```tsx
// save button
<button onClick={() => actions.saveSelectedVisualToAssets(activeVisualId)}>Save To Assets</button>
```

**Step 4: Run the targeted test and lint**

Run: `npm test -- src/features/visuals/visuals.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add src/features/visuals/VisualGenerationView.tsx src/features/visuals/PromptForm.tsx src/features/visuals/GenerationHistoryStrip.tsx src/features/visuals/mockVisualGeneration.ts src/features/visuals/visuals.test.tsx src/state/appReducer.ts src/state/appSelectors.ts src/types/app.ts src/data/mockAppState.ts
git commit -m "feat: add visual generation history and asset save flow"
```
### Task 8: Implement Knowledge QA Sessions and Project-Aware Mock Responses

**Files:**
- Create: `src/features/qa/KnowledgeQAView.tsx`
- Create: `src/features/qa/SessionList.tsx`
- Create: `src/features/qa/ChatPanel.tsx`
- Create: `src/features/qa/mockAnswers.ts`
- Create: `src/features/qa/qa.test.tsx`
- Modify: `src/state/appReducer.ts`
- Modify: `src/state/appSelectors.ts`
- Modify: `src/types/app.ts`
- Modify: `src/data/mockAppState.ts`

**Step 1: Write the failing QA session test**

```tsx
// src/features/qa/qa.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider } from '@/state/AppStateContext';
import App from '@/App';

describe('knowledge qa', () => {
  it('creates a titled session from the first question', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: /qa/i }));
    await user.click(screen.getByRole('button', { name: /new session/i }));
    await user.type(screen.getByPlaceholderText(/ask the knowledge base/i), 'What does the left arm of the K-9 mech usually carry?');
    await user.click(screen.getByRole('button', { name: /send/i }));

    expect(await screen.findByText(/What does the left arm/i)).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/qa/qa.test.tsx`
Expected: FAIL because sessions and messages are still static.

**Step 3: Implement QA sessions, message persistence, and mock citations**

```ts
// src/features/qa/mockAnswers.ts
export function buildMockAnswer(question: string, projectName: string) {
  return {
    content: `Based on ${projectName}, the answer to "${question}" should cite the mech loadout sheet and the pilot repair notes.`,
    citations: ['mech-loadout-v2.pdf', 'episode-01-repair-notes.fdx'],
  };
}
```

```tsx
// src/features/qa/KnowledgeQAView.tsx
const handleSend = () => {
  if (!inputText.trim()) return;
  actions.sendQaMessage({ projectId: currentProjectId, sessionId: activeSessionId, question: inputText.trim() });
  setInputText('');
};
```

```ts
// reducer behavior
case 'SEND_QA_MESSAGE': {
  // create session if needed, append user message, append mocked assistant answer,
  // and set the session title from the first question snippet.
}
```

**Step 4: Run the targeted test and lint**

Run: `npm test -- src/features/qa/qa.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add src/features/qa/KnowledgeQAView.tsx src/features/qa/SessionList.tsx src/features/qa/ChatPanel.tsx src/features/qa/mockAnswers.ts src/features/qa/qa.test.tsx src/state/appReducer.ts src/state/appSelectors.ts src/types/app.ts src/data/mockAppState.ts
git commit -m "feat: add persistent qa sessions"
```

### Task 9: Replace the Legacy Asset View with a Unified Asset Library

**Files:**
- Create: `src/features/assets/AssetsView.tsx`
- Create: `src/features/assets/AssetFilters.tsx`
- Create: `src/features/assets/AssetUploadModal.tsx`
- Create: `src/features/assets/assets.test.tsx`
- Modify: `src/features/dashboard/DashboardView.tsx`
- Modify: `src/state/appReducer.ts`
- Modify: `src/state/appSelectors.ts`
- Modify: `src/index.css`
- Modify: `index.html`
- Delete: `src/components/Assets.tsx`

**Step 1: Write the failing asset workflow test**

```tsx
// src/features/assets/assets.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppStateProvider } from '@/state/AppStateContext';
import App from '@/App';

describe('asset library', () => {
  it('filters assets and resets demo data', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: /assets/i }));
    await user.click(screen.getByRole('button', { name: /images/i }));
    expect(screen.getByText(/Space Station Interior/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset demo data/i }));
    expect(screen.getByText(/K-9 Mech Concept/i)).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm test -- src/features/assets/assets.test.tsx`
Expected: FAIL because assets still use isolated component state.

**Step 3: Implement the unified asset view and final polish**

```tsx
// src/features/assets/AssetsView.tsx
import { motion } from 'motion/react';

const filteredAssets = assets.filter((asset) => {
  const matchesCategory = activeCategory === 'all' || asset.type === activeCategory;
  const matchesSearch = `${asset.title} ${asset.tags.join(' ')}`.toLowerCase().includes(searchQuery.toLowerCase());
  return matchesCategory && matchesSearch;
});
```

```ts
// add to src/state/appReducer.ts
| { type: 'UPSERT_ASSET'; asset: Asset }
| { type: 'DELETE_ASSET'; assetId: string }
| { type: 'TOGGLE_ASSET_STAR'; assetId: string }
| { type: 'RESET_DEMO_STATE' };
```

```html
<!-- index.html -->
<title>Anicreate Studio</title>
```

Also do the following in this step:
- replace garbled Chinese copy in touched modules with clean product copy
- surface a `Reset Demo Data` action in the UI
- remove the stale `framer-motion` import path by replacing the legacy asset view
- keep the card/list visuals aligned with the current design

**Step 4: Run the targeted test, full lint, and build**

Run: `npm test -- src/features/assets/assets.test.tsx`
Expected: PASS

Run: `npm run lint`
Expected: PASS

Run: `npm run build`
Expected: PASS

**Step 5: Commit**

```bash
git add src/features/assets/AssetsView.tsx src/features/assets/AssetFilters.tsx src/features/assets/AssetUploadModal.tsx src/features/assets/assets.test.tsx src/features/dashboard/DashboardView.tsx src/state/appReducer.ts src/state/appSelectors.ts src/index.css index.html
git add -A src/components/Assets.tsx
git commit -m "feat: unify asset library and polish demo state"
```

### Task 10: Run Full Verification and Prepare Handoff

**Files:**
- Modify if needed: `docs/plans/2026-03-18-anicreate-frontend-prototype.md`
- Modify if needed: `README.md`

**Step 1: Run the full automated checks**

Run: `npm test`
Expected: PASS with all feature tests green.

Run: `npm run lint`
Expected: PASS

Run: `npm run build`
Expected: PASS and emits a production bundle.

**Step 2: Run the manual demo checklist**

Verify these flows in the browser:
1. Create a project and see it on the dashboard.
2. Create a character and see the project count update.
3. Edit a script scene, accept an AI suggestion, refresh, and confirm persistence.
4. Generate visuals, pick a result, save it to assets, and confirm the asset appears.
5. Start a QA session, refresh, and confirm the conversation persists.
6. Filter assets, star an asset, delete an asset, and reset demo data.

**Step 3: Capture any final polish fixes**

If any manual check fails, write one focused failing test first, fix the bug, rerun the relevant commands, then update the checklist.

**Step 4: Request a code review**

Use `@superpowers:requesting-code-review` and address any valid findings before merge.

**Step 5: Commit the final verified state**

```bash
git add src README.md docs/plans/2026-03-18-anicreate-frontend-prototype.md
git commit -m "feat: finish interactive frontend prototype"
```
