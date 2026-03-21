import {Grid, List, Plus, Search, Sparkles} from 'lucide-react';
import {useState} from 'react';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import {
  selectCharactersByProject,
  selectCurrentProject,
  selectCurrentProjectId,
  selectProjects,
} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';
import type {Character} from '@/types/app';
import CharacterDetailsDrawer from './CharacterDetailsDrawer';
import CharacterFormModal from './CharacterFormModal';

function formatUpdatedAt(value: string) {
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function roleClasses(role: string) {
  switch (role) {
    case 'Lead':
      return 'bg-[#e63946]/20 text-[#e63946]';
    case 'Antagonist':
      return 'bg-amber-500/20 text-amber-300';
    default:
      return 'bg-white/10 text-stone-300';
  }
}

function statusClasses(status: string) {
  switch (status) {
    case 'Approved':
      return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
    case 'In Review':
      return 'bg-[#00b4d8]/10 text-[#00b4d8] border-[#00b4d8]/20';
    default:
      return 'bg-white/10 text-stone-300 border-white/10';
  }
}

function matchesSearch(searchHaystack: string, ...terms: string[]) {
  return terms.every((term) => !term || searchHaystack.includes(term));
}

export default function CharactersView() {
  const {state, actions} = useAppState();
  const projects = selectProjects(state);
  const currentProject = selectCurrentProject(state);
  const currentProjectId = selectCurrentProjectId(state);
  const characters = selectCharactersByProject(state, currentProjectId);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);

  const globalSearch = state.ui.globalSearch.trim().toLowerCase();
  const localSearch = searchQuery.trim().toLowerCase();
  const defaultProjectId = currentProjectId ?? projects[0]?.id ?? '';
  const filteredCharacters = characters.filter((character) => {
    const projectName = state.entities.projects[character.projectId]?.name ?? '';
    const searchHaystack = `${character.name} ${character.role} ${character.description} ${character.tags.join(' ')} ${projectName}`.toLowerCase();
    return matchesSearch(searchHaystack, globalSearch, localSearch);
  });

  if (!currentProject) {
    return (
      <div className="mx-auto max-w-5xl pb-8">
        <EmptyState description="Select or create a project before managing characters." title="No Active Project" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <PageHeader
        actions={
          <div className="flex items-center gap-3">
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-stone-300">Current project: {currentProject.name}</div>
            <button
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-stone-200 hover:bg-white/10"
              onClick={() => actions.setCurrentView('visuals')}
              type="button"
            >
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[#00b4d8]" />Open Visuals</span>
            </button>
            <button
              aria-label="New Character"
              className="rounded-xl bg-[#00b4d8] px-5 py-2.5 font-medium text-white shadow-[0_0_15px_rgba(0,180,216,0.2)]"
              onClick={() => {
                setEditingCharacter(null);
                setIsFormOpen(true);
              }}
              type="button"
            >
              <span className="flex items-center gap-2"><Plus className="h-4 w-4" />New Character</span>
            </button>
          </div>
        }
        subtitle={`Build and refine character concepts for ${currentProject.name} without leaving the active project flow.`}
        title="Character Design"
      />

      <div className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-[#121316]/70 p-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            aria-label="Search characters"
            className="w-full rounded-xl border border-white/10 bg-[#1a1c20] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search characters"
            value={searchQuery}
          />
        </label>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <p className="hidden text-xs uppercase tracking-[0.24em] text-stone-500 sm:block">{filteredCharacters.length} shown</p>
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#1a1c20] p-1">
            <button aria-label="Grid view" className={`rounded-lg p-2 ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-stone-500'}`} onClick={() => setViewMode('grid')} type="button">
              <Grid className="h-4 w-4" />
            </button>
            <button aria-label="List view" className={`rounded-lg p-2 ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-stone-500'}`} onClick={() => setViewMode('list')} type="button">
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <button
            className="flex aspect-[3/4] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#121316]/60 p-6 text-stone-400 transition hover:border-[#00b4d8]/40 hover:bg-[#00b4d8]/5 hover:text-white"
            onClick={() => {
              setEditingCharacter(null);
              setIsFormOpen(true);
            }}
            type="button"
          >
            <div className="mb-4 rounded-full bg-[#1a1c20] p-4">
              <Plus className="h-6 w-6 text-[#00b4d8]" />
            </div>
            <p className="text-base font-medium">Create from scratch</p>
            <p className="mt-2 text-center text-sm text-stone-500">Capture the role, look, and style notes for the next concept pass.</p>
          </button>

          {filteredCharacters.map((character) => (
            <article key={character.id} className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/10 bg-[#121316]">
              <img alt={character.name} className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-100" src={character.image} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/45 to-transparent" />
              <div className="absolute left-4 right-4 top-4 flex items-start justify-between gap-3">
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusClasses(character.status)}`}>{character.status}</span>
                <button
                  aria-label={`Open ${character.name}`}
                  className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-stone-200 backdrop-blur hover:bg-black/50"
                  onClick={() => setSelectedCharacter(character)}
                  type="button"
                >
                  Details
                </button>
              </div>
              <div className="absolute inset-x-0 bottom-0 space-y-3 p-4">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-1 text-[11px] font-medium ${roleClasses(character.role)}`}>{character.role}</span>
                    <span className="text-[11px] text-stone-400">{currentProject.name}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-white">{character.name}</h2>
                  <p className="mt-2 line-clamp-2 text-sm text-stone-300">{character.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {character.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-white/10 bg-black/30 px-2 py-1 text-[11px] text-stone-300">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-stone-400">
                  <span>Updated {formatUpdatedAt(character.updatedAt)}</span>
                  <span>v{character.versionCount}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <button
            className="flex w-full items-center gap-4 rounded-2xl border border-dashed border-white/10 bg-[#121316]/60 p-4 text-left text-stone-400 transition hover:border-[#00b4d8]/40 hover:bg-[#00b4d8]/5 hover:text-white"
            onClick={() => {
              setEditingCharacter(null);
              setIsFormOpen(true);
            }}
            type="button"
          >
            <div className="rounded-xl bg-[#1a1c20] p-3">
              <Plus className="h-5 w-5 text-[#00b4d8]" />
            </div>
            <div>
              <p className="font-medium">Create from scratch</p>
              <p className="mt-1 text-sm text-stone-500">Keep concept work moving without leaving the shared prototype state.</p>
            </div>
          </button>

          {filteredCharacters.map((character) => (
            <article key={character.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#121316] p-4 md:flex-row md:items-center">
              <img alt={character.name} className="h-28 w-full rounded-xl object-cover md:w-24" src={character.image} />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-white">{character.name}</h2>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-medium ${roleClasses(character.role)}`}>{character.role}</span>
                  <span className={`rounded-full border px-2 py-1 text-[11px] font-medium ${statusClasses(character.status)}`}>{character.status}</span>
                </div>
                <p className="mt-2 text-sm text-stone-400">{character.description}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {character.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-stone-300">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 md:flex-col md:items-end">
                <p className="text-xs text-stone-500">{formatUpdatedAt(character.updatedAt)}</p>
                <button
                  aria-label={`Open ${character.name}`}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-stone-200 hover:bg-white/10"
                  onClick={() => setSelectedCharacter(character)}
                  type="button"
                >
                  Details
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {isFormOpen ? (
        <CharacterFormModal
          defaultProjectId={defaultProjectId}
          initialCharacter={editingCharacter}
          onClose={() => {
            setIsFormOpen(false);
            setEditingCharacter(null);
          }}
          onSave={(character) => {
            actions.upsertCharacter(character);
            actions.setCurrentProject(character.projectId);
            setIsFormOpen(false);
            setEditingCharacter(null);
          }}
          projectOptions={projects}
        />
      ) : null}

      {selectedCharacter ? (
        <CharacterDetailsDrawer
          character={selectedCharacter}
          onClose={() => setSelectedCharacter(null)}
          onDelete={() => {
            actions.deleteCharacter(selectedCharacter.id);
            setSelectedCharacter(null);
          }}
          onEdit={() => {
            setEditingCharacter(selectedCharacter);
            setIsFormOpen(true);
            setSelectedCharacter(null);
          }}
          projectName={state.entities.projects[selectedCharacter.projectId]?.name ?? 'Unassigned project'}
        />
      ) : null}
    </div>
  );
}
