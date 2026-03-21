import {ImageIcon, Plus, Sparkles, Wand2} from 'lucide-react';
import {useEffect, useState} from 'react';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import {selectCurrentProject, selectVisualsByProject} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';
import type {Asset, Visual} from '@/types/app';

const MODEL_OPTIONS = ['AuraVision V3', 'AuraVision V2', 'Storyboard XL'];
const RATIO_OPTIONS = ['1:1', '4:3', '16:9', '9:16'];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'visual';
}

function buildSeed(input: string) {
  let seed = 0;

  for (const character of input) {
    seed = (seed * 31 + character.charCodeAt(0)) % 1000000;
  }

  return seed || 1;
}

function getImageSize(aspectRatio: string) {
  switch (aspectRatio) {
    case '1:1':
      return {width: 1024, height: 1024};
    case '4:3':
      return {width: 1200, height: 900};
    case '9:16':
      return {width: 720, height: 1280};
    case '16:9':
    default:
      return {width: 1280, height: 720};
  }
}

function createDemoVisual(projectId: string, values: Pick<Visual, 'prompt' | 'negativePrompt' | 'model' | 'aspectRatio'>): Visual {
  const timestamp = new Date().toISOString();
  const slug = slugify(values.prompt);
  const seed = buildSeed(`${values.prompt}|${values.negativePrompt}|${values.model}|${values.aspectRatio}|${timestamp}`);
  const size = getImageSize(values.aspectRatio);

  return {
    id: `visual-${slug}-${seed}`,
    projectId,
    prompt: values.prompt.trim(),
    negativePrompt: values.negativePrompt.trim(),
    model: values.model,
    aspectRatio: values.aspectRatio,
    seed,
    imageUrl: `https://picsum.photos/seed/${slug}-${seed}/${size.width}/${size.height}`,
    assetId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function createAssetFromVisual(projectId: string, visual: Visual): Asset {
  const timestamp = new Date().toISOString();

  return {
    id: `asset-${slugify(visual.prompt)}-${Date.now()}`,
    projectId,
    title: visual.prompt,
    type: 'image',
    source: 'visual',
    url: visual.imageUrl,
    tags: ['visual', visual.model, visual.aspectRatio],
    isStarred: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function GenerationForm({
  aspectRatio,
  model,
  negativePrompt,
  onAspectRatioChange,
  onGenerate,
  onModelChange,
  onNegativePromptChange,
  onPromptChange,
  prompt,
}: {
  aspectRatio: string;
  model: string;
  negativePrompt: string;
  onAspectRatioChange: (value: string) => void;
  onGenerate: () => void;
  onModelChange: (value: string) => void;
  onNegativePromptChange: (value: string) => void;
  onPromptChange: (value: string) => void;
  prompt: string;
}) {
  const isDisabled = !prompt.trim();

  return (
    <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-5">
      <div className="mb-4 flex items-center gap-2 text-sm uppercase tracking-[0.24em] text-[#00b4d8]">
        <Wand2 className="h-4 w-4" />
        Visual Generator
      </div>

      <div className="space-y-4">
        <label className="block text-sm text-stone-300">
          <span className="mb-2 block">Prompt</span>
          <textarea
            aria-label="Prompt"
            className="min-h-36 w-full rounded-2xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => onPromptChange(event.target.value)}
            placeholder="Describe the shot, lighting, mood, and camera framing."
            value={prompt}
          />
        </label>

        <label className="block text-sm text-stone-300">
          <span className="mb-2 block">Negative Prompt</span>
          <textarea
            aria-label="Negative Prompt"
            className="min-h-28 w-full rounded-2xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => onNegativePromptChange(event.target.value)}
            placeholder="Call out what should stay out of frame or off-model."
            value={negativePrompt}
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Aspect Ratio</span>
            <select
              aria-label="Aspect Ratio"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => onAspectRatioChange(event.target.value)}
              value={aspectRatio}
            >
              {RATIO_OPTIONS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Model</span>
            <select
              aria-label="Model"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => onModelChange(event.target.value)}
              value={model}
            >
              {MODEL_OPTIONS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4 text-sm text-stone-400">
          <p className="text-white">Local demo generation writes directly into shared app state.</p>
          <p className="mt-1">Each run creates a real visual record with a seed, timestamp, ratio, model, and placeholder image URL.</p>
        </div>

        <button
          aria-label="Generate Visual"
          className="w-full rounded-xl bg-[#00b4d8] px-5 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isDisabled}
          onClick={onGenerate}
          type="button"
        >
          <span className="flex items-center justify-center gap-2"><Sparkles className="h-4 w-4" />Generate Visual</span>
        </button>
      </div>
    </section>
  );
}

function VisualHistory({
  onSelect,
  selectedVisualId,
  visuals,
}: {
  onSelect: (visualId: string) => void;
  selectedVisualId: string | null;
  visuals: Visual[];
}) {
  return (
    <section aria-label="Visual History" className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="mb-4 flex items-center gap-2 text-sm uppercase tracking-[0.24em] text-[#00b4d8]">
        <ImageIcon className="h-4 w-4" />
        Visual History
      </div>

      {visuals.length === 0 ? (
        <EmptyState description="Generate the first visual for this project to start building a reference trail." title="No Visuals Yet" />
      ) : (
        <div className="space-y-3">
          {visuals.map((visual) => {
            const isActive = selectedVisualId === visual.id;

            return (
              <button
                key={visual.id}
                aria-label={`Open visual ${visual.prompt}`}
                className={`w-full rounded-2xl border p-3 text-left transition ${
                  isActive ? 'border-[#00b4d8]/40 bg-[#00b4d8]/10' : 'border-white/10 bg-[#1a1c20] hover:border-white/20'
                }`}
                onClick={() => onSelect(visual.id)}
                type="button"
              >
                <img alt={`History preview for ${visual.prompt}`} className="h-28 w-full rounded-xl object-cover" src={visual.imageUrl} />
                <div className="mt-3">
                  <h2 className="line-clamp-2 text-sm font-medium text-white">{visual.prompt}</h2>
                  <p className="mt-1 text-xs text-stone-400">{visual.model} ¡¤ {visual.aspectRatio}</p>
                  <p className="mt-2 text-xs text-stone-500">Generated {formatTimestamp(visual.createdAt)}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function VisualDetails({
  onSaveToAssets,
  savedAsset,
  visual,
}: {
  onSaveToAssets: () => void;
  savedAsset: Asset | null;
  visual: Visual | null;
}) {
  if (!visual) {
    return (
      <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
        <EmptyState description="Select a generated visual to inspect its prompt, seed, and placeholder image output." title="Select a Visual" />
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm uppercase tracking-[0.24em] text-[#00b4d8]">
          <Sparkles className="h-4 w-4" />
          Visual Detail
        </div>
        <button
          aria-label={savedAsset ? 'Saved To Assets' : 'Save To Assets'}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-stone-200 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={Boolean(savedAsset)}
          onClick={onSaveToAssets}
          type="button"
        >
          <span className="flex items-center gap-2"><Plus className="h-4 w-4 text-[#00b4d8]" />{savedAsset ? 'Saved To Assets' : 'Save To Assets'}</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1a1c20]">
        <img alt={`Generated visual for ${visual.prompt}`} className="h-auto w-full object-cover" src={visual.imageUrl} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4">
          <h2 className="text-sm font-medium uppercase tracking-[0.24em] text-stone-400">Prompt</h2>
          <p className="mt-3 text-sm leading-7 text-white">{visual.prompt}</p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4">
          <h2 className="text-sm font-medium uppercase tracking-[0.24em] text-stone-400">Negative Prompt</h2>
          <p className="mt-3 text-sm leading-7 text-white">{visual.negativePrompt || 'No exclusions specified for this run.'}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Model</p>
          <p className="mt-2 text-sm font-medium text-white">{visual.model}</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Aspect Ratio</p>
          <p className="mt-2 text-sm font-medium text-white">{visual.aspectRatio}</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Seed</p>
          <p className="mt-2 text-sm font-medium text-white">{visual.seed}</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Generated</p>
          <p className="mt-2 text-sm font-medium text-white">{formatTimestamp(visual.createdAt)}</p>
        </div>
      </div>
    </section>
  );
}

export default function VisualsWorkspace() {
  const {state, actions} = useAppState();
  const currentProject = selectCurrentProject(state);
  const visuals = selectVisualsByProject(state, currentProject?.id ?? null);
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [model, setModel] = useState('AuraVision V3');
  const [selectedVisualId, setSelectedVisualId] = useState<string | null>(null);

  useEffect(() => {
    if (selectedVisualId && visuals.some((visual) => visual.id === selectedVisualId)) {
      return;
    }

    setSelectedVisualId(visuals[0]?.id ?? null);
  }, [selectedVisualId, visuals]);

  const selectedVisual = visuals.find((visual) => visual.id === selectedVisualId) ?? null;
  const savedAsset = selectedVisual?.assetId ? state.entities.assets[selectedVisual.assetId] ?? null : null;

  if (!currentProject) {
    return (
      <div className="mx-auto max-w-5xl pb-8">
        <EmptyState description="Select or create a project before generating visuals." title="No Active Project" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 pb-8">
      <PageHeader
        actions={<div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-stone-300">Current project: {currentProject.name}</div>}
        subtitle={`Generate local demo outputs for ${currentProject.name} and keep the history tied to the active project.`}
        title="Visual Generation"
      />

      <div className="grid gap-4 xl:grid-cols-[360px_320px_minmax(0,1fr)]">
        <GenerationForm
          aspectRatio={aspectRatio}
          model={model}
          negativePrompt={negativePrompt}
          onAspectRatioChange={setAspectRatio}
          onGenerate={() => {
            const nextVisual = createDemoVisual(currentProject.id, {
              prompt,
              negativePrompt,
              model,
              aspectRatio,
            });
            actions.upsertVisual(nextVisual);
            setSelectedVisualId(nextVisual.id);
          }}
          onModelChange={setModel}
          onNegativePromptChange={setNegativePrompt}
          onPromptChange={setPrompt}
          prompt={prompt}
        />
        <VisualHistory onSelect={setSelectedVisualId} selectedVisualId={selectedVisualId} visuals={visuals} />
        <VisualDetails
          onSaveToAssets={() => {
            if (!selectedVisual || savedAsset) {
              return;
            }

            const nextAsset = createAssetFromVisual(currentProject.id, selectedVisual);
            actions.upsertAsset(nextAsset);
            actions.upsertVisual({...selectedVisual, assetId: nextAsset.id, updatedAt: new Date().toISOString()});
          }}
          savedAsset={savedAsset}
          visual={selectedVisual}
        />
      </div>
    </div>
  );
}
