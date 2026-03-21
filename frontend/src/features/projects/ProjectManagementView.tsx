import {Grid, List, MoreVertical, Plus, Search} from 'lucide-react';
import {useEffect, useState} from 'react';
import PageHeader from '@/components/ui/PageHeader';
import {selectProjectStats, selectProjects} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';
import type {Project} from '@/types/app';
import ProjectDetailsDrawer from './ProjectDetailsDrawer';
import ProjectFormModal from './ProjectFormModal';

function formatCharacterCount(count: number) {
  return `${count} character${count === 1 ? '' : 's'}`;
}

function matchesSearch(searchHaystack: string, ...terms: string[]) {
  return terms.every((term) => !term || searchHaystack.includes(term));
}

export default function ProjectManagementView() {
  const {state, actions} = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const globalSearch = state.ui.globalSearch.trim().toLowerCase();
  const localSearch = searchQuery.trim().toLowerCase();
  const projects = selectProjects(state).filter((project) => {
    const searchHaystack = `${project.name} ${project.type} ${project.status} ${project.summary} ${project.role} ${project.tags.join(' ')}`.toLowerCase();
    return matchesSearch(searchHaystack, globalSearch, localSearch);
  });
  const selectedProject = selectedProjectId ? state.entities.projects[selectedProjectId] ?? null : null;

  useEffect(() => {
    if (selectedProjectId && !state.entities.projects[selectedProjectId]) {
      setSelectedProjectId(null);
    }
  }, [selectedProjectId, state.entities.projects]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <PageHeader
        actions={
          <button
            aria-label="New Project"
            className="rounded-xl bg-[#e63946] px-5 py-2.5 font-medium text-white shadow-[0_0_15px_rgba(230,57,70,0.2)]"
            onClick={() => {
              setEditingProject(null);
              setIsFormOpen(true);
            }}
            type="button"
          >
            <span className="flex items-center gap-2"><Plus className="h-4 w-4" />New Project</span>
          </button>
        }
        subtitle="Create and maintain the production workspaces that drive every other module in the prototype."
        title="Project Management"
      />

      <div className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-[#121316]/70 p-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            className="w-full rounded-xl border border-white/10 bg-[#1a1c20] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search projects"
            value={searchQuery}
          />
        </label>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#1a1c20] p-1">
          <button aria-label="Grid view" className={`rounded-lg p-2 ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-stone-500'}`} onClick={() => setViewMode('grid')} type="button">
            <Grid className="h-4 w-4" />
          </button>
          <button aria-label="List view" className={`rounded-lg p-2 ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-stone-500'}`} onClick={() => setViewMode('list')} type="button">
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className={viewMode === 'grid' ? 'grid gap-4 md:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
        {projects.map((project) => {
          const stats = selectProjectStats(state, project.id);

          return (
            <article
              key={project.id}
              className={`group overflow-hidden rounded-2xl border border-white/10 bg-[#121316] transition hover:border-[#00b4d8]/40 ${viewMode === 'list' ? 'flex items-center' : ''}`}
            >
              <div className={viewMode === 'list' ? 'h-32 w-44 shrink-0' : 'h-48'}>
                <img alt={project.name} className="h-full w-full object-cover" src={project.coverImage} />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-[#00b4d8]">{project.status}</p>
                    <h2 className="mt-2 text-xl font-semibold text-white">{project.name}</h2>
                    <p className="mt-1 text-sm text-stone-400">{project.type}</p>
                  </div>
                  <button
                    aria-label={`Inspect ${project.name}`}
                    className="rounded-lg p-2 text-stone-500 opacity-0 transition group-hover:bg-white/5 group-hover:text-white group-hover:opacity-100"
                    onClick={() => setSelectedProjectId(project.id)}
                    type="button"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </div>

                <p className="mb-4 text-sm leading-6 text-stone-400">{project.summary}</p>

                <div className="mb-4 flex flex-wrap gap-2 text-xs text-stone-400">
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">{formatCharacterCount(stats.characters)}</span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">{project.teamSize} members</span>
                </div>

                <div className="mt-auto space-y-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#1a1c20]">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#00b4d8] to-[#0077b6]" style={{width: `${project.progress}%`}} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="rounded-lg bg-white/5 px-3 py-2 text-sm text-stone-300 hover:bg-white/10 hover:text-white"
                      onClick={() => {
                        actions.setCurrentProject(project.id);
                        actions.setCurrentView('dashboard');
                      }}
                      type="button"
                    >
                      Open project
                    </button>
                    <button
                      className="rounded-lg bg-[#00b4d8]/10 px-3 py-2 text-sm text-[#00b4d8] hover:bg-[#00b4d8]/20"
                      onClick={() => {
                        setEditingProject(project);
                        setIsFormOpen(true);
                      }}
                      type="button"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {isFormOpen ? (
        <ProjectFormModal
          initialProject={editingProject}
          onClose={() => {
            setIsFormOpen(false);
            setEditingProject(null);
          }}
          onSave={(project) => {
            actions.upsertProject(project);
            setIsFormOpen(false);
            setEditingProject(null);
          }}
        />
      ) : null}

      {selectedProject ? (
        <ProjectDetailsDrawer
          onClose={() => setSelectedProjectId(null)}
          onEdit={() => {
            setEditingProject(selectedProject);
            setIsFormOpen(true);
            setSelectedProjectId(null);
          }}
          projectId={selectedProject.id}
        />
      ) : null}
    </div>
  );
}
