import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, Filter, Plus, Folder, Image as ImageIcon, 
  Music, Video, FileText, Box, Download, MoreVertical, 
  Trash2, Share2, HardDrive, Clock, Star, LayoutGrid, List
} from 'lucide-react';

const CATEGORIES = [
  { id: 'all', label: '全部资产', icon: HardDrive },
  { id: 'images', label: '图像与概念图', icon: ImageIcon },
  { id: 'audio', label: '音频与音效', icon: Music },
  { id: 'video', label: '视频与分镜', icon: Video },
  { id: 'models', label: '3D 模型', icon: Box },
  { id: 'docs', label: '文档与设定', icon: FileText },
];

const FOLDERS = [
  { id: 1, name: '星渊编年史_S1', count: 124 },
  { id: 2, name: 'K-9 机甲设定', count: 45 },
  { id: 3, name: '深海迷航_概念', count: 89 },
  { id: 4, name: '通用音效库', count: 256 },
  { id: 5, name: '废弃草稿', count: 12 },
];

const MOCK_ASSETS = [
  { id: 1, title: 'K-9 Mech Concept_v2', type: 'image', size: '4.2 MB', date: '2026-03-15', project: '星渊编年史', url: 'https://picsum.photos/seed/mech1/400/300', isStarred: true },
  { id: 2, title: 'Main Theme BGM - Orchestral', type: 'audio', size: '12.5 MB', date: '2026-03-14', project: '星渊编年史', duration: '3:45' },
  { id: 3, title: 'Episode 1 Script_Final', type: 'document', size: '1.1 MB', date: '2026-03-12', project: '星渊编年史' },
  { id: 4, title: 'Alien Flora 01 - Bioluminescent', type: 'image', size: '3.8 MB', date: '2026-03-10', project: '深海迷航', url: 'https://picsum.photos/seed/flora1/400/300' },
  { id: 5, title: 'Hero Character Base Mesh', type: 'model', size: '45.0 MB', date: '2026-03-08', project: '星渊编年史' },
  { id: 6, title: 'Battle Scene Animatic_Rough', type: 'video', size: '128 MB', date: '2026-03-05', project: '星渊编年史', duration: '1:20' },
  { id: 7, title: 'Space Station Interior', type: 'image', size: '5.1 MB', date: '2026-03-02', project: '星渊编年史', url: 'https://picsum.photos/seed/station/400/300', isStarred: true },
  { id: 8, title: 'Laser Blaster SFX Pack', type: 'audio', size: '8.4 MB', date: '2026-03-01', project: '通用音效库', duration: '0:45' },
];

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'image': return <ImageIcon className="w-5 h-5 text-blue-400" />;
    case 'audio': return <Music className="w-5 h-5 text-emerald-400" />;
    case 'video': return <Video className="w-5 h-5 text-purple-400" />;
    case 'model': return <Box className="w-5 h-5 text-orange-400" />;
    case 'document': return <FileText className="w-5 h-5 text-slate-400" />;
    default: return <FileText className="w-5 h-5 text-slate-400" />;
  }
};

const getTypeColor = (type: string) => {
  switch (type) {
    case 'image': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'audio': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    case 'video': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'model': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    case 'document': return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
    default: return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
  }
};

export default function Assets() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">资产库 (Assets)</h1>
          <p className="text-sm text-slate-400 mt-1">管理和检索所有生成的数字资产</p>
        </div>
        <div className="flex items-center space-x-3">
          <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-lg text-sm text-white transition-colors">
            <Filter className="w-4 h-4" />
            <span>高级筛选</span>
          </button>
          <button className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg text-sm font-medium transition-all shadow-lg shadow-cyan-500/20">
            <Plus className="w-4 h-4" />
            <span>上传资产</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden gap-6">
        {/* Left Sidebar - Folders & Categories */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
          {/* Categories */}
          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-2">分类</h3>
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive 
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' 
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Folders */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 mb-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">文件夹</h3>
              <button className="text-slate-400 hover:text-cyan-400 transition-colors">
                <Plus className="w-3 h-3" />
              </button>
            </div>
            {FOLDERS.map((folder) => (
              <button
                key={folder.id}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-400 hover:bg-white/5 hover:text-slate-200 transition-colors group"
              >
                <div className="flex items-center space-x-3 truncate">
                  <Folder className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                  <span className="truncate">{folder.name}</span>
                </div>
                <span className="text-xs bg-slate-800 px-2 py-0.5 rounded-full text-slate-500 group-hover:text-slate-300">
                  {folder.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col bg-slate-900/30 border border-white/5 rounded-2xl overflow-hidden backdrop-blur-sm">
          {/* Toolbar */}
          <div className="flex items-center justify-between p-4 border-b border-white/5 bg-slate-900/50">
            <div className="relative w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="搜索资产名称、标签或项目..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950/50 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
              />
            </div>
            <div className="flex items-center space-x-2 bg-slate-950/50 rounded-lg p-1 border border-white/10">
              <button 
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-slate-800 text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-slate-800 text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Asset Grid */}
          <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
            <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}>
              {MOCK_ASSETS.map((asset, index) => (
                <motion.div
                  key={asset.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`group relative bg-slate-800/50 border border-white/10 rounded-xl overflow-hidden hover:border-cyan-500/50 transition-all hover:shadow-lg hover:shadow-cyan-500/10 ${
                    viewMode === 'list' ? 'flex items-center h-20' : 'flex flex-col'
                  }`}
                >
                  {/* Thumbnail Area */}
                  <div className={`${viewMode === 'list' ? 'w-32 h-full flex-shrink-0' : 'aspect-video w-full'} bg-slate-900 relative overflow-hidden`}>
                    {asset.type === 'image' && asset.url ? (
                      <img src={asset.url} alt={asset.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                        {getTypeIcon(asset.type)}
                      </div>
                    )}
                    
                    {/* Hover Overlay Actions */}
                    <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-3 backdrop-blur-[2px]">
                      <button className="p-2 bg-white/10 hover:bg-cyan-500 hover:text-white rounded-full text-slate-200 transition-colors" title="下载">
                        <Download className="w-4 h-4" />
                      </button>
                      <button className="p-2 bg-white/10 hover:bg-blue-500 hover:text-white rounded-full text-slate-200 transition-colors" title="分享">
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button className="p-2 bg-white/10 hover:bg-red-500 hover:text-white rounded-full text-slate-200 transition-colors" title="删除">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Duration Badge for Audio/Video */}
                    {asset.duration && (
                      <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/70 rounded text-[10px] text-white font-mono backdrop-blur-sm">
                        {asset.duration}
                      </div>
                    )}
                    
                    {/* Star Badge */}
                    {asset.isStarred && (
                      <div className="absolute top-2 right-2 text-yellow-400 drop-shadow-md">
                        <Star className="w-4 h-4 fill-current" />
                      </div>
                    )}
                  </div>

                  {/* Info Area */}
                  <div className={`p-4 flex-1 flex flex-col justify-between ${viewMode === 'list' ? 'py-2' : ''}`}>
                    <div className={`${viewMode === 'list' ? 'flex items-center justify-between' : ''}`}>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-slate-200 truncate group-hover:text-cyan-400 transition-colors" title={asset.title}>
                          {asset.title}
                        </h3>
                        <div className={`flex items-center mt-2 space-x-2 ${viewMode === 'list' ? 'mt-1' : ''}`}>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getTypeColor(asset.type)} uppercase tracking-wider font-medium`}>
                            {asset.type}
                          </span>
                          <span className="text-xs text-slate-500 truncate">{asset.project}</span>
                        </div>
                      </div>
                      
                      {viewMode === 'list' && (
                        <div className="flex items-center space-x-6 text-xs text-slate-500 ml-4">
                          <span className="w-16 text-right">{asset.size}</span>
                          <span className="w-24 text-right">{asset.date}</span>
                          <button className="p-1 hover:text-white transition-colors">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {viewMode === 'grid' && (
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5 text-xs text-slate-500">
                        <div className="flex items-center space-x-1">
                          <HardDrive className="w-3 h-3" />
                          <span>{asset.size}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{asset.date}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
