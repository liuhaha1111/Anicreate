import {useState} from 'react';
import type {Character, Project} from '@/types/app';

interface CharacterFormModalProps {
  defaultProjectId: string;
  initialCharacter?: Character | null;
  onClose: () => void;
  onSave: (character: Character) => void;
  projectOptions: Project[];
}

function buildCharacterId(name: string) {
  return `character-${name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`;
}

export default function CharacterFormModal({
  defaultProjectId,
  initialCharacter,
  onClose,
  onSave,
  projectOptions,
}: CharacterFormModalProps) {
  const [name, setName] = useState(initialCharacter?.name ?? '');
  const [projectId, setProjectId] = useState(initialCharacter?.projectId ?? defaultProjectId);
  const [role, setRole] = useState(initialCharacter?.role ?? 'Lead');
  const [status, setStatus] = useState(initialCharacter?.status ?? 'Draft');
  const [description, setDescription] = useState(initialCharacter?.description ?? '');
  const [styleNotes, setStyleNotes] = useState(initialCharacter?.styleNotes ?? '');
  const [tags, setTags] = useState(initialCharacter?.tags.join(', ') ?? 'hero, concept');

  const isDisabled = !name.trim() || !projectId;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#121316] p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">{initialCharacter ? 'Edit Character' : 'New Character'}</h2>
            <p className="mt-1 text-sm text-stone-400">Link the concept to a project and capture the creative notes needed for the next pass.</p>
          </div>
          <button aria-label="Close character form" className="rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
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

            const trimmedName = name.trim();
            onSave({
              id: initialCharacter?.id ?? buildCharacterId(trimmedName),
              projectId,
              name: trimmedName,
              role,
              status,
              description: description.trim() || 'Character concept added to the local prototype for upcoming art and script passes.',
              styleNotes: styleNotes.trim() || 'Keep the silhouette readable and the costume layers production-friendly.',
              tags: tags
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
              image: initialCharacter?.image ?? `https://picsum.photos/seed/${encodeURIComponent(trimmedName)}/300/400`,
              versionCount: initialCharacter ? initialCharacter.versionCount + 1 : 1,
              updatedAt: new Date().toISOString(),
            });
          }}
        >
          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Character Name</span>
            <input
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setName(event.target.value)}
              value={name}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Project</span>
              <select className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none" onChange={(event) => setProjectId(event.target.value)} value={projectId}>
                {projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Role</span>
              <select className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none" onChange={(event) => setRole(event.target.value)} value={role}>
                <option>Lead</option>
                <option>Support</option>
                <option>Antagonist</option>
                <option>Creature</option>
              </select>
            </label>

            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Status</span>
              <select className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none" onChange={(event) => setStatus(event.target.value)} value={status}>
                <option>Draft</option>
                <option>In Review</option>
                <option>Approved</option>
              </select>
            </label>
          </div>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Description</span>
            <textarea
              className="min-h-28 w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What role does this character play in the story?"
              value={description}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Style Notes</span>
              <textarea
                className="min-h-28 w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
                onChange={(event) => setStyleNotes(event.target.value)}
                placeholder="Silhouette, material language, and mood."
                value={styleNotes}
              />
            </label>

            <label className="block text-sm text-stone-300">
              <span className="mb-2 block">Tags</span>
              <textarea
                className="min-h-28 w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
                onChange={(event) => setTags(event.target.value)}
                placeholder="hero, stealth, pilot"
                value={tags}
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5" onClick={onClose} type="button">
              Cancel
            </button>
            <button aria-label="Save Character" className="rounded-xl bg-[#00b4d8] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={isDisabled} type="submit">
              Save Character
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}