import {Box, FileText, LayoutGrid, HardDrive, Image as ImageIcon, List, Music, Plus, Search, Star, Trash2, Video} from 'lucide-react';
import {useMemo, useState} from 'react';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import {selectAssetsByProject, selectCurrentProject} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';
import type {Asset, AssetType} from '@/types/app';

type AssetCategory = 'all' | AssetType;
type ViewMode = 'grid' | 'list';

const CATEGORY_OPTIONS: Array<{id: AssetCategory; label: string; icon: typeof HardDrive}> = [
  {id: 'all', label: 'All Assets', icon: HardDrive},
  {id: 'image', label: 'Images', icon: ImageIcon},
  {id: 'audio', label: 'Audio', icon: Music},
  {id: 'video', label: 'Video', icon: Video},
  {id: 'model', label: 'Models', icon: Box},
  {id: 'document', label: 'Documents', icon: FileText},
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'asset';
}

function buildDefaultAssetUrl(type: AssetType, title: string) {
  const slug = slugify(title);

  if (type === 'image') {
    return `https://picsum.photos/seed/${slug}/960/720`;
  }

  return `https://example.com/assets/${slug}`;
}

function createAsset(projectId: string, values: {title: string; type: AssetType; url: string; tags: string[];}): Asset {
  const timestamp = new Date().toISOString();

  return {
    id: `asset-${slugify(values.title)}-${Date.now()}`,
    projectId,
    title: values.title.trim(),
    type: values.type,
    source: 'upload',
    url: values.url.trim() || buildDefaultAssetUrl(values.type, values.title),
    tags: values.tags,
    isStarred: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getTypeIcon(type: AssetType) {
  switch (type) {
    case 'image':
      return <ImageIcon className="h-5 w-5 text-[#00b4d8]" />;
    case 'audio':
      return <Music className="h-5 w-5 text-emerald-400" />;
    case 'video':
      return <Video className="h-5 w-5 text-amber-400" />;
    case 'model':
      return <Box className="h-5 w-5 text-orange-400" />;
    case 'document':
    default:
      return <FileText className="h-5 w-5 text-stone-300" />;
  }
}

function AssetFormModal({onClose, onSave}: {onClose: () => void; onSave: (values: {title: string; type: AssetType; url: string; tags: string[];}) => void;}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<AssetType>('image');
  const [url, setUrl] = useState('');
  const [tags, setTags] = useState('');
  const isDisabled = !title.trim();

  return (
    <div aria-label="New Asset" className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121316] p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">New Asset</h2>
            <p className="mt-1 text-sm text-stone-400">Add a project-linked asset record to the shared library.</p>
          </div>
          <button aria-label="Close asset form" className="rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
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
              title: title.trim(),
              type,
              url,
              tags: tags
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
            });
          }}
        >
          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Asset Title</span>
            <input
              aria-label="Asset Title"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Asset Type</span>
            <select
              aria-label="Asset Type"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setType(event.target.value as AssetType)}
              value={type}
            >
              <option value="image">image</option>
              <option value="audio">audio</option>
              <option value="video">video</option>
              <option value="model">model</option>
              <option value="document">document</option>
            </select>
          </label>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Asset URL</span>
            <input
              aria-label="Asset URL"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setUrl(event.target.value)}
              placeholder="Optional. Leave blank to generate a local demo URL."
              value={url}
            />
          </label>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Asset Tags</span>
            <input
              aria-label="Asset Tags"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setTags(event.target.value)}
              placeholder="Comma-separated tags"
              value={tags}
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5" onClick={onClose} type="button">
              Cancel
            </button>
            <button aria-label="Save Asset" className="rounded-xl bg-[#00b4d8] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={isDisabled} type="submit">
              Save Asset
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AssetCard({
  asset,
  onDelete,
  onToggleFavorite,
  viewMode,
}: {
  asset: Asset;
  onDelete: () => void;
  onToggleFavorite: () => void;
  viewMode: ViewMode;
}) {
  const isImage = asset.type === 'image';

  return (
    <article className={`rounded-2xl border border-white/10 bg-[#121316] transition hover:border-[#00b4d8]/30 ${viewMode === 'list' ? 'flex overflow-hidden' : 'overflow-hidden'}`}>
      <div className={`${viewMode === 'list' ? 'h-32 w-40 shrink-0' : 'aspect-video w-full'} flex items-center justify-center border-b border-white/5 bg-[#1a1c20] ${viewMode === 'list' ? 'border-b-0 border-r' : ''}`}>
        {isImage ? (
          <img alt={asset.title} className="h-full w-full object-cover" src={asset.url} />
        ) : (
          <div className="flex h-full w-full items-center justify-center">{getTypeIcon(asset.type)}</div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-medium text-white">{asset.title}</h2>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-stone-500">{asset.type} ¡¤ {asset.source}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              aria-label={`${asset.isStarred ? 'Unfavorite' : 'Favorite'} asset ${asset.title}`}
              className={`rounded-lg p-2 ${asset.isStarred ? 'text-amber-400' : 'text-stone-500 hover:text-white'}`}
              onClick={onToggleFavorite}
              type="button"
            >
              <Star className={`h-4 w-4 ${asset.isStarred ? 'fill-current' : ''}`} />
            </button>
            <button aria-label={`Delete asset ${asset.title}`} className="rounded-lg p-2 text-stone-500 hover:text-red-400" onClick={onDelete} type="button">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {asset.tags.length === 0 ? <span className="text-xs text-stone-500">No tags</span> : null}
          {asset.tags.map((tag) => (
            <span key={tag} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-stone-300">
              {tag}
            </span>
          ))}
        </div>

        <div className={`mt-auto pt-4 text-xs text-stone-500 ${viewMode === 'list' ? 'flex items-center justify-between' : 'space-y-1'}`}>
          <span>Created {formatTimestamp(asset.createdAt)}</span>
          <span>Updated {formatTimestamp(asset.updatedAt)}</span>
        </div>
      </div>
    </article>
  );
}

export default function Assets() {
  const {state, actions} = useAppState();
  const currentProject = selectCurrentProject(state);
  const assets = selectAssetsByProject(state, currentProject?.id ?? null);
  const [activeCategory, setActiveCategory] = useState<AssetCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isFormOpen, setIsFormOpen] = useState(false);

  const filteredAssets = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return assets.filter((asset) => {
      const matchesCategory = activeCategory === 'all' ? true : asset.type === activeCategory;
      const searchHaystack = `${asset.title} ${asset.type} ${asset.source} ${asset.tags.join(' ')}`.toLowerCase();
      const matchesSearch = normalizedQuery ? searchHaystack.includes(normalizedQuery) : true;
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, assets, searchQuery]);

  if (!currentProject) {
    return (
      <div className="mx-auto max-w-5xl pb-8">
        <EmptyState description="Select or create a project before managing assets." title="No Active Project" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 pb-8">
      <PageHeader
        actions={
          <button aria-label="New Asset" className="rounded-xl bg-[#00b4d8] px-5 py-2.5 font-medium text-white" onClick={() => setIsFormOpen(true)} type="button">
            <span className="flex items-center gap-2"><Plus className="h-4 w-4" />New Asset</span>
          </button>
        }
        subtitle={`Manage uploaded and visual-derived assets for ${currentProject.name} from shared local state.`}
        title="Assets"
      />

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
          <div className="mb-4 text-sm uppercase tracking-[0.24em] text-[#00b4d8]">Categories</div>
          <div className="space-y-2">
            {CATEGORY_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isActive = activeCategory === option.id;

              return (
                <button
                  key={option.id}
                  aria-label={`Filter ${option.id}`}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                    isActive ? 'border-[#00b4d8]/30 bg-[#00b4d8]/10 text-white' : 'border-white/5 bg-[#1a1c20] text-stone-400 hover:border-white/10 hover:text-white'
                  }`}
                  onClick={() => setActiveCategory(option.id)}
                  type="button"
                >
                  <Icon className="h-4 w-4" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="space-y-4">
          <section className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-[#121316]/70 p-4 lg:flex-row lg:items-center lg:justify-between">
            <label className="relative block w-full lg:max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                aria-label="Asset Search"
                className="w-full rounded-xl border border-white/10 bg-[#1a1c20] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search title, type, source, or tags"
                type="text"
                value={searchQuery}
              />
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#1a1c20] p-1">
              <button aria-label="Grid view" className={`rounded-lg p-2 ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-stone-500'}`} onClick={() => setViewMode('grid')} type="button">
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button aria-label="List view" className={`rounded-lg p-2 ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-stone-500'}`} onClick={() => setViewMode('list')} type="button">
                <List className="h-4 w-4" />
              </button>
            </div>
          </section>

          <section aria-label="Asset Results" className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
            {filteredAssets.length === 0 ? (
              <EmptyState
                action={
                  assets.length === 0 ? (
                    <button aria-label="Create Asset" className="rounded-xl bg-[#00b4d8] px-4 py-2 text-sm font-medium text-white" onClick={() => setIsFormOpen(true)} type="button">
                      Create Asset
                    </button>
                  ) : undefined
                }
                description={assets.length === 0 ? 'Add the first asset or save a visual into the library.' : 'Adjust the filters to find matching assets.'}
                title={assets.length === 0 ? 'No Assets Yet' : 'No Matching Assets'}
              />
            ) : (
              <div className={viewMode === 'grid' ? 'grid gap-4 md:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
                {filteredAssets.map((asset) => (
                  <AssetCard
                    key={asset.id}
                    asset={asset}
                    onDelete={() => {
                      const timestamp = new Date().toISOString();
                      for (const visual of Object.values(state.entities.visuals)) {
                        if (visual.assetId === asset.id) {
                          actions.upsertVisual({...visual, assetId: null, updatedAt: timestamp});
                        }
                      }
                      actions.deleteAsset(asset.id);
                    }}
                    onToggleFavorite={() => {
                      actions.upsertAsset({...asset, isStarred: !asset.isStarred, updatedAt: new Date().toISOString()});
                    }}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {isFormOpen ? (
        <AssetFormModal
          onClose={() => setIsFormOpen(false)}
          onSave={(values) => {
            const nextAsset = createAsset(currentProject.id, values);
            actions.upsertAsset(nextAsset);
            setIsFormOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
