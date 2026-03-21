import {
  BookOpen,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  Library,
  Menu,
  MessageSquareText,
  Search,
  Sparkles,
  UserCircle,
  X,
} from 'lucide-react';
import {useState} from 'react';
import {VIEW_REGISTRY} from '@/app/viewRegistry';
import {useAppState} from '@/state/AppStateContext';
import type {ViewId} from '@/types/app';

const NAV_ITEMS: Array<{id: ViewId; label: string; ariaLabel: string; icon: typeof LayoutDashboard}> = [
  {id: 'dashboard', label: '工作台', ariaLabel: 'Dashboard', icon: LayoutDashboard},
  {id: 'projects', label: '项目管理', ariaLabel: 'Projects', icon: FolderKanban},
  {id: 'characters', label: '角色设定', ariaLabel: 'Characters', icon: UserCircle},
  {id: 'scripts', label: '剧本创作', ariaLabel: 'Scripts', icon: BookOpen},
  {id: 'visuals', label: '视觉生成', ariaLabel: 'Visuals', icon: ImageIcon},
  {id: 'qa', label: '知识问答', ariaLabel: 'QA', icon: MessageSquareText},
  {id: 'assets', label: '资产库', ariaLabel: 'Assets', icon: Library},
];

function AppHeader({isMobileNavigationOpen, onToggleNavigation}: {isMobileNavigationOpen: boolean; onToggleNavigation: () => void}) {
  const {state, actions} = useAppState();

  return (
    <header className="h-16 shrink-0 border-b border-white/5 bg-[#0a0a0c]/90 px-4 backdrop-blur-md lg:px-6">
      <div className="flex h-full items-center justify-between gap-4">
        <div className="flex items-center gap-4 lg:gap-8">
          <button
            aria-controls="mobile-navigation"
            aria-expanded={isMobileNavigationOpen}
            aria-label="Open navigation"
            className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-white/5 hover:text-white lg:hidden"
            onClick={onToggleNavigation}
            type="button"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 text-[#e63946]">
            <Sparkles className="h-6 w-6" />
            <span className="hidden text-lg font-bold tracking-wider text-white sm:block">
              AURA<span className="text-[#e63946]">STUDIO</span>
            </span>
          </div>
        </div>

        <label className="relative hidden max-w-2xl flex-1 md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            aria-label="Global search"
            className="w-full rounded-full border border-white/5 bg-[#1a1c20] py-2 pl-10 pr-4 text-sm text-stone-200 placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => actions.setGlobalSearch(event.target.value)}
            placeholder="搜索项目、角色、剧本或资产..."
            type="text"
            value={state.ui.globalSearch}
          />
        </label>

        <div className="flex items-center gap-2 text-sm text-stone-400">
          <div className="hidden h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] sm:block" />
          <span className="hidden sm:block">Local demo state active</span>
        </div>
      </div>
    </header>
  );
}

function AppNavigationLinks({onNavigate}: {onNavigate?: () => void}) {
  const {state, actions} = useAppState();

  return (
    <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-6 custom-scrollbar">
      {NAV_ITEMS.map((item) => {
        const isActive = state.ui.currentView === item.id;
        const Icon = item.icon;

        return (
          <button
            key={item.id}
            aria-label={item.ariaLabel}
            className={`w-full rounded-lg px-3 py-2.5 text-left transition-all duration-200 ${
              isActive
                ? 'bg-white/10 font-medium text-white shadow-[inset_2px_0_0_0_#00b4d8]'
                : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
            }`}
            onClick={() => {
              actions.setCurrentView(item.id);
              onNavigate?.();
            }}
            type="button"
          >
            <span className="flex items-center gap-3">
              <Icon className={`h-5 w-5 ${isActive ? 'text-[#00b4d8]' : ''}`} />
              <span>{item.label}</span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}

function AppSidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-white/5 bg-[#121316]/50 backdrop-blur-xl lg:flex lg:flex-col">
      <AppNavigationLinks />
    </aside>
  );
}

function MobileNavigationDialog({onClose}: {onClose: () => void}) {
  return (
    <div
      aria-label="Navigation"
      className="fixed inset-0 z-30 bg-black/70 lg:hidden"
      id="mobile-navigation"
      onClick={onClose}
      role="dialog"
    >
      <div className="flex h-full w-72 flex-col border-r border-white/10 bg-[#121316] shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-white/5 px-4 py-4">
          <div className="flex items-center gap-2 text-[#e63946]">
            <Sparkles className="h-5 w-5" />
            <span className="text-sm font-semibold tracking-[0.2em] text-white">AURASTUDIO</span>
          </div>
          <button aria-label="Close navigation" className="rounded-lg p-2 text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
            <X className="h-4 w-4" />
          </button>
        </div>
        <AppNavigationLinks onNavigate={onClose} />
      </div>
    </div>
  );
}

export default function AppShell() {
  const {state} = useAppState();
  const [isMobileNavigationOpen, setIsMobileNavigationOpen] = useState(false);
  const ActiveView = VIEW_REGISTRY[state.ui.currentView];

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0a0c] bg-grain font-sans text-stone-200">
      <div className="relative z-10 flex h-full w-full flex-col">
        <AppHeader
          isMobileNavigationOpen={isMobileNavigationOpen}
          onToggleNavigation={() => setIsMobileNavigationOpen((value) => !value)}
        />
        <div className="flex flex-1 overflow-hidden">
          <AppSidebar />
          <main className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
            <ActiveView />
          </main>
        </div>
      </div>
      {isMobileNavigationOpen ? <MobileNavigationDialog onClose={() => setIsMobileNavigationOpen(false)} /> : null}
    </div>
  );
}
