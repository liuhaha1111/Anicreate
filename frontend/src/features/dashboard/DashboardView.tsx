import {FolderKanban, Plus, Sparkles} from 'lucide-react';
import {selectCurrentProject, selectRecentProjects} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';

export default function DashboardView() {
  const {state, actions} = useAppState();
  const currentProject = selectCurrentProject(state);
  const recentProjects = selectRecentProjects(state);

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-8">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#121316] p-8 lg:p-10">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_center,rgba(0,180,216,0.18),transparent_70%)]" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <p className="text-sm uppercase tracking-[0.3em] text-[#00b4d8]">Animation cockpit</p>
            <h1 className="text-4xl font-bold tracking-tight text-white">Keep the whole production moving from one local prototype.</h1>
            <p className="text-base leading-7 text-stone-400">Projects, scripts, visuals, QA, and assets now share the same local state, so your demo flows stop feeling like separate static pages.</p>
            <div className="flex flex-wrap gap-3">
              <button aria-label="Open project management" className="rounded-xl bg-[#e63946] px-5 py-3 font-medium text-white shadow-[0_0_20px_rgba(230,57,70,0.3)]" onClick={() => actions.setCurrentView('projects')} type="button">
                <span className="flex items-center gap-2"><Plus className="h-4 w-4" />Create or edit projects</span>
              </button>
              <button aria-label="Open QA" className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 font-medium text-stone-200 hover:bg-white/10" onClick={() => actions.setCurrentView('qa')} type="button">
                <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#00b4d8]" />Ask project knowledge</span>
              </button>
            </div>
          </div>

          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-black/20 p-5 backdrop-blur">
            <p className="text-xs uppercase tracking-[0.28em] text-stone-500">Current focus</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">{currentProject?.name ?? 'No active project'}</h2>
            <p className="mt-2 text-sm text-stone-400">{currentProject?.summary ?? 'Pick a project to start linking every module to the same local state.'}</p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-medium text-white">
            <FolderKanban className="h-5 w-5 text-stone-400" />
            Recent Projects
          </h2>
          <button aria-label="Open project management" className="text-sm text-stone-400 hover:text-white" onClick={() => actions.setCurrentView('projects')} type="button">
            Open project management
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {recentProjects.map((project) => (
            <button
              key={project.id}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-[#121316] text-left transition hover:border-[#00b4d8]/50"
              onClick={() => {
                actions.setCurrentProject(project.id);
                actions.setCurrentView('projects');
              }}
              type="button"
            >
              <div className="relative h-40 overflow-hidden">
                <img alt={project.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" src={project.coverImage} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121316] via-[#121316]/10 to-transparent" />
              </div>
              <div className="space-y-3 p-5">
                <div>
                  <h3 className="text-lg font-medium text-white">{project.name}</h3>
                  <p className="mt-1 text-sm text-stone-400">{project.type}</p>
                </div>
                <p className="line-clamp-2 text-sm text-stone-400">{project.summary}</p>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#1a1c20]">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#00b4d8] to-[#0077b6]" style={{width: `${project.progress}%`}} />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}