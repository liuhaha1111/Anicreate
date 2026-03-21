import {BookOpen, FileText, Plus, Sparkles} from 'lucide-react';
import {useEffect, useState} from 'react';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import {
  selectCurrentProject,
  selectScenesByScript,
  selectScriptsByProject,
} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';
import type {Scene, Script} from '@/types/app';
import SceneFormModal from './SceneFormModal';
import ScriptFormModal from './ScriptFormModal';

function buildScriptId(title: string) {
  return `script-${title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`;
}

function buildSceneId(scriptId: string, title: string) {
  return `${scriptId}-scene-${title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`;
}

function createScript(projectId: string, values: Pick<Script, 'title' | 'summary' | 'status'>): Script {
  const timestamp = new Date().toISOString();

  return {
    id: buildScriptId(values.title),
    projectId,
    title: values.title,
    status: values.status,
    summary: values.summary,
    sceneIds: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function createScene(projectId: string, scriptId: string, title: string, order: number): Scene {
  const timestamp = new Date().toISOString();

  return {
    id: buildSceneId(scriptId, title),
    projectId,
    scriptId,
    title,
    order,
    content: '',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function formatSceneCount(count: number) {
  return `${count} scene${count === 1 ? '' : 's'}`;
}

function ScriptList({
  scripts,
  selectedScriptId,
  onCreate,
  onSelect,
}: {
  scripts: Script[];
  selectedScriptId: string | null;
  onCreate: () => void;
  onSelect: (scriptId: string) => void;
}) {
  return (
    <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-white">Project Scripts</h2>
          <p className="mt-1 text-sm text-stone-400">Draft and track each script for the selected project.</p>
        </div>
        <button aria-label="New Script" className="rounded-xl bg-[#00b4d8] px-4 py-2 text-sm font-medium text-white" onClick={onCreate} type="button">
          <span className="flex items-center gap-2"><Plus className="h-4 w-4" />New Script</span>
        </button>
      </div>

      {scripts.length === 0 ? (
        <EmptyState
          action={
            <button aria-label="Create Script" className="rounded-xl bg-[#00b4d8] px-4 py-2 text-sm font-medium text-white" onClick={onCreate} type="button">
              Create Script
            </button>
          }
          description="Create the first script in this project to start building scenes and dialogue."
          title="No Scripts Yet"
        />
      ) : (
        <div className="space-y-3">
          {scripts.map((script) => {
            const isActive = selectedScriptId === script.id;

            return (
              <button
                key={script.id}
                aria-label={`Open script ${script.title}`}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  isActive ? 'border-[#00b4d8]/40 bg-[#00b4d8]/10' : 'border-white/10 bg-[#1a1c20] hover:border-white/20'
                }`}
                onClick={() => onSelect(script.id)}
                type="button"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-medium text-white">{script.title}</h3>
                    <p className="mt-1 text-sm text-stone-400">{script.summary}</p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-stone-300">{script.status}</span>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
                  <span>{formatSceneCount(script.sceneIds.length)}</span>
                  <span>Updated {new Date(script.updatedAt).toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function SceneList({
  canCreate,
  scenes,
  selectedSceneId,
  onCreate,
  onSelect,
}: {
  canCreate: boolean;
  scenes: Scene[];
  selectedSceneId: string | null;
  onCreate: () => void;
  onSelect: (sceneId: string) => void;
}) {
  return (
    <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-white">Scenes</h2>
          <p className="mt-1 text-sm text-stone-400">Keep the active script organized scene by scene.</p>
        </div>
        <button
          aria-label="New Scene"
          className="rounded-xl bg-[#e63946] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!canCreate}
          onClick={onCreate}
          type="button"
        >
          <span className="flex items-center gap-2"><Plus className="h-4 w-4" />New Scene</span>
        </button>
      </div>

      {!canCreate ? (
        <EmptyState description="Select or create a script first, then add scenes to it." title="No Active Script" />
      ) : scenes.length === 0 ? (
        <EmptyState
          action={
            <button aria-label="Add Scene" className="rounded-xl bg-[#e63946] px-4 py-2 text-sm font-medium text-white" onClick={onCreate} type="button">
              Add Scene
            </button>
          }
          description="Add the first scene to start writing for this script."
          title="No Scenes Yet"
        />
      ) : (
        <div className="space-y-3">
          {scenes.map((scene) => {
            const isActive = selectedSceneId === scene.id;

            return (
              <button
                key={scene.id}
                aria-label={`Open scene ${scene.title}`}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  isActive ? 'border-[#00b4d8]/40 bg-[#00b4d8]/10' : 'border-white/10 bg-[#1a1c20] hover:border-white/20'
                }`}
                onClick={() => onSelect(scene.id)}
                type="button"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-medium text-white">{scene.title}</h3>
                    <p className="mt-1 text-sm text-stone-400">Scene {scene.order}</p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-stone-300">{scene.content.trim() ? 'Drafted' : 'Blank'}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ScriptEditor({
  script,
  scene,
  onScriptChange,
  onSceneChange,
}: {
  script: Script | null;
  scene: Scene | null;
  onScriptChange: (patch: Partial<Script>) => void;
  onSceneChange: (patch: Partial<Scene>) => void;
}) {
  if (!script) {
    return (
      <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
        <EmptyState description="Create a script to unlock the editor and scene workspace." title="Select a Script" />
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="mb-4 flex items-center gap-2 text-sm uppercase tracking-[0.24em] text-[#00b4d8]">
        <BookOpen className="h-4 w-4" />
        Script Workspace
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <label className="block text-sm text-stone-300">
          <span className="mb-2 block">Active Script Title</span>
          <input
            aria-label="Active Script Title"
            className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => onScriptChange({title: event.target.value})}
            value={script.title}
          />
        </label>

        <label className="block text-sm text-stone-300">
          <span className="mb-2 block">Status</span>
          <select
            className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => onScriptChange({status: event.target.value})}
            value={script.status}
          >
            <option>Draft</option>
            <option>Outline</option>
            <option>Review</option>
          </select>
        </label>
      </div>

      <label className="mt-4 block text-sm text-stone-300">
        <span className="mb-2 block">Active Script Summary</span>
        <textarea
          aria-label="Active Script Summary"
          className="min-h-28 w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
          onChange={(event) => onScriptChange({summary: event.target.value})}
          value={script.summary}
        />
      </label>

      <div className="mt-6 border-t border-white/5 pt-6">
        {!scene ? (
          <EmptyState description="Add or select a scene to start writing content for this script." title="Select a Scene" />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm uppercase tracking-[0.24em] text-stone-500">
              <FileText className="h-4 w-4" />
              Active Scene
            </div>

            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Active Scene Title</span>
              <input
                aria-label="Active Scene Title"
                className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
                onChange={(event) => onSceneChange({title: event.target.value})}
                value={scene.title}
              />
            </label>

            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Scene Content</span>
              <textarea
                aria-label="Scene Content"
                className="min-h-[320px] w-full rounded-2xl border border-white/10 bg-[#1a1c20] px-4 py-4 text-white focus:border-[#00b4d8]/50 focus:outline-none"
                onChange={(event) => onSceneChange({content: event.target.value})}
                value={scene.content}
              />
            </label>
          </div>
        )}
      </div>
    </section>
  );
}

export default function ScriptsWorkspace() {
  const {state, actions} = useAppState();
  const currentProject = selectCurrentProject(state);
  const scripts = selectScriptsByProject(state, currentProject?.id ?? null);
  const [selectedScriptId, setSelectedScriptId] = useState<string | null>(null);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [isScriptFormOpen, setIsScriptFormOpen] = useState(false);
  const [isSceneFormOpen, setIsSceneFormOpen] = useState(false);

  useEffect(() => {
    if (selectedScriptId && scripts.some((script) => script.id === selectedScriptId)) {
      return;
    }

    setSelectedScriptId(scripts[0]?.id ?? null);
  }, [scripts, selectedScriptId]);

  const selectedScript = scripts.find((script) => script.id === selectedScriptId) ?? null;
  const scenes = selectScenesByScript(state, selectedScript?.id ?? null);

  useEffect(() => {
    if (selectedSceneId && scenes.some((scene) => scene.id === selectedSceneId)) {
      return;
    }

    setSelectedSceneId(scenes[0]?.id ?? null);
  }, [scenes, selectedSceneId]);

  const selectedScene = scenes.find((scene) => scene.id === selectedSceneId) ?? null;

  if (!currentProject) {
    return (
      <div className="mx-auto max-w-5xl pb-8">
        <EmptyState description="Select or create a project before writing scripts." title="No Active Project" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 pb-8">
      <PageHeader
        actions={
          <>
            <button aria-label="Create Script" className="rounded-xl bg-[#00b4d8] px-5 py-2.5 font-medium text-white" onClick={() => setIsScriptFormOpen(true)} type="button">
              <span className="flex items-center gap-2"><Plus className="h-4 w-4" />Create Script</span>
            </button>
            <button
              aria-label="Create Scene"
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 font-medium text-stone-200 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!selectedScript}
              onClick={() => setIsSceneFormOpen(true)}
              type="button"
            >
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#00b4d8]" />Create Scene</span>
            </button>
          </>
        }
        subtitle={`Build script drafts and scenes for ${currentProject.name} without leaving the local prototype.`}
        title="Script Studio"
      />

      <div className="grid gap-4 xl:grid-cols-[320px_320px_minmax(0,1fr)]">
        <ScriptList scripts={scripts} selectedScriptId={selectedScriptId} onCreate={() => setIsScriptFormOpen(true)} onSelect={setSelectedScriptId} />
        <SceneList canCreate={Boolean(selectedScript)} scenes={scenes} selectedSceneId={selectedSceneId} onCreate={() => setIsSceneFormOpen(true)} onSelect={setSelectedSceneId} />
        <ScriptEditor
          onSceneChange={(patch) => {
            if (!selectedScene) {
              return;
            }

            actions.upsertScene({...selectedScene, ...patch, updatedAt: new Date().toISOString()});
          }}
          onScriptChange={(patch) => {
            if (!selectedScript) {
              return;
            }

            actions.upsertScript({...selectedScript, ...patch, updatedAt: new Date().toISOString()});
          }}
          scene={selectedScene}
          script={selectedScript}
        />
      </div>

      {isScriptFormOpen ? (
        <ScriptFormModal
          onClose={() => setIsScriptFormOpen(false)}
          onSave={(values) => {
            const nextScript = createScript(currentProject.id, values);
            actions.upsertScript(nextScript);
            setSelectedScriptId(nextScript.id);
            setSelectedSceneId(null);
            setIsScriptFormOpen(false);
          }}
        />
      ) : null}

      {isSceneFormOpen && selectedScript ? (
        <SceneFormModal
          onClose={() => setIsSceneFormOpen(false)}
          onSave={(title) => {
            const nextScene = createScene(currentProject.id, selectedScript.id, title, scenes.length + 1);
            actions.upsertScene(nextScene);
            setSelectedSceneId(nextScene.id);
            setIsSceneFormOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
