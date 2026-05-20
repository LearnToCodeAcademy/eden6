import React, { useEffect, useState } from 'react';
import { useLocation, useParams } from 'wouter';
import { ArrowLeft, BookOpen, List, Grid3x3 } from 'lucide-react';
import { getChaptersByNovel, updateChapter } from '../database/chapterDB';
import { generateChapterTitle } from '../services/chapterService';
import { formatDate } from '../core/utils';
import type { Chapter } from '../database/db';

type ViewMode = 'list' | 'category';

function ChapterCard({ chapter, onBranch }: { chapter: Chapter; onBranch?: (ch: Chapter) => void }) {
  return (
    <div className="px-4 py-4 border-b border-white/[0.06]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-blue-400">Ch. {chapter.chapter_number}</span>
            <span className="text-xs text-gray-600">{formatDate(chapter.created_at)}</span>
          </div>
          <p className="text-sm font-semibold text-white truncate">
            {chapter.title ?? 'Generating title…'}
          </p>
          {chapter.summary && (
            <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
              {chapter.summary}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5 flex-shrink-0">
          <button className="text-xs px-3 py-1.5 rounded-lg bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10 transition-colors">
            Read
          </button>
          {onBranch && (
            <button
              onClick={() => onBranch(chapter)}
              className="text-xs px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-600/30 hover:bg-blue-600/30 transition-colors"
            >
              Branch
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ChapterHistoryScreen() {
  const [, navigate] = useLocation();
  const params = useParams<{ novelId: string }>();
  const novelId = parseInt(params.novelId ?? '0');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [generatingTitles, setGeneratingTitles] = useState(false);

  useEffect(() => {
    if (!novelId) return;
    getChaptersByNovel(novelId).then(async (chs) => {
      setChapters(chs);
      // Auto-generate missing titles
      const missing = chs.filter(c => !c.title || c.title.startsWith('Chapter ') || c.title === 'Prologue' || c.title === 'In progress...');
      if (missing.length > 0) {
        setGeneratingTitles(true);
        for (const ch of missing) {
          try {
            const title = await generateChapterTitle(novelId, 'main');
            if (ch.id) {
              await updateChapter(ch.id, { title });
              setChapters(prev => prev.map(p => p.id === ch.id ? { ...p, title } : p));
            }
          } catch {}
        }
        setGeneratingTitles(false);
      }
    });
  }, [novelId]);

  const groupedChapters = React.useMemo(() => {
    if (viewMode !== 'category') return null;
    const groups: Record<string, Chapter[]> = {};
    [...chapters].reverse().forEach(ch => {
      const groupKey = ch.chapter_number <= 5 ? 'Arc I — Beginning' :
                       ch.chapter_number <= 10 ? 'Arc II — Rising Action' :
                       ch.chapter_number <= 15 ? 'Arc III — Climax' :
                       `Arc ${Math.ceil(ch.chapter_number / 5)} — Continuation`;
      if (!groups[groupKey]) groups[groupKey] = [];
      groups[groupKey].push(ch);
    });
    return groups;
  }, [chapters, viewMode]);

  const handleBranch = (ch: Chapter) => {
    navigate(`/timeline/${novelId}`);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#080812]">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-800">
        <button onClick={() => navigate(-1 as any)} className="text-gray-400 hover:text-white">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-white font-bold text-lg flex-1">Chapter History</h1>
        {generatingTitles && (
          <span className="text-gray-500 text-xs">Generating titles…</span>
        )}
        <div className="flex gap-1">
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-blue-700 text-white' : 'text-gray-500 hover:text-gray-300'}`}
          >
            <List size={16} />
          </button>
          <button
            onClick={() => setViewMode('category')}
            className={`p-2 rounded-lg transition-colors ${viewMode === 'category' ? 'bg-blue-700 text-white' : 'text-gray-500 hover:text-gray-300'}`}
          >
            <Grid3x3 size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {chapters.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <BookOpen size={48} className="mx-auto mb-3 opacity-30" />
            <p>No chapters completed yet</p>
            <p className="text-xs mt-1 text-gray-600">Complete scenes to generate chapters</p>
          </div>
        ) : viewMode === 'list' ? (
          <div>
            {[...chapters].reverse().map(ch => (
              <ChapterCard key={ch.id} chapter={ch} onBranch={handleBranch} />
            ))}
          </div>
        ) : (
          <div>
            {groupedChapters && Object.entries(groupedChapters).map(([group, chs]) => (
              <div key={group}>
                <div className="px-4 pt-4 pb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-500">{group}</p>
                </div>
                {chs.map(ch => (
                  <ChapterCard key={ch.id} chapter={ch} onBranch={handleBranch} />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
