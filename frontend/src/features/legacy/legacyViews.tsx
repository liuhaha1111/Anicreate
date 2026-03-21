/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  LayoutDashboard, FolderKanban, UserCircle, BookOpen, Image as ImageIcon,
  MessageSquareText, Library, Search, Bell, Plus, Play,
  Wand2, FileText, Sparkles, Clock, ChevronRight,
  Loader2, CheckCircle2, Send, Zap, Menu,
  Filter, Grid, List, MoreVertical, Users, Calendar, Tag,
  Save, Download, ListTree, PenTool, LayoutTemplate, MessageSquare, AlignLeft, Type, Undo, Redo, ImagePlus, Settings2,
  UploadCloud, Maximize2, Layers, SlidersHorizontal, RefreshCw, Share2, Focus, Palette, Trash2, Copy, History,
  Paperclip, Bot, ThumbsUp, ThumbsDown, Link, ExternalLink
} from 'lucide-react';
import Assets from '@/components/Assets';

// Mock Data
const RECENT_PROJECTS = [
  { id: 1, name: '《星渊编年史》', role: '编剧/美术', progress: 65, lastUpdated: '2小时前', image: 'https://picsum.photos/seed/scifi/400/225' },
  { id: 2, name: '《云端之城》', role: '导演助理', progress: 30, lastUpdated: '昨天', image: 'https://picsum.photos/seed/fantasy/400/225' },
];

const RECENT_ASSETS = [
  { id: 1, type: 'character', name: '主角：艾林', project: '星渊编年史', image: 'https://picsum.photos/seed/char1/200/300' },
  { id: 2, type: 'scene', name: '废弃星港概念图', project: '星渊编年史', image: 'https://picsum.photos/seed/scene1/300/200' },
  { id: 3, type: 'script', name: '第一集大纲 v2', project: '云端之城', image: null },
];

const ACTIVE_TASKS = [
  { id: 1, name: '生成“艾林”战斗形态三视图', status: 'processing', progress: 78 },
  { id: 2, name: '《云端之城》第二幕剧本润色', status: 'queued', progress: 0 },
  { id: 3, name: '场景“星港”光影渲染', status: 'completed', progress: 100 },
];

const ALL_PROJECTS = [
  { id: 1, name: '《星渊编年史》', role: '编剧/美术', progress: 65, lastUpdated: '2小时前', image: 'https://picsum.photos/seed/scifi/400/225', status: '制作中', type: '3D 科幻', assets: { chars: 12, scenes: 45, scripts: 8 }, team: 5 },
  { id: 2, name: '《云端之城》', role: '导演助理', progress: 30, lastUpdated: '昨天', image: 'https://picsum.photos/seed/fantasy/400/225', status: '前期策划', type: '2D 奇幻', assets: { chars: 4, scenes: 12, scripts: 3 }, team: 3 },
  { id: 3, name: '《深海迷航》', role: '概念设计', progress: 15, lastUpdated: '3天前', image: 'https://picsum.photos/seed/ocean/400/225', status: '概念设定', type: '3D 冒险', assets: { chars: 2, scenes: 8, scripts: 1 }, team: 2 },
  { id: 4, name: '《机甲战纪》', role: '编剧', progress: 100, lastUpdated: '上周', image: 'https://picsum.photos/seed/mecha/400/225', status: '已归档', type: '2D 热血', assets: { chars: 24, scenes: 80, scripts: 12 }, team: 8 },
];

const MOCK_CHARACTERS = [
  { id: 1, name: '艾林 (Aelin)', project: '《星渊编年史》', role: '主角', status: '已定稿', image: 'https://picsum.photos/seed/char1/300/400', tags: ['人类', '机械师', '3D资产'], updateTime: '2小时前', versions: 5 },
  { id: 2, name: 'K-9 战术机甲', project: '《星渊编年史》', role: '重要道具', status: '迭代中', image: 'https://picsum.photos/seed/mecha1/300/400', tags: ['机甲', '重型武装'], updateTime: '昨天', versions: 12 },
  { id: 3, name: '塞拉 (Seraph)', project: '《云端之城》', role: '反派', status: '概念设计', image: 'https://picsum.photos/seed/char2/300/400', tags: ['精灵', '法师', '2D原画'], updateTime: '3天前', versions: 2 },
  { id: 4, name: '流浪商人', project: '《深海迷航》', role: 'NPC', status: '草图', image: 'https://picsum.photos/seed/char3/300/400', tags: ['深海种族', '神秘'], updateTime: '上周', versions: 1 },
  { id: 5, name: '指挥官 诺亚', project: '《星渊编年史》', role: '配角', status: '已定稿', image: 'https://picsum.photos/seed/char4/300/400', tags: ['人类', '军方'], updateTime: '1周前', versions: 3 },
];

const Header = () => {
  return (
    <header className="h-16 flex items-center justify-between px-4 lg:px-6 border-b border-white/5 bg-[#0a0a0c]/90 backdrop-blur-md z-30 shrink-0">
      <div className="flex items-center gap-4 lg:gap-8 w-auto lg:w-64 shrink-0">
        <button className="lg:hidden p-2 text-stone-400 hover:text-white transition-colors rounded-lg hover:bg-white/5">
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-[#e63946]">
          <Sparkles className="w-6 h-6" />
          <span className="font-bold text-lg tracking-wider text-white hidden sm:block">AURA<span className="text-[#e63946]">STUDIO</span></span>
        </div>
      </div>
      
      <div className="flex-1 max-w-2xl px-4 hidden md:block">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500 group-focus-within:text-[#00b4d8] transition-colors" />
          <input 
            type="text" 
            placeholder="搜索项目、角色、剧本或资产..." 
            className="w-full bg-[#1a1c20] border border-white/5 rounded-full pl-10 pr-4 py-2 text-sm text-stone-200 focus:outline-none focus:border-[#00b4d8]/50 focus:bg-[#1a1c20] transition-all placeholder:text-stone-600"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-stone-500 bg-white/5 rounded border border-white/10">⌘</kbd>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-stone-500 bg-white/5 rounded border border-white/10">K</kbd>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-2 lg:gap-4 shrink-0">
        <button className="md:hidden p-2 text-stone-400 hover:text-white transition-colors rounded-full hover:bg-white/5">
          <Search className="w-5 h-5" />
        </button>
        <button className="relative p-2 text-stone-400 hover:text-white transition-colors rounded-full hover:bg-white/5">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#e63946] rounded-full border-2 border-[#0a0a0c]"></span>
        </button>
        <div className="w-px h-6 bg-white/10 mx-1 lg:mx-2"></div>
        <button className="flex items-center gap-2 hover:bg-white/5 p-1 pr-3 rounded-full transition-colors border border-transparent hover:border-white/5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#e63946] to-[#00b4d8] p-[1px]">
            <div className="w-full h-full rounded-full bg-[#121316] flex items-center justify-center overflow-hidden">
              <img src="https://picsum.photos/seed/avatar/100/100" alt="User" className="w-full h-full object-cover" />
            </div>
          </div>
          <span className="text-sm font-medium text-stone-200 hidden sm:block">Director_Lin</span>
        </button>
      </div>
    </header>
  );
};

const Sidebar = ({ currentView, setCurrentView }: { currentView: string, setCurrentView: (v: string) => void }) => {
  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: '工作台' },
    { id: 'projects', icon: FolderKanban, label: '项目管理' },
    { id: 'characters', icon: UserCircle, label: '角色设定' },
    { id: 'scripts', icon: BookOpen, label: '剧本创作' },
    { id: 'visuals', icon: ImageIcon, label: '视觉生成' },
    { id: 'qa', icon: MessageSquareText, label: '知识问答' },
    { id: 'assets', icon: Library, label: '资产库' },
  ];

  return (
    <aside className="w-64 border-r border-white/5 bg-[#121316]/50 backdrop-blur-xl flex-col z-20 shrink-0 hidden lg:flex">
      <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                isActive 
                  ? 'bg-white/10 text-white font-medium shadow-[inset_2px_0_0_0_#00b4d8]' 
                  : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? 'text-[#00b4d8]' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/5">
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
          <span>引擎运行中 · 延迟 24ms</span>
        </div>
      </div>
    </aside>
  );
};

const HeroSection = () => {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#121316]">
      {/* Abstract Background Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#00b4d8]/10 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#e63946]/10 rounded-full blur-[100px] translate-y-1/3 -translate-x-1/4 pointer-events-none"></div>
      
      <div className="relative p-6 lg:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-4 max-w-2xl">
          <h1 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">
            欢迎回来，<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00b4d8] to-[#e63946]">林导</span>
          </h1>
          <p className="text-stone-400 text-base lg:text-lg leading-relaxed">
            多模态智能创作引擎已就绪。今天想探索哪个宇宙？
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button className="flex items-center gap-2 px-6 py-3 bg-[#e63946] hover:bg-[#f04754] text-white rounded-xl font-medium transition-all shadow-[0_0_20px_rgba(230,57,70,0.3)] hover:shadow-[0_0_25px_rgba(230,57,70,0.5)] hover:-translate-y-0.5">
              <Plus className="w-5 h-5" />
              新建创作项目
            </button>
            <button className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-stone-200 rounded-xl font-medium transition-all hover:-translate-y-0.5">
              <Play className="w-5 h-5 text-[#00b4d8]" />
              继续《星渊编年史》
            </button>
          </div>
        </div>
        
        <div className="hidden lg:flex items-center justify-center w-48 h-32 glass-panel rounded-xl border border-white/10 relative overflow-hidden group cursor-pointer shrink-0">
           <img src="https://picsum.photos/seed/scifi/400/225" alt="Current Project" className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity duration-500" />
           <div className="absolute inset-0 bg-gradient-to-t from-[#121316] to-transparent"></div>
           <div className="relative z-10 text-center">
             <p className="text-[10px] text-[#00b4d8] font-mono mb-1 tracking-wider">CURRENT ACTIVE</p>
             <p className="text-sm font-medium text-white">星渊编年史</p>
           </div>
        </div>
      </div>
    </div>
  );
};

const CapabilitiesSection = () => {
  const capabilities = [
    { icon: UserCircle, title: '角色设定生成', desc: '基于提示词快速构建角色小传与三视图', color: 'from-blue-500/20 to-cyan-500/20', iconColor: 'text-cyan-400' },
    { icon: FileText, title: '剧本梗概推演', desc: 'AI辅助大纲扩写、对白润色与分镜脚本提取', color: 'from-purple-500/20 to-pink-500/20', iconColor: 'text-purple-400' },
    { icon: Wand2, title: '场景概念草图', desc: '跨模态生成，将文字描述转化为视觉气氛图', color: 'from-orange-500/20 to-red-500/20', iconColor: 'text-orange-400' },
    { icon: MessageSquareText, title: '产业知识问答', desc: '检索增强，解答动画制作管线与专业术语', color: 'from-emerald-500/20 to-teal-500/20', iconColor: 'text-emerald-400' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {capabilities.map((cap, idx) => (
        <div key={idx} className="glass-panel p-5 rounded-xl hover:bg-white/[0.08] transition-all cursor-pointer group border border-white/5 hover:border-white/10 relative overflow-hidden">
          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl ${cap.color} rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
          <div className="relative z-10">
            <div className={`w-10 h-10 rounded-lg bg-[#1a1c20] border border-white/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
              <cap.icon className={`w-5 h-5 ${cap.iconColor}`} />
            </div>
            <h3 className="text-base font-medium text-white mb-2">{cap.title}</h3>
            <p className="text-sm text-stone-400 leading-relaxed">{cap.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

const RecentProjects = () => {
  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-medium text-white flex items-center gap-2">
          <FolderKanban className="w-5 h-5 text-stone-400" />
          最近项目
        </h2>
        <button className="text-sm text-stone-400 hover:text-white flex items-center gap-1 transition-colors">
          查看全部 <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {RECENT_PROJECTS.map((project) => (
          <div key={project.id} className="group glass-panel rounded-xl overflow-hidden border border-white/5 hover:border-white/20 transition-all cursor-pointer flex flex-col">
            <div className="h-32 relative overflow-hidden">
              <img src={project.image} alt={project.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121316] to-transparent opacity-80"></div>
              <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 backdrop-blur-md rounded text-[10px] font-medium text-stone-300 border border-white/10">
                {project.role}
              </div>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between bg-[#121316]">
              <div>
                <h3 className="text-base font-medium text-white mb-1 group-hover:text-[#00b4d8] transition-colors">{project.name}</h3>
                <div className="flex items-center gap-2 text-xs text-stone-500 mb-4">
                  <Clock className="w-3 h-3" />
                  更新于 {project.lastUpdated}
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-stone-400">整体进度</span>
                  <span className="text-stone-200 font-mono">{project.progress}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#1a1c20] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-[#00b4d8] to-[#0077b6] rounded-full"
                    style={{ width: `${project.progress}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        ))}
        
        {/* Empty State / Create New Card */}
        <div className="glass-panel rounded-xl border border-dashed border-white/10 hover:border-white/30 transition-all cursor-pointer flex flex-col items-center justify-center p-6 min-h-[220px] text-stone-500 hover:text-stone-300 hover:bg-white/[0.02]">
          <div className="w-12 h-12 rounded-full bg-[#1a1c20] flex items-center justify-center mb-3">
            <Plus className="w-6 h-6" />
          </div>
          <p className="font-medium">创建新项目</p>
          <p className="text-xs mt-1 text-center">开启一段新的动画旅程</p>
        </div>
      </div>
    </section>
  );
};

const RecentAssets = () => {
  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-medium text-white flex items-center gap-2">
          <Library className="w-5 h-5 text-stone-400" />
          最近创作资产
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {RECENT_ASSETS.map((asset) => (
          <div key={asset.id} className="group relative rounded-xl overflow-hidden border border-white/5 bg-[#1a1c20] aspect-[4/5] cursor-pointer">
            {asset.image ? (
              <>
                <img src={asset.image} alt={asset.name} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/40 to-transparent opacity-80"></div>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1a1c20] to-[#121316]">
                <FileText className="w-12 h-12 text-stone-600" />
              </div>
            )}
            
            <div className="absolute bottom-0 left-0 right-0 p-3">
              <div className="text-[10px] font-medium text-[#00b4d8] mb-1 uppercase tracking-wider">
                {asset.type === 'character' ? '角色设定' : asset.type === 'scene' ? '场景概念' : '剧本大纲'}
              </div>
              <h3 className="text-sm font-medium text-white truncate">{asset.name}</h3>
              <p className="text-xs text-stone-500 truncate mt-0.5">{asset.project}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const QuickQA = () => {
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-5 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-40 h-40 bg-[#00b4d8]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
      
      <h2 className="text-base font-medium text-white flex items-center gap-2 mb-4 relative z-10">
        <Zap className="w-4 h-4 text-[#00b4d8]" />
        动画知识问答
      </h2>
      
      <div className="relative z-10 mb-4">
        <textarea 
          rows={3}
          placeholder="例如：标准日式动画一集的原画数量大概是多少？"
          className="w-full bg-[#121316] border border-white/10 rounded-lg p-3 text-sm text-stone-200 focus:outline-none focus:border-[#00b4d8]/50 focus:ring-1 focus:ring-[#00b4d8]/50 transition-all resize-none placeholder:text-stone-600"
        ></textarea>
        <button className="absolute bottom-3 right-3 p-1.5 bg-[#00b4d8] hover:bg-[#0096b4] text-white rounded-md transition-colors shadow-lg shadow-[#00b4d8]/20">
          <Send className="w-4 h-4" />
        </button>
      </div>
      
      <div className="relative z-10">
        <p className="text-xs text-stone-500 mb-2">推荐主题</p>
        <div className="flex flex-wrap gap-2">
          {['分镜术语', '渲染管线', '角色绑定规范', '剧本格式'].map((tag, idx) => (
            <span key={idx} className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-xs text-stone-300 cursor-pointer transition-colors">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

const TaskQueue = () => {
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-medium text-white flex items-center gap-2">
          <Loader2 className="w-4 h-4 text-stone-400" />
          生成任务
        </h2>
        <span className="px-2 py-0.5 bg-white/5 rounded text-[10px] text-stone-400 border border-white/5">3 个进行中</span>
      </div>
      
      <div className="space-y-3">
        {ACTIVE_TASKS.map((task) => (
          <div key={task.id} className="p-3 bg-[#121316] rounded-lg border border-white/5">
            <div className="flex items-start justify-between mb-2">
              <p className="text-sm text-stone-200 font-medium truncate pr-4">{task.name}</p>
              {task.status === 'processing' && <Loader2 className="w-4 h-4 text-[#00b4d8] animate-spin shrink-0" />}
              {task.status === 'queued' && <Clock className="w-4 h-4 text-stone-500 shrink-0" />}
              {task.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
            </div>
            
            {task.status === 'processing' && (
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1 bg-[#1a1c20] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#00b4d8] rounded-full relative"
                    style={{ width: `${task.progress}%` }}
                  >
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[#00b4d8]">{task.progress}%</span>
              </div>
            )}
            
            {task.status === 'queued' && (
              <p className="text-[10px] text-stone-500">排队中...</p>
            )}
            
            {task.status === 'completed' && (
              <p className="text-[10px] text-emerald-500">已完成，点击查看</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

const TipsWidget = () => {
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-5 bg-gradient-to-br from-[#121316] to-[#1a1c20]">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-[#00b4d8]/10 rounded-lg text-[#00b4d8] shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-medium text-white mb-1">创作小贴士</h3>
          <p className="text-xs text-stone-400 leading-relaxed">
            在“剧本创作”中，尝试使用 <span className="text-stone-200 bg-white/10 px-1 rounded">/image</span> 指令，AI 会自动根据当前段落生成对应分镜草图。
          </p>
        </div>
      </div>
    </section>
  );
};

const CharacterDesignView = () => {
  const [activeProject, setActiveProject] = useState('全部项目');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  const projects = ['全部项目', '《星渊编年史》', '《云端之城》', '《深海迷航》'];
  
  const filteredCharacters = MOCK_CHARACTERS.filter(c => {
    const matchesProject = activeProject === '全部项目' || c.project === activeProject;
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesProject && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8 h-full flex flex-col transition-opacity duration-300">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">角色设定</h1>
          <p className="text-sm text-stone-400 mt-1">管理与生成您的角色资产、三视图及背景设定</p>
        </div>
        <button className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#00b4d8] hover:bg-[#0096b4] text-white rounded-xl font-medium transition-all shadow-[0_0_15px_rgba(0,180,216,0.2)] hover:shadow-[0_0_20px_rgba(0,180,216,0.4)] hover:-translate-y-0.5">
          <Wand2 className="w-5 h-5" />
          AI 生成角色
        </button>
      </div>

      {/* Project Tabs */}
      <div className="flex items-center gap-6 border-b border-white/5 mt-4 overflow-x-auto custom-scrollbar">
        {projects.map(project => (
          <button
            key={project}
            onClick={() => setActiveProject(project)}
            className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap ${
              activeProject === project ? 'text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            {project}
            {activeProject === project && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00b4d8] shadow-[0_0_8px_rgba(0,180,216,0.5)]"></div>
            )}
          </button>
        ))}
      </div>

      {/* Filters & Tools */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 glass-panel p-3 rounded-xl border border-white/5">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative group flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500 group-focus-within:text-[#00b4d8] transition-colors" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索角色名称或标签..." 
              className="w-full bg-[#1a1c20] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-sm text-stone-200 focus:outline-none focus:border-[#00b4d8]/50 transition-all placeholder:text-stone-600"
            />
          </div>
          <button className="p-2 bg-[#1a1c20] border border-white/5 rounded-lg text-stone-400 hover:text-white hover:border-white/10 transition-all flex items-center gap-2 shrink-0">
            <Filter className="w-4 h-4" />
            <span className="text-sm hidden sm:inline-block">筛选</span>
          </button>
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <div className="text-xs text-stone-500 hidden sm:block">
            共 {filteredCharacters.length} 个角色
          </div>
          <div className="w-px h-4 bg-white/10 hidden sm:block"></div>
          <div className="flex items-center bg-[#1a1c20] rounded-lg p-1 border border-white/5">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white/10 text-white shadow-sm' : 'text-stone-500 hover:text-stone-300'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white/10 text-white shadow-sm' : 'text-stone-500 hover:text-stone-300'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Character Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6">
          {/* Create New Card */}
          <div className="glass-panel rounded-xl border border-dashed border-white/10 hover:border-[#00b4d8]/50 transition-all cursor-pointer flex flex-col items-center justify-center p-6 text-stone-500 hover:text-stone-300 hover:bg-[#00b4d8]/5 group aspect-[3/4]">
            <div className="w-12 h-12 rounded-full bg-[#1a1c20] group-hover:bg-[#00b4d8]/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-all duration-300">
              <Plus className="w-6 h-6 group-hover:text-[#00b4d8] transition-colors" />
            </div>
            <div className="text-center">
              <p className="font-medium text-base group-hover:text-white transition-colors">新建角色</p>
              <p className="text-xs mt-1">手动创建或AI生成</p>
            </div>
          </div>

          {/* Character Cards */}
          {filteredCharacters.map((char) => (
            <div key={char.id} className="group glass-panel rounded-xl overflow-hidden border border-white/5 hover:border-white/20 transition-all cursor-pointer flex flex-col aspect-[3/4] relative">
              <img src={char.image} alt={char.name} className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/40 to-transparent opacity-90 group-hover:opacity-80 transition-opacity"></div>
              
              {/* Top Badges */}
              <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
                <span className={`px-2 py-1 backdrop-blur-md rounded text-[10px] font-medium border border-white/10 ${
                  char.status === '已定稿' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 
                  char.status === '迭代中' ? 'bg-[#00b4d8]/20 text-[#00b4d8] border-[#00b4d8]/30' : 
                  'bg-stone-500/20 text-stone-300'
                }`}>
                  {char.status}
                </span>
                <button className="p-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-lg text-stone-300 opacity-0 group-hover:opacity-100 transition-all border border-white/10">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
              
              {/* Bottom Content */}
              <div className="absolute bottom-0 left-0 right-0 p-4 z-10 flex flex-col justify-end">
                <div className="mb-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wider font-medium ${
                      char.role === '主角' ? 'bg-[#e63946]/20 text-[#e63946]' :
                      char.role === '反派' ? 'bg-purple-500/20 text-purple-400' :
                      'bg-white/10 text-stone-300'
                    }`}>
                      {char.role}
                    </span>
                    <span className="text-[10px] text-stone-400 truncate">{char.project}</span>
                  </div>
                  <h3 className="text-lg font-medium text-white group-hover:text-[#00b4d8] transition-colors truncate">{char.name}</h3>
                </div>
                
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {char.tags.map((tag, idx) => (
                    <span key={idx} className="text-[10px] text-stone-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                      {tag}
                    </span>
                  ))}
                </div>
                
                <div className="flex items-center justify-between text-[10px] text-stone-500 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {char.updateTime}
                  </div>
                  <div className="flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    v{char.versions}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Character List View */}
      {viewMode === 'list' && (
        <div className="flex flex-col gap-3">
          {/* List Header */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-medium text-stone-500 uppercase tracking-wider border-b border-white/5">
            <div className="col-span-4">角色名称</div>
            <div className="col-span-2">状态</div>
            <div className="col-span-3">标签</div>
            <div className="col-span-2">更新信息</div>
            <div className="col-span-1 text-right">操作</div>
          </div>
          
          {/* Create New Row */}
          <div className="glass-panel rounded-xl border border-dashed border-white/10 hover:border-[#00b4d8]/50 transition-all cursor-pointer flex flex-col md:grid md:grid-cols-12 gap-4 items-center p-4 text-stone-500 hover:text-stone-300 hover:bg-[#00b4d8]/5 group">
             <div className="col-span-12 flex items-center gap-4 w-full">
               <div className="w-10 h-10 rounded-lg bg-[#1a1c20] group-hover:bg-[#00b4d8]/10 flex items-center justify-center transition-all duration-300 shrink-0">
                 <Plus className="w-5 h-5 group-hover:text-[#00b4d8] transition-colors" />
               </div>
               <div>
                 <p className="font-medium group-hover:text-white transition-colors">新建角色</p>
               </div>
             </div>
          </div>

          {/* Character Rows */}
          {filteredCharacters.map(char => (
            <div key={char.id} className="glass-panel rounded-xl border border-white/5 hover:border-white/20 transition-all cursor-pointer flex flex-col md:grid md:grid-cols-12 gap-4 items-center p-4 group bg-[#121316]/50 hover:bg-[#121316]">
              {/* Name & Image */}
              <div className="col-span-4 flex items-center gap-4 w-full">
                <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 relative">
                  <img src={char.image} alt={char.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-white group-hover:text-[#00b4d8] transition-colors">{char.name}</h3>
                  <div className="flex items-center gap-2 text-[10px] text-stone-500 mt-1">
                    <span className={`px-1.5 py-0.5 rounded uppercase tracking-wider font-medium ${
                      char.role === '主角' ? 'bg-[#e63946]/10 text-[#e63946]' :
                      char.role === '反派' ? 'bg-purple-500/10 text-purple-400' :
                      'bg-white/5 text-stone-400'
                    }`}>
                      {char.role}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-stone-700"></span>
                    <span>{char.project}</span>
                  </div>
                </div>
              </div>
              
              {/* Status */}
              <div className="col-span-2 w-full md:w-auto flex justify-start">
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-medium border ${
                  char.status === '已定稿' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                  char.status === '迭代中' ? 'bg-[#00b4d8]/10 text-[#00b4d8] border-[#00b4d8]/20' : 
                  'bg-stone-500/10 text-stone-400 border-stone-500/20'
                }`}>
                  {char.status}
                </span>
              </div>
              
              {/* Tags */}
              <div className="col-span-3 w-full flex flex-wrap gap-1.5">
                {char.tags.map((tag, idx) => (
                  <span key={idx} className="text-[10px] text-stone-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                    {tag}
                  </span>
                ))}
              </div>
              
              {/* Update Info */}
              <div className="col-span-2 w-full flex flex-col gap-1 text-[10px] text-stone-500">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {char.updateTime}
                </div>
                <div className="flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  v{char.versions}
                </div>
              </div>
              
              {/* Actions */}
              <div className="col-span-1 w-full md:w-auto flex justify-end">
                <button className="p-2 text-stone-500 hover:text-white hover:bg-white/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ScriptCreationView = () => {
  const [activeScene, setActiveScene] = useState(2);
  const [aiTab, setAiTab] = useState('storyboard');

  const scenes = [
    { id: 1, title: '废弃星港', time: '日', location: '外景', pages: 2 },
    { id: 2, title: '艾林的工坊', time: '日', location: '内景', pages: 3 },
    { id: 3, title: '突发袭击', time: '夜', location: '外景', pages: 5 },
    { id: 4, title: '逃离星港', time: '夜', location: '内/外景', pages: 4 },
  ];

  return (
    <div className="max-w-[1600px] mx-auto h-full flex flex-col transition-opacity duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 shrink-0">
        <div>
          <div className="flex items-center gap-2 text-sm text-stone-400 mb-1">
            <span className="hover:text-white cursor-pointer transition-colors">《星渊编年史》</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#00b4d8]">第一集：星港的阴影</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">剧本创作</h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-2 text-stone-400 hover:text-white bg-[#1a1c20] hover:bg-white/10 border border-white/5 rounded-lg transition-all">
            <Save className="w-5 h-5" />
          </button>
          <button className="p-2 text-stone-400 hover:text-white bg-[#1a1c20] hover:bg-white/10 border border-white/5 rounded-lg transition-all">
            <Download className="w-5 h-5" />
          </button>
          <button className="flex items-center justify-center gap-2 px-4 py-2 bg-[#00b4d8] hover:bg-[#0096b4] text-white rounded-lg font-medium transition-all shadow-[0_0_15px_rgba(0,180,216,0.2)]">
            <Sparkles className="w-4 h-4" />
            AI 辅助排版
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Left: Outline */}
        <div className="w-64 glass-panel rounded-xl border border-white/5 flex flex-col hidden md:flex shrink-0 overflow-hidden">
          <div className="p-3 border-b border-white/5 flex items-center justify-between bg-[#121316]">
            <h3 className="text-sm font-medium text-white flex items-center gap-2">
              <ListTree className="w-4 h-4 text-stone-400" />
              场景大纲
            </h3>
            <button className="p-1 hover:bg-white/10 rounded text-stone-400 hover:text-white transition-colors">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
            {scenes.map((scene, idx) => (
              <div 
                key={scene.id}
                onClick={() => setActiveScene(scene.id)}
                className={`p-3 rounded-lg cursor-pointer transition-all border ${
                  activeScene === scene.id 
                    ? 'bg-[#00b4d8]/10 border-[#00b4d8]/30 text-white' 
                    : 'bg-transparent border-transparent text-stone-400 hover:bg-white/5 hover:text-stone-200'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${activeScene === scene.id ? 'bg-[#00b4d8]/20 text-[#00b4d8]' : 'bg-white/10 text-stone-500'}`}>
                    SC {idx + 1}
                  </span>
                  <span className="text-xs font-medium truncate">{scene.title}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-stone-500">
                  <span>{scene.location} - {scene.time}</span>
                  <span>{scene.pages} 页</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Editor */}
        <div className="flex-1 glass-panel rounded-xl border border-white/5 flex flex-col overflow-hidden bg-[#121316]/50">
          {/* Toolbar */}
          <div className="h-12 border-b border-white/5 flex items-center px-4 gap-2 bg-[#121316] shrink-0 overflow-x-auto custom-scrollbar">
            <select className="bg-[#1a1c20] border border-white/10 rounded-md text-xs text-stone-300 px-2 py-1.5 focus:outline-none focus:border-[#00b4d8]/50">
              <option>动作 (Action)</option>
              <option>角色 (Character)</option>
              <option>对白 (Dialogue)</option>
              <option>场景 (Scene Heading)</option>
            </select>
            <div className="w-px h-4 bg-white/10 mx-1"></div>
            <button className="p-1.5 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="加粗"><Type className="w-4 h-4" /></button>
            <button className="p-1.5 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="左对齐"><AlignLeft className="w-4 h-4" /></button>
            <div className="w-px h-4 bg-white/10 mx-1"></div>
            <button className="p-1.5 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="撤销"><Undo className="w-4 h-4" /></button>
            <button className="p-1.5 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="重做"><Redo className="w-4 h-4" /></button>
          </div>
          
          {/* Editor Content (Mock) */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-8 lg:p-12">
            <div className="max-w-2xl mx-auto space-y-6 font-serif text-stone-300">
              {/* Scene Heading */}
              <div className="text-sm font-bold text-white uppercase tracking-wider">
                2. 内景 - 艾林的工坊 - 日
              </div>
              
              {/* Action */}
              <div className="text-sm leading-relaxed text-stone-400">
                昏暗的工坊内，火花四溅。各种废弃的机械零件堆积如山。阳光透过满是灰尘的天窗照进来，形成一道道光柱。
                <br/><br/>
                艾林（20岁出头，戴着满是油污的护目镜）正专注地焊接一块K-9战术机甲的机械臂关节。
              </div>
              
              {/* Character & Dialogue */}
              <div className="flex flex-col items-center mt-8">
                <div className="text-sm font-bold text-white mb-1">艾林</div>
                <div className="text-xs text-stone-500 mb-1">(擦了擦额头的汗，摘下护目镜)</div>
                <div className="text-sm text-center max-w-md">
                  这老古董的线路又短路了...再撑一会吧，伙计。我们马上就能凑够去上层区的信用点了。
                </div>
              </div>
              
              {/* Action */}
              <div className="text-sm leading-relaxed text-stone-400 mt-6">
                机械臂突然发出一阵刺耳的蜂鸣声，紧接着冒出一股黑烟。艾林剧烈地咳嗽起来。
              </div>
              
              {/* Character & Dialogue */}
              <div className="flex flex-col items-center mt-6">
                <div className="text-sm font-bold text-white mb-1">艾林</div>
                <div className="text-sm text-center max-w-md">
                  该死！冷却系统完全报废了。
                </div>
              </div>
              
              {/* AI Suggestion Highlight */}
              <div className="relative mt-8 p-4 border border-[#00b4d8]/30 bg-[#00b4d8]/5 rounded-lg">
                <div className="absolute -top-3 left-4 px-2 py-0.5 bg-[#00b4d8] text-white text-[10px] font-bold rounded flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AI 扩写建议
                </div>
                <div className="text-sm leading-relaxed text-stone-300 mt-2">
                  此时，工坊半掩的卷帘门被猛地推开。一个高大的阴影遮住了外面的光线。艾林警觉地抓起桌上的等离子扳手，转过身去。
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button className="px-3 py-1 bg-[#00b4d8]/20 text-[#00b4d8] hover:bg-[#00b4d8]/30 rounded text-xs font-medium transition-colors">接受</button>
                  <button className="px-3 py-1 bg-white/5 text-stone-400 hover:bg-white/10 rounded text-xs transition-colors">忽略</button>
                </div>
              </div>
              
              {/* Active Typing Area */}
              <div className="mt-8 flex items-center gap-2 text-sm text-stone-500">
                <span className="w-2 h-4 bg-[#00b4d8] animate-pulse"></span>
                继续输入...
              </div>
            </div>
          </div>
        </div>

        {/* Right: AI Assistant */}
        <div className="w-80 glass-panel rounded-xl border border-white/5 flex flex-col hidden lg:flex shrink-0 overflow-hidden bg-[#121316]">
          {/* Tabs */}
          <div className="flex items-center border-b border-white/5 bg-[#1a1c20]">
            <button 
              onClick={() => setAiTab('storyboard')}
              className={`flex-1 py-3 text-xs font-medium transition-colors relative ${aiTab === 'storyboard' ? 'text-[#00b4d8]' : 'text-stone-400 hover:text-stone-200'}`}
            >
              <ImagePlus className="w-4 h-4 mx-auto mb-1" />
              实时分镜
              {aiTab === 'storyboard' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00b4d8]"></div>}
            </button>
            <button 
              onClick={() => setAiTab('assistant')}
              className={`flex-1 py-3 text-xs font-medium transition-colors relative ${aiTab === 'assistant' ? 'text-[#00b4d8]' : 'text-stone-400 hover:text-stone-200'}`}
            >
              <MessageSquare className="w-4 h-4 mx-auto mb-1" />
              AI 助手
              {aiTab === 'assistant' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00b4d8]"></div>}
            </button>
          </div>
          
          {/* AI Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 flex flex-col">
            {aiTab === 'storyboard' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-white">当前段落分镜</h4>
                  <button className="text-[10px] text-[#00b4d8] hover:underline flex items-center gap-1">
                    <Settings2 className="w-3 h-3" /> 风格设置
                  </button>
                </div>
                
                <div className="rounded-lg overflow-hidden border border-white/10 relative group">
                  <img src="https://picsum.photos/seed/workshop/400/225" alt="Storyboard" className="w-full aspect-video object-cover" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button className="p-2 bg-white/20 hover:bg-white/30 backdrop-blur rounded-full text-white transition-colors">
                      <Download className="w-4 h-4" />
                    </button>
                    <button className="p-2 bg-[#00b4d8]/80 hover:bg-[#00b4d8] backdrop-blur rounded-full text-white transition-colors">
                      <Wand2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="p-3 bg-white/5 rounded-lg border border-white/5">
                  <p className="text-xs text-stone-400 mb-2">
                    <strong className="text-stone-200">画面提示词：</strong>
                    Cyberpunk workshop interior, dusty, sunbeams through skylight, young mechanic welding a robotic arm, sparks, cinematic lighting, 3d render, unreal engine 5.
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <span className="text-[9px] px-1.5 py-0.5 bg-white/10 rounded text-stone-300">赛博朋克</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-white/10 rounded text-stone-300">工坊</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-white/10 rounded text-stone-300">电影光影</span>
                  </div>
                </div>
                
                <button className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-stone-300 transition-colors flex items-center justify-center gap-2">
                  <ImagePlus className="w-4 h-4" />
                  生成下一镜
                </button>
              </div>
            ) : (
              <div className="flex flex-col h-full">
                <div className="flex-1 space-y-4 mb-4">
                  {/* Chat messages */}
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#00b4d8] to-[#0077b6] flex items-center justify-center shrink-0">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <div className="bg-white/5 border border-white/5 rounded-lg rounded-tl-none p-3 text-xs text-stone-300 leading-relaxed">
                      我注意到艾林的机甲手臂坏了。需要我为你提供一些关于这只手臂背景故事的灵感吗？或者我可以帮你润色这段对话，让它显得更焦急。
                    </div>
                  </div>
                  
                  <div className="flex gap-3 flex-row-reverse">
                    <div className="w-6 h-6 rounded-full bg-stone-700 flex items-center justify-center shrink-0 overflow-hidden">
                      <img src="https://picsum.photos/seed/avatar/100/100" alt="User" className="w-full h-full object-cover" />
                    </div>
                    <div className="bg-[#00b4d8]/20 border border-[#00b4d8]/30 rounded-lg rounded-tr-none p-3 text-xs text-stone-200 leading-relaxed">
                      帮我把对话改得更焦急一点，加入一些专业术语。
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#00b4d8] to-[#0077b6] flex items-center justify-center shrink-0">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <div className="bg-white/5 border border-white/5 rounded-lg rounded-tl-none p-3 text-xs text-stone-300 leading-relaxed">
                      没问题，试试这样：
                      <div className="mt-2 p-2 bg-black/30 rounded border border-white/5 text-stone-400 font-serif">
                        <span className="text-white font-bold">艾林</span><br/>
                        (猛敲控制面板)<br/>
                        该死！伺服电机的相位又偏移了！主板温度过载...再撑一会，求你了伙计，别在这个时候宕机！
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <button className="text-[10px] text-[#00b4d8] hover:underline">替换到正文</button>
                        <span className="text-stone-600">|</span>
                        <button className="text-[10px] text-stone-400 hover:text-stone-200">再试一次</button>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Input */}
                <div className="relative mt-auto">
                  <textarea 
                    rows={2}
                    placeholder="输入指令，例如：帮我描写一下环境..."
                    className="w-full bg-[#1a1c20] border border-white/10 rounded-lg pl-3 pr-10 py-2 text-xs text-stone-200 focus:outline-none focus:border-[#00b4d8]/50 transition-all resize-none placeholder:text-stone-600"
                  ></textarea>
                  <button className="absolute bottom-2 right-2 p-1.5 bg-[#00b4d8] hover:bg-[#0096b4] text-white rounded-md transition-colors">
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const VisualGenerationView = () => {
  const [prompt, setPrompt] = useState('Cyberpunk workshop interior, dusty, sunbeams through skylight, young mechanic welding a robotic arm, sparks, cinematic lighting, 3d render, unreal engine 5, masterpiece, 8k resolution, highly detailed');
  const [negativePrompt, setNegativePrompt] = useState('lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [model, setModel] = useState('AuraVision V3 (Cinematic)');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const historyImages = [
    { id: 1, url: 'https://picsum.photos/seed/workshop1/800/450', selected: true },
    { id: 2, url: 'https://picsum.photos/seed/workshop2/800/450', selected: false },
    { id: 3, url: 'https://picsum.photos/seed/workshop3/800/450', selected: false },
    { id: 4, url: 'https://picsum.photos/seed/workshop4/800/450', selected: false },
    { id: 5, url: 'https://picsum.photos/seed/workshop5/800/450', selected: false },
  ];

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => setIsGenerating(false), 2000);
  };

  return (
    <div className="max-w-[1600px] mx-auto h-full flex flex-col transition-opacity duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 shrink-0">
        <div>
          <div className="flex items-center gap-2 text-sm text-stone-400 mb-1">
            <span className="hover:text-white cursor-pointer transition-colors">《星渊编年史》</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#00b4d8]">视觉概念设计</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">视觉生成</h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-3 py-1.5 text-stone-400 hover:text-white bg-[#1a1c20] hover:bg-white/10 border border-white/5 rounded-lg transition-all text-sm">
            <History className="w-4 h-4" />
            生成历史
          </button>
          <button className="flex items-center gap-2 px-3 py-1.5 text-stone-400 hover:text-white bg-[#1a1c20] hover:bg-white/10 border border-white/5 rounded-lg transition-all text-sm">
            <FolderKanban className="w-4 h-4" />
            保存至资产库
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Left: Controls */}
        <div className="w-80 lg:w-96 glass-panel rounded-xl border border-white/5 flex flex-col shrink-0 overflow-hidden bg-[#121316]/80">
          <div className="p-4 border-b border-white/5 flex items-center gap-2 bg-[#1a1c20]/50">
            <SlidersHorizontal className="w-4 h-4 text-[#00b4d8]" />
            <h3 className="text-sm font-medium text-white">生成控制台</h3>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
            {/* Prompt */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-300 flex items-center gap-1.5">
                  <MessageSquareText className="w-3.5 h-3.5 text-[#00b4d8]" />
                  画面描述 (Prompt)
                </label>
                <button className="text-[10px] text-stone-500 hover:text-[#00b4d8] transition-colors flex items-center gap-1">
                  <Wand2 className="w-3 h-3" /> AI 优化
                </button>
              </div>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                className="w-full bg-[#1a1c20] border border-white/10 rounded-lg p-3 text-xs text-stone-200 focus:outline-none focus:border-[#00b4d8]/50 transition-all resize-none custom-scrollbar leading-relaxed"
                placeholder="描述你想要生成的画面..."
              />
            </div>

            {/* Negative Prompt */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-400 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5" />
                反向提示词 (Negative Prompt)
              </label>
              <textarea 
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                rows={2}
                className="w-full bg-[#1a1c20]/50 border border-white/5 rounded-lg p-3 text-xs text-stone-400 focus:outline-none focus:border-white/20 transition-all resize-none custom-scrollbar leading-relaxed"
                placeholder="描述你不希望出现在画面中的元素..."
              />
            </div>

            {/* Reference Image */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-300 flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5 text-[#00b4d8]" />
                参考图 (Image-to-Image / ControlNet)
              </label>
              <div className="border-2 border-dashed border-white/10 hover:border-[#00b4d8]/50 rounded-lg p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer bg-[#1a1c20]/30 hover:bg-[#1a1c20]/80">
                <UploadCloud className="w-6 h-6 text-stone-500 mb-2" />
                <p className="text-xs text-stone-300 mb-1">点击或拖拽上传参考图</p>
                <p className="text-[10px] text-stone-500">支持 JPG, PNG, WebP (最大 10MB)</p>
              </div>
            </div>

            {/* Settings */}
            <div className="space-y-4 pt-4 border-t border-white/5">
              {/* Model */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-stone-400">大模型 (Base Model)</label>
                <select 
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-[#1a1c20] border border-white/10 rounded-lg px-3 py-2 text-xs text-stone-200 focus:outline-none focus:border-[#00b4d8]/50"
                >
                  <option>AuraVision V3 (Cinematic)</option>
                  <option>AuraVision V3 (Anime)</option>
                  <option>Stable Diffusion XL 1.0</option>
                  <option>Midjourney V6 Style</option>
                </select>
              </div>

              {/* Aspect Ratio */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-stone-400">画幅比例 (Aspect Ratio)</label>
                <div className="grid grid-cols-4 gap-2">
                  {['1:1', '4:3', '16:9', '9:16'].map(ratio => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-2 rounded-lg text-xs font-medium transition-all border ${
                        aspectRatio === ratio 
                          ? 'bg-[#00b4d8]/20 border-[#00b4d8]/50 text-[#00b4d8]' 
                          : 'bg-[#1a1c20] border-white/5 text-stone-400 hover:bg-white/10 hover:text-stone-200'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced Settings Toggle */}
              <button className="w-full flex items-center justify-between py-2 text-xs text-stone-400 hover:text-stone-200 transition-colors">
                <span className="flex items-center gap-1.5"><Settings2 className="w-3.5 h-3.5" /> 高级设置 (Seed, Steps, CFG...)</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Generate Button */}
          <div className="p-4 border-t border-white/5 bg-[#121316]">
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full relative group overflow-hidden rounded-lg p-[1px]"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#00b4d8] to-[#0077b6] opacity-70 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative bg-[#121316] px-4 py-3 rounded-lg flex items-center justify-center gap-2 transition-all group-hover:bg-opacity-0">
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                    <span className="text-sm font-bold text-white tracking-wide">生成中...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-white" />
                    <span className="text-sm font-bold text-white tracking-wide">开始生成 (4 消耗)</span>
                  </>
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Right: Canvas & History */}
        <div className="flex-1 flex flex-col min-w-0 gap-4">
          {/* Main Canvas */}
          <div className="flex-1 glass-panel rounded-xl border border-white/5 overflow-hidden flex flex-col bg-[#0a0a0c] relative">
            {/* Canvas Toolbar */}
            <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
              <div className="bg-[#121316]/80 backdrop-blur-md border border-white/10 rounded-lg p-1 flex items-center shadow-xl">
                <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="放大">
                  <Focus className="w-4 h-4" />
                </button>
                <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="全屏">
                  <Maximize2 className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-white/10 mx-1"></div>
                <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="图生图 (变体)">
                  <Layers className="w-4 h-4" />
                </button>
                <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="高清修复 (Upscale)">
                  <Sparkles className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-white/10 mx-1"></div>
                <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded transition-colors" title="下载">
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Image Display Area */}
            <div className="flex-1 flex items-center justify-center p-8 relative overflow-hidden">
              {/* Checkerboard background pattern for transparency illusion */}
              <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
              
              {isGenerating ? (
                <div className="flex flex-col items-center justify-center text-[#00b4d8]">
                  <div className="relative w-24 h-24 mb-6">
                    <div className="absolute inset-0 border-4 border-[#00b4d8]/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-[#00b4d8] rounded-full border-t-transparent animate-spin"></div>
                    <Sparkles className="absolute inset-0 m-auto w-8 h-8 animate-pulse" />
                  </div>
                  <p className="text-lg font-medium tracking-widest animate-pulse">渲染潜空间...</p>
                  <p className="text-xs text-stone-500 mt-2">预计剩余时间: 12秒</p>
                </div>
              ) : (
                <div className="relative group max-w-full max-h-full flex items-center justify-center">
                  <img 
                    src={historyImages[0].url} 
                    alt="Generated Visual" 
                    className="max-w-full max-h-full object-contain rounded-lg shadow-2xl ring-1 ring-white/10 transition-transform duration-500 ease-out"
                    style={{ aspectRatio: aspectRatio.replace(':', '/') }}
                  />
                  {/* Image Info Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-b-lg flex justify-between items-end">
                    <div>
                      <p className="text-white text-sm font-medium mb-1">Cyberpunk Workshop</p>
                      <p className="text-stone-400 text-xs font-mono">1920x1080 • Seed: 84729103 • Steps: 30</p>
                    </div>
                    <button className="p-1.5 bg-white/10 hover:bg-white/20 rounded text-white backdrop-blur transition-colors">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom: History Strip */}
          <div className="h-32 glass-panel rounded-xl border border-white/5 p-3 flex flex-col shrink-0 bg-[#121316]/80">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-medium text-stone-400">当前会话生成结果 (5)</span>
              <button className="text-[10px] text-stone-500 hover:text-white flex items-center gap-1 transition-colors">
                <Trash2 className="w-3 h-3" /> 清空
              </button>
            </div>
            <div className="flex-1 flex gap-3 overflow-x-auto custom-scrollbar pb-1">
              {historyImages.map((img) => (
                <div 
                  key={img.id} 
                  className={`relative h-full aspect-video rounded-md overflow-hidden cursor-pointer group shrink-0 ${
                    img.selected ? 'ring-2 ring-[#00b4d8] ring-offset-2 ring-offset-[#121316]' : 'ring-1 ring-white/10 hover:ring-white/30'
                  } transition-all`}
                >
                  <img src={img.url} alt={`History ${img.id}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button className="p-1.5 bg-white/20 hover:bg-[#00b4d8] rounded text-white backdrop-blur transition-colors">
                      <Maximize2 className="w-3 h-3" />
                    </button>
                  </div>
                  {img.selected && (
                    <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#00b4d8] shadow-[0_0_5px_#00b4d8]"></div>
                  )}
                </div>
              ))}
              
              {/* Loading Placeholder for new generations */}
              {isGenerating && (
                <div className="relative h-full aspect-video rounded-md overflow-hidden shrink-0 border border-dashed border-white/10 bg-white/5 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-[#00b4d8] animate-spin" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const KnowledgeQAView = () => {
  const [inputText, setInputText] = useState('');
  const [activeSession, setActiveSession] = useState(1);

  const sessions = [
    { id: 1, title: 'K-9战术机甲参数设定', date: '今天', project: '《星渊编年史》' },
    { id: 2, title: '云端之城的能源系统', date: '昨天', project: '《云端之城》' },
    { id: 3, title: '深海迷航反派动机分析', date: '本周', project: '《深海迷航》' },
    { id: 4, title: '星港地理位置与势力分布', date: '上周', project: '《星渊编年史》' },
  ];

  return (
    <div className="max-w-[1600px] mx-auto h-full flex flex-col transition-opacity duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 shrink-0">
        <div>
          <div className="flex items-center gap-2 text-sm text-stone-400 mb-1">
            <span className="hover:text-white cursor-pointer transition-colors">知识库</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#00b4d8]">智能问答</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">知识问答</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500 group-focus-within:text-[#00b4d8] transition-colors" />
            <input 
              type="text" 
              placeholder="搜索历史对话..." 
              className="w-64 bg-[#1a1c20] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-sm text-stone-200 focus:outline-none focus:border-[#00b4d8]/50 transition-all placeholder:text-stone-600"
            />
          </div>
          <button className="flex items-center justify-center gap-2 px-4 py-2 bg-[#00b4d8] hover:bg-[#0096b4] text-white rounded-lg font-medium transition-all shadow-[0_0_15px_rgba(0,180,216,0.2)]">
            <Plus className="w-4 h-4" />
            新对话
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Left: History Sidebar */}
        <div className="w-72 glass-panel rounded-xl border border-white/5 flex flex-col hidden lg:flex shrink-0 overflow-hidden bg-[#121316]/80">
          <div className="p-4 border-b border-white/5 flex items-center gap-2 bg-[#1a1c20]/50">
            <MessageSquare className="w-4 h-4 text-[#00b4d8]" />
            <h3 className="text-sm font-medium text-white">对话历史</h3>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
            {sessions.map((session) => (
              <div 
                key={session.id}
                onClick={() => setActiveSession(session.id)}
                className={`p-3 rounded-lg cursor-pointer transition-all border group ${
                  activeSession === session.id 
                    ? 'bg-[#00b4d8]/10 border-[#00b4d8]/30' 
                    : 'bg-transparent border-transparent hover:bg-white/5'
                }`}
              >
                <h4 className={`text-sm font-medium mb-1 truncate ${activeSession === session.id ? 'text-white' : 'text-stone-300 group-hover:text-white'}`}>
                  {session.title}
                </h4>
                <div className="flex items-center justify-between text-[10px] text-stone-500">
                  <span className="truncate max-w-[120px]">{session.project}</span>
                  <span>{session.date}</span>
                </div>
              </div>
            ))}
          </div>
          
          <div className="p-4 border-t border-white/5 bg-[#1a1c20]/30">
            <button className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium text-stone-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/5">
              <Settings2 className="w-3.5 h-3.5" />
              知识库设置
            </button>
          </div>
        </div>

        {/* Center: Chat Area */}
        <div className="flex-1 glass-panel rounded-xl border border-white/5 flex flex-col overflow-hidden bg-[#0a0a0c] relative">
          {/* Chat Header */}
          <div className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-[#121316]/80 backdrop-blur-md shrink-0 z-10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00b4d8] to-[#0077b6] flex items-center justify-center shadow-[0_0_10px_rgba(0,180,216,0.3)]">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">项目知识助手</h2>
                <p className="text-[10px] text-[#00b4d8] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00b4d8] animate-pulse"></span>
                  已连接至《星渊编年史》知识图谱
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="清空上下文">
                <RefreshCw className="w-4 h-4" />
              </button>
              <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="导出对话">
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
            {/* Date Divider */}
            <div className="flex items-center justify-center">
              <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] text-stone-500 border border-white/5">
                今天 14:30
              </span>
            </div>

            {/* User Message */}
            <div className="flex gap-4 flex-row-reverse max-w-4xl mx-auto">
              <div className="w-8 h-8 rounded-full bg-stone-700 flex items-center justify-center shrink-0 overflow-hidden border border-white/10">
                <img src="https://picsum.photos/seed/avatar/100/100" alt="User" className="w-full h-full object-cover" />
              </div>
              <div className="bg-[#00b4d8]/10 border border-[#00b4d8]/20 rounded-2xl rounded-tr-sm p-4 text-sm text-stone-200 leading-relaxed max-w-[80%] shadow-sm">
                K-9战术机甲的左臂通常配备什么武器？在第一集剧本中，艾林修理的那台机甲有什么特殊背景吗？
              </div>
            </div>

            {/* AI Message */}
            <div className="flex gap-4 max-w-4xl mx-auto">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00b4d8] to-[#0077b6] flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(0,180,216,0.2)]">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="max-w-[80%] space-y-3">
                <div className="bg-[#1a1c20] border border-white/5 rounded-2xl rounded-tl-sm p-5 text-sm text-stone-300 leading-relaxed shadow-sm">
                  <p className="mb-4">
                    根据《星渊编年史》的设定文档，<strong className="text-white font-medium">K-9战术机甲</strong>的左臂标准配置通常是：
                  </p>
                  <ul className="list-disc list-inside space-y-2 mb-4 text-stone-400 ml-2">
                    <li><strong className="text-stone-200">高频等离子切割刃</strong>（用于近战和破拆）</li>
                    <li><strong className="text-stone-200">轻型电磁盾发生器</strong>（提供正面扇形防护）</li>
                  </ul>
                  <p className="mb-4">
                    关于第一集剧本中艾林修理的那台机甲：
                    <br/>
                    这台机甲并非标准的军用型号，而是<strong className="text-[#00b4d8]">退役后被非法改装的“拾荒者”特制版</strong>。它的左臂原本的武器模块被拆除，替换成了一个带有重型抓取钩的机械爪，用于在废弃星港的废墟中打捞高价值零件。
                  </p>
                  <p>
                    在剧本第一集第二场中，艾林抱怨它的<strong className="text-white">“冷却系统完全报废”</strong>，正是因为这种非标改装导致了主板过载。
                  </p>
                </div>
                
                {/* Citations / Sources */}
                <div className="flex flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#121316] border border-white/10 rounded-lg text-xs text-stone-400 hover:text-[#00b4d8] hover:border-[#00b4d8]/30 cursor-pointer transition-all">
                    <FileText className="w-3.5 h-3.5" />
                    <span>机甲设定集_v2.pdf</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#121316] border border-white/10 rounded-lg text-xs text-stone-400 hover:text-[#00b4d8] hover:border-[#00b4d8]/30 cursor-pointer transition-all">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>第一集：星港的阴影.fdx</span>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button className="p-1.5 text-stone-500 hover:text-stone-300 hover:bg-white/5 rounded transition-colors"><Copy className="w-3.5 h-3.5" /></button>
                  <button className="p-1.5 text-stone-500 hover:text-stone-300 hover:bg-white/5 rounded transition-colors"><ThumbsUp className="w-3.5 h-3.5" /></button>
                  <button className="p-1.5 text-stone-500 hover:text-stone-300 hover:bg-white/5 rounded transition-colors"><ThumbsDown className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
            
            {/* AI Typing Indicator (Optional, shown if generating) */}
            {/* <div className="flex gap-4 max-w-4xl mx-auto">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00b4d8] to-[#0077b6] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="bg-[#1a1c20] border border-white/5 rounded-2xl rounded-tl-sm p-4 flex items-center gap-2">
                <span className="w-2 h-2 bg-[#00b4d8] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 bg-[#00b4d8] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 bg-[#00b4d8] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div> */}
          </div>

          {/* Input Area */}
          <div className="p-4 bg-[#121316]/80 backdrop-blur-md border-t border-white/5 shrink-0">
            <div className="max-w-4xl mx-auto relative">
              {/* Suggested Prompts */}
              <div className="flex gap-2 mb-3 overflow-x-auto custom-scrollbar pb-1">
                <button className="whitespace-nowrap px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-xs text-stone-400 hover:text-stone-200 transition-colors flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-[#00b4d8]" />
                  生成K-9机甲的详细三视图描述
                </button>
                <button className="whitespace-nowrap px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-xs text-stone-400 hover:text-stone-200 transition-colors flex items-center gap-1.5">
                  <BookOpen className="w-3 h-3 text-[#00b4d8]" />
                  总结第一集出场的所有角色
                </button>
                <button className="whitespace-nowrap px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-xs text-stone-400 hover:text-stone-200 transition-colors flex items-center gap-1.5">
                  <Link className="w-3 h-3 text-[#00b4d8]" />
                  查询星港的背景设定
                </button>
              </div>
              
              <div className="relative flex items-end gap-2 bg-[#1a1c20] border border-white/10 rounded-xl p-2 focus-within:border-[#00b4d8]/50 focus-within:ring-1 focus-within:ring-[#00b4d8]/50 transition-all shadow-inner">
                <button className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors shrink-0">
                  <Paperclip className="w-5 h-5" />
                </button>
                <textarea 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={1}
                  placeholder="向知识库提问，或输入 / 唤出快捷指令..."
                  className="flex-1 bg-transparent border-none text-sm text-stone-200 focus:outline-none resize-none py-2 max-h-32 custom-scrollbar placeholder:text-stone-600"
                  style={{ minHeight: '40px' }}
                />
                <button 
                  className={`p-2 rounded-lg transition-colors shrink-0 flex items-center justify-center ${
                    inputText.trim() 
                      ? 'bg-[#00b4d8] text-white hover:bg-[#0096b4] shadow-[0_0_10px_rgba(0,180,216,0.3)]' 
                      : 'bg-white/5 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              <div className="text-center mt-2">
                <span className="text-[10px] text-stone-600">AI 助手可能会产生不准确的信息，请以最终设定文档为准。</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [currentView, setCurrentView] = useState('dashboard');

  return (
    <div className="flex h-screen bg-[#0a0a0c] text-stone-200 overflow-hidden font-sans bg-grain">
      <div className="flex flex-col w-full h-full relative z-10">
        <Header />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar currentView={currentView} setCurrentView={setCurrentView} />
          <main className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
            {currentView === 'dashboard' && <DashboardView />}
            {currentView === 'projects' && <ProjectManagementView />}
            {currentView === 'characters' && <CharacterDesignView />}
            {currentView === 'scripts' && <ScriptCreationView />}
            {currentView === 'visuals' && <VisualGenerationView />}
            {currentView === 'qa' && <KnowledgeQAView />}
            {currentView === 'assets' && <Assets />}
            {currentView !== 'dashboard' && currentView !== 'projects' && currentView !== 'characters' && currentView !== 'scripts' && currentView !== 'visuals' && currentView !== 'qa' && currentView !== 'assets' && (
              <div className="h-full flex flex-col items-center justify-center text-stone-500 space-y-4">
                <Wand2 className="w-12 h-12 text-[#00b4d8]/50" />
                <p className="text-lg">该模块正在建设中...</p>
                <button onClick={() => setCurrentView('dashboard')} className="text-[#00b4d8] hover:underline text-sm">返回工作台</button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

const DashboardView = () => (
  <div className="max-w-7xl mx-auto space-y-6 lg:space-y-8 pb-8">
    <HeroSection />
    <CapabilitiesSection />
    
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
      <div className="lg:col-span-2 space-y-6 lg:space-y-8">
        <RecentProjects />
        <RecentAssets />
      </div>
      <div className="space-y-6 lg:space-y-8">
        <QuickQA />
        <TaskQueue />
        <TipsWidget />
      </div>
    </div>
  </div>
);

const ProjectManagementView = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState('全部项目');
  const [searchQuery, setSearchQuery] = useState('');
  
  const tabs = ['全部项目', '制作中', '前期策划', '概念设定', '已归档'];
  
  const filteredProjects = ALL_PROJECTS.filter(p => {
    const matchesTab = activeTab === '全部项目' || p.status === activeTab;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });
  
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8 h-full flex flex-col transition-opacity duration-300">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">项目管理</h1>
          <p className="text-sm text-stone-400 mt-1">管理您的所有动画剧集、电影及短片项目</p>
        </div>
        <button className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#e63946] hover:bg-[#f04754] text-white rounded-xl font-medium transition-all shadow-[0_0_15px_rgba(230,57,70,0.2)] hover:shadow-[0_0_20px_rgba(230,57,70,0.4)] hover:-translate-y-0.5">
          <Plus className="w-5 h-5" />
          新建项目
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-white/5 mt-4 overflow-x-auto custom-scrollbar">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm font-medium transition-colors relative whitespace-nowrap ${
              activeTab === tab ? 'text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            {tab}
            {activeTab === tab && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#00b4d8] shadow-[0_0_8px_rgba(0,180,216,0.5)]"></div>
            )}
          </button>
        ))}
      </div>

      {/* Filters & Tools */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 glass-panel p-3 rounded-xl border border-white/5">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative group flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500 group-focus-within:text-[#00b4d8] transition-colors" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索项目名称或标签..." 
              className="w-full bg-[#1a1c20] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-sm text-stone-200 focus:outline-none focus:border-[#00b4d8]/50 transition-all placeholder:text-stone-600"
            />
          </div>
          <button className="p-2 bg-[#1a1c20] border border-white/5 rounded-lg text-stone-400 hover:text-white hover:border-white/10 transition-all flex items-center gap-2 shrink-0">
            <Filter className="w-4 h-4" />
            <span className="text-sm hidden sm:inline-block">筛选</span>
          </button>
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <div className="text-xs text-stone-500 hidden sm:block">
            共 {filteredProjects.length} 个项目
          </div>
          <div className="w-px h-4 bg-white/10 hidden sm:block"></div>
          <div className="flex items-center bg-[#1a1c20] rounded-lg p-1 border border-white/5">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white/10 text-white shadow-sm' : 'text-stone-500 hover:text-stone-300'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white/10 text-white shadow-sm' : 'text-stone-500 hover:text-stone-300'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Project Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {/* Create New Card */}
          <div className="glass-panel rounded-xl border border-dashed border-white/10 hover:border-[#e63946]/50 transition-all cursor-pointer flex flex-col items-center justify-center p-6 text-stone-500 hover:text-stone-300 hover:bg-[#e63946]/5 group min-h-[320px]">
            <div className="w-14 h-14 rounded-full bg-[#1a1c20] group-hover:bg-[#e63946]/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-all duration-300">
              <Plus className="w-7 h-7 group-hover:text-[#e63946] transition-colors" />
            </div>
            <div className="text-center">
              <p className="font-medium text-lg group-hover:text-white transition-colors">创建新项目</p>
              <p className="text-sm mt-1">从空白开始，或使用模板</p>
            </div>
          </div>

          {/* Project Cards */}
          {filteredProjects.map((project) => (
            <div key={project.id} className="group glass-panel rounded-xl overflow-hidden border border-white/5 hover:border-white/20 transition-all cursor-pointer flex flex-col">
              <div className="relative overflow-hidden h-40">
                <img src={project.image} alt={project.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121316] to-transparent opacity-90"></div>
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className={`px-2 py-1 backdrop-blur-md rounded text-[10px] font-medium border border-white/10 ${
                    project.status === '制作中' ? 'bg-[#00b4d8]/20 text-[#00b4d8] border-[#00b4d8]/30' : 
                    project.status === '已归档' ? 'bg-stone-500/20 text-stone-300' : 
                    'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  }`}>
                    {project.status}
                  </span>
                </div>
                <button className="absolute top-3 right-3 p-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-lg text-stone-300 opacity-0 group-hover:opacity-100 transition-all border border-white/10">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
              
              <div className="p-4 flex-1 flex flex-col justify-between bg-[#121316]">
                <div>
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="text-lg font-medium text-white group-hover:text-[#00b4d8] transition-colors truncate pr-2">{project.name}</h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-stone-500 mb-3">
                    <span className="flex items-center gap-1"><Tag className="w-3 h-3" /> {project.type}</span>
                    <span className="flex items-center gap-1"><UserCircle className="w-3 h-3" /> {project.role}</span>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {/* Progress */}
                  <div>
                    <div className="flex justify-between text-[10px] mb-1.5 uppercase tracking-wider">
                      <span className="text-stone-400">Progress</span>
                      <span className="text-stone-200 font-mono">{project.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1a1c20] rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${project.progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#00b4d8] to-[#0077b6]'}`}
                        style={{ width: `${project.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  {/* Footer Stats */}
                  <div className="flex items-center justify-between pt-3 border-t border-white/5">
                    <div className="flex items-center gap-3 text-xs text-stone-400">
                      <div className="flex items-center gap-1" title="角色设定">
                        <UserCircle className="w-3.5 h-3.5" /> <span className="font-mono">{project.assets.chars}</span>
                      </div>
                      <div className="flex items-center gap-1" title="场景概念">
                        <ImageIcon className="w-3.5 h-3.5" /> <span className="font-mono">{project.assets.scenes}</span>
                      </div>
                      <div className="flex items-center gap-1" title="剧本大纲">
                        <BookOpen className="w-3.5 h-3.5" /> <span className="font-mono">{project.assets.scripts}</span>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <div className="flex -space-x-2">
                        {[...Array(Math.min(3, project.team))].map((_, i) => (
                          <div key={i} className="w-6 h-6 rounded-full border-2 border-[#121316] bg-[#1a1c20] overflow-hidden">
                            <img src={`https://picsum.photos/seed/team${project.id}${i}/50/50`} alt="Team" className="w-full h-full object-cover" />
                          </div>
                        ))}
                        {project.team > 3 && (
                          <div className="w-6 h-6 rounded-full border-2 border-[#121316] bg-[#1a1c20] flex items-center justify-center text-[8px] font-medium text-stone-300">
                            +{project.team - 3}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project List View */}
      {viewMode === 'list' && (
        <div className="flex flex-col gap-3">
          {/* List Header */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-medium text-stone-500 uppercase tracking-wider border-b border-white/5">
            <div className="col-span-4">项目名称</div>
            <div className="col-span-2">状态</div>
            <div className="col-span-3">进度</div>
            <div className="col-span-2">团队</div>
            <div className="col-span-1 text-right">操作</div>
          </div>
          
          {/* Create New Row */}
          <div className="glass-panel rounded-xl border border-dashed border-white/10 hover:border-[#e63946]/50 transition-all cursor-pointer flex flex-col md:grid md:grid-cols-12 gap-4 items-center p-4 text-stone-500 hover:text-stone-300 hover:bg-[#e63946]/5 group">
             <div className="col-span-12 flex items-center gap-4 w-full">
               <div className="w-10 h-10 rounded-lg bg-[#1a1c20] group-hover:bg-[#e63946]/10 flex items-center justify-center transition-all duration-300 shrink-0">
                 <Plus className="w-5 h-5 group-hover:text-[#e63946] transition-colors" />
               </div>
               <div>
                 <p className="font-medium group-hover:text-white transition-colors">创建新项目</p>
               </div>
             </div>
          </div>

          {/* Project Rows */}
          {filteredProjects.map(project => (
            <div key={project.id} className="glass-panel rounded-xl border border-white/5 hover:border-white/20 transition-all cursor-pointer flex flex-col md:grid md:grid-cols-12 gap-4 items-center p-4 group bg-[#121316]/50 hover:bg-[#121316]">
              {/* Name & Image */}
              <div className="col-span-4 flex items-center gap-4 w-full">
                <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 relative">
                  <img src={project.image} alt={project.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-white group-hover:text-[#00b4d8] transition-colors">{project.name}</h3>
                  <div className="flex items-center gap-2 text-[10px] text-stone-500 mt-1">
                    <span>{project.type}</span>
                    <span className="w-1 h-1 rounded-full bg-stone-700"></span>
                    <span>{project.role}</span>
                  </div>
                </div>
              </div>
              
              {/* Status */}
              <div className="col-span-2 w-full md:w-auto flex justify-start">
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-medium border ${
                  project.status === '制作中' ? 'bg-[#00b4d8]/10 text-[#00b4d8] border-[#00b4d8]/20' : 
                  project.status === '已归档' ? 'bg-stone-500/10 text-stone-400 border-stone-500/20' : 
                  'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}>
                  {project.status}
                </span>
              </div>
              
              {/* Progress */}
              <div className="col-span-3 w-full">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-[#1a1c20] rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${project.progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#00b4d8] to-[#0077b6]'}`}
                      style={{ width: `${project.progress}%` }}
                    ></div>
                  </div>
                  <span className="text-xs font-mono text-stone-400 w-8">{project.progress}%</span>
                </div>
              </div>
              
              {/* Team */}
              <div className="col-span-2 w-full flex items-center">
                <div className="flex -space-x-2">
                  {[...Array(Math.min(3, project.team))].map((_, i) => (
                    <div key={i} className="w-6 h-6 rounded-full border-2 border-[#121316] bg-[#1a1c20] overflow-hidden">
                      <img src={`https://picsum.photos/seed/team${project.id}${i}/50/50`} alt="Team" className="w-full h-full object-cover" />
                    </div>
                  ))}
                  {project.team > 3 && (
                    <div className="w-6 h-6 rounded-full border-2 border-[#121316] bg-[#1a1c20] flex items-center justify-center text-[8px] font-medium text-stone-300">
                      +{project.team - 3}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Actions */}
              <div className="col-span-1 w-full md:w-auto flex justify-end">
                <button className="p-2 text-stone-500 hover:text-white hover:bg-white/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export { DashboardView, ProjectManagementView, CharacterDesignView, ScriptCreationView, VisualGenerationView, KnowledgeQAView };
