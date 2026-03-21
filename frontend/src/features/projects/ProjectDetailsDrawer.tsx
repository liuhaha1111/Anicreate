import {selectProjectById, selectProjectStats} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';

function formatEntityCount(count: number, label: string) {
  return `${count} ${label}${count === 1 ? '' : 's'}`;
}

export default function ProjectDetailsDrawer({projectId, onClose, onEdit}: {projectId: string; onClose: () => void; onEdit: () => void;}) {
  const {state, actions} = useAppState();
  const project = selectProjectById(state, projectId);
  const stats = selectProjectStats(state, projectId);

  if (!project) {
    return null;
  }

  return (
    <div aria-label="Project Details" className="fixed inset-y-0 right-0 z-30 flex w-full max-w-md border-l border-white/10 bg-[#121316] p-6 shadow-2xl" role="dialog">
      <div className="flex w-full flex-col">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#00b4d8]">Project Details</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">{project.name}</h2>
            <p className="mt-2 text-sm text-stone-400">{project.summary}</p>
          </div>
          <button className="rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm text-stone-300">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Format</p>
            <p className="mt-2 font-medium text-white">{project.type}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Status</p>
            <p className="mt-2 font-medium text-white">{project.status}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Team</p>
            <p className="mt-2 font-medium text-white">{project.teamSize} members</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Progress</p>
            <p className="mt-2 font-medium text-white">{project.progress}%</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Characters</p>
            <p className="mt-2 font-medium text-white">{formatEntityCount(stats.characters, 'character')}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Scripts</p>
            <p className="mt-2 font-medium text-white">{formatEntityCount(stats.scripts, 'script')}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Visuals</p>
            <p className="mt-2 font-medium text-white">{formatEntityCount(stats.visuals, 'visual')}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">Assets</p>
            <p className="mt-2 font-medium text-white">{formatEntityCount(stats.assets, 'asset')}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-wide text-stone-500">QA Sessions</p>
            <p className="mt-2 font-medium text-white">{formatEntityCount(stats.qaSessions, 'qa session')}</p>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap justify-end gap-3 pt-6">
          <button
            aria-label="Open Project"
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5"
            onClick={() => {
              actions.setCurrentProject(project.id);
              actions.setCurrentView('dashboard');
              onClose();
            }}
            type="button"
          >
            Open Project
          </button>
          <button className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5" onClick={onEdit} type="button">
            Edit
          </button>
          <button
            aria-label="Delete Project"
            className="rounded-xl border border-[#e63946]/30 bg-[#e63946]/10 px-4 py-2 text-sm font-medium text-[#ff8f8f] hover:bg-[#e63946]/20"
            onClick={() => {
              if (!window.confirm(`Delete ${project.name} and all linked local records?`)) {
                return;
              }

              actions.deleteProject(project.id);
              onClose();
            }}
            type="button"
          >
            Delete Project
          </button>
        </div>
      </div>
    </div>
  );
}

