import type {Character} from '@/types/app';

function formatUpdatedAt(value: string) {
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function CharacterDetailsDrawer({
  character,
  projectName,
  onClose,
  onEdit,
  onDelete,
}: {
  character: Character;
  projectName: string;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="fixed inset-y-0 right-0 z-30 flex w-full max-w-md border-l border-white/10 bg-[#121316] p-6 shadow-2xl">
      <div className="flex w-full flex-col">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#00b4d8]">Character Details</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">{character.name}</h2>
            <p className="mt-2 text-sm text-stone-400">{character.description}</p>
          </div>
          <button className="rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <img alt={character.name} className="h-64 w-full rounded-2xl object-cover" src={character.image} />

        <div className="mt-6 grid grid-cols-2 gap-4 text-sm text-stone-300">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Project</p>
            <p className="mt-2 font-medium text-white">{projectName}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Status</p>
            <p className="mt-2 font-medium text-white">{character.status}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Role</p>
            <p className="mt-2 font-medium text-white">{character.role}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Version</p>
            <p className="mt-2 font-medium text-white">v{character.versionCount}</p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-xs uppercase tracking-wide text-stone-500">Style Notes</p>
          <p className="mt-3 text-sm leading-6 text-stone-300">{character.styleNotes}</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {character.tags.map((tag) => (
            <span key={tag} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-stone-300">
              {tag}
            </span>
          ))}
        </div>

        <p className="mt-4 text-xs text-stone-500">Updated {formatUpdatedAt(character.updatedAt)}</p>

        <div className="mt-auto flex items-center justify-end gap-3 pt-6">
          <button className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5" onClick={onEdit} type="button">
            Edit
          </button>
          <button className="rounded-xl border border-[#e63946]/30 bg-[#e63946]/10 px-4 py-2 text-sm font-medium text-[#ff8f8f] hover:bg-[#e63946]/20" onClick={onDelete} type="button">
            Delete Character
          </button>
        </div>
      </div>
    </div>
  );
}