import type {ComponentType} from 'react';
import DashboardView from '@/features/dashboard/DashboardView';
import ProjectsView from '@/features/projects/ProjectManagementView';
import CharactersView from '@/features/characters/CharactersView';
import ScriptsView from '@/features/scripts/ScriptsView';
import VisualsView from '@/features/visuals/VisualGenerationView';
import KnowledgeQAView from '@/features/qa/KnowledgeQAView';
import AssetsView from '@/features/assets/AssetsView';
import type {ViewId} from '@/types/app';

export const VIEW_REGISTRY: Record<ViewId, ComponentType> = {
  dashboard: DashboardView,
  projects: ProjectsView,
  characters: CharactersView,
  scripts: ScriptsView,
  visuals: VisualsView,
  qa: KnowledgeQAView,
  assets: AssetsView,
};