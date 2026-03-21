import {useState} from 'react';
import type {Project} from '@/types/app';

interface ProjectFormModalProps {
  initialProject?: Project | null;
  onClose: () => void;
  onSave: (project: Project) => void;
}

function buildProjectId(name: string) {
  return `project-${name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`;
}

export default function ProjectFormModal({initialProject, onClose, onSave}: ProjectFormModalProps) {
  const [name, setName] = useState(initialProject?.name ?? '');
  const [type, setType] = useState(initialProject?.type ?? '3D Sci-Fi');
  const [status, setStatus] = useState(initialProject?.status ?? 'Planning');
  const [summary, setSummary] = useState(initialProject?.summary ?? '');

  const isDisabled = !name.trim();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121316] p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">{initialProject ? 'Edit Project' : 'New Project'}</h2>
            <p className="mt-1 text-sm text-stone-400">Capture the core metadata for this production workspace.</p>
          </div>
          <button aria-label="Close project form" className="rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (isDisabled) {
              return;
            }

            onSave({
              id: initialProject?.id ?? buildProjectId(name),
              name: name.trim(),
              type,
              status,
              progress: initialProject?.progress ?? 0,
              role: initialProject?.role ?? 'Creative Lead',
              summary: summary.trim() || 'New animation project in active exploration.',
              coverImage: initialProject?.coverImage ?? `https://picsum.photos/seed/${encodeURIComponent(name.trim())}/400/225`,
              tags: initialProject?.tags ?? ['prototype'],
              teamSize: initialProject?.teamSize ?? 1,
              lastUpdated: new Date().toISOString(),
              characterIds: initialProject?.characterIds ?? [],
              scriptIds: initialProject?.scriptIds ?? [],
              visualIds: initialProject?.visualIds ?? [],
              assetIds: initialProject?.assetIds ?? [],
              qaSessionIds: initialProject?.qaSessionIds ?? [],
            });
          }}
        >
          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Project Name</span>
            <input
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setName(event.target.value)}
              value={name}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Format</span>
              <select className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none" onChange={(event) => setType(event.target.value)} value={type}>
                <option>3D Sci-Fi</option>
                <option>2D Fantasy</option>
                <option>3D Adventure</option>
                <option>Short Film</option>
              </select>
            </label>

            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Status</span>
              <select className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none" onChange={(event) => setStatus(event.target.value)} value={status}>
                <option>Planning</option>
                <option>In Production</option>
                <option>Concept Design</option>
                <option>Archived</option>
              </select>
            </label>
          </div>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Summary</span>
            <textarea
              className="min-h-28 w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setSummary(event.target.value)}
              placeholder="Describe the world, tone, or production intent."
              value={summary}
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5" onClick={onClose} type="button">
              Cancel
            </button>
            <button aria-label="Save Project" className="rounded-xl bg-[#e63946] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={isDisabled} type="submit">
              Save Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}