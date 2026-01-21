import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Disc, Sparkles, Plus, Radio, ListMusic, FileText, X, Settings2, Battery, Wifi, Minimize2, Trash2, Search, ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

import { Tape } from './components/Tape';
import { Controls } from './components/Controls';
import { Tape as TapeType, Article, PlayerState } from './types';
import { generateBlogTrack, getRandomCover } from './services/geminiService';
import { loadInitialTapesFromContent } from './services/contentLoader';

// --- Types & Constants for Physics ---
interface TapePhysics {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  zIndex: number;
}

const BOUNCE_DAMPING = 0.8;
const DRAG_FRICTION = 0.95;
const VELOCITY_LIMIT = 0.5; // Max auto-float speed

// Helper to strip markdown
const stripMarkdown = (markdown: string) => {
  if (!markdown) return '';
  return markdown
    .replace(/#+\s/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`{3}[\s\S]*?`{3}/g, '代码块已省略。')
    .replace(/`/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/>/g, '')
    .replace(/[-*]\s/g, '');
};

// Helper to format date (YYYY-MM-DD -> YYYY年M月D日)
const formatDate = (dateStr?: string): string => {
  if (!dateStr) return '';
  try {
    const [year, month, day] = dateStr.split('-');
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${months[parseInt(month) - 1]} ${parseInt(day)}, ${year}`;
  } catch {
    return dateStr;
  }
};

const App = () => {
  // --- Data State ---
  const [tapes, setTapes] = useState<TapeType[]>(() => loadInitialTapesFromContent());
  
  // --- Physics State ---
  const [physics, setPhysics] = useState<Record<string, TapePhysics>>({});
  const [dragState, setDragState] = useState<{ id: string | null, offsetX: number, offsetY: number, lastX: number, lastY: number }>({ 
    id: null, offsetX: 0, offsetY: 0, lastX: 0, lastY: 0 
  });
  const [isDragging, setIsDragging] = useState(false); // Distinction between click and drag
  const requestRef = useRef<number | null>(null);
  
  // --- Player State ---
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false); // New state for exit animation
  const [currentTapeId, setCurrentTapeId] = useState<string | null>(null);
  const [activeArticleIndex, setActiveArticleIndex] = useState<number>(0);
  const [playerState, setPlayerState] = useState<PlayerState>(PlayerState.IDLE);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'article'>('list');
  
  // --- Generator State ---
  const [isGenerating, setIsGenerating] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [showGenerator, setShowGenerator] = useState(false);

  // --- Search State ---
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // --- Refs ---
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Derived state
  const currentTape = tapes.find(t => t.id === currentTapeId) || null;
  const currentArticle = currentTape ? currentTape.items[activeArticleIndex] : null;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasSearchQuery = normalizedQuery.length > 0;

  const matchingTapes = hasSearchQuery
    ? tapes.filter(tape => tape.title.toLowerCase().includes(normalizedQuery))
    : [];

  const matchingArticles = hasSearchQuery
    ? tapes.flatMap(tape =>
        tape.items
          .filter(article => article.title.toLowerCase().includes(normalizedQuery))
          .map(article => ({
            tapeId: tape.id,
            tapeTitle: tape.title,
            article,
          }))
      )
    : [];

  // --- 1. Initialize Physics Positions ---
  useEffect(() => {
    const initialPhysics: Record<string, TapePhysics> = {};
    tapes.forEach((tape, i) => {
      // If physics already exist (e.g. from adding new tape), preserve or init
      if (physics[tape.id]) {
         initialPhysics[tape.id] = physics[tape.id];
         return;
      }
      initialPhysics[tape.id] = {
        id: tape.id,
        x: Math.random() * (window.innerWidth - 220),
        y: Math.random() * (window.innerHeight - 320),
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        rotation: (Math.random() - 0.5) * 45,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        zIndex: i + 1,
      };
    });
    setPhysics(prev => ({...prev, ...initialPhysics}));
  }, [tapes.length]); // Only re-run if tape count changes (roughly)

  // --- 2. Animation Loop ---
  const animate = useCallback(() => {
    setPhysics(prevPhysics => {
      const nextPhysics = { ...prevPhysics };
      let changed = false;

      Object.keys(nextPhysics).forEach(key => {
        const p = nextPhysics[key];
        
        // If this item is being dragged, do not update via physics
        if (dragState.id === p.id) return;

        let { x, y, vx, vy, rotation, rotationSpeed } = p;

        // Apply Velocity
        x += vx;
        y += vy;
        rotation += rotationSpeed;

        // Wall Bouncing
        const width = 220; // Case Width
        const height = 320; // Case Height
        const maxX = window.innerWidth - width;
        const maxY = window.innerHeight - height;

        if (x <= 0) { x = 0; vx *= -1; }
        if (x >= maxX) { x = maxX; vx *= -1; }
        if (y <= 0) { y = 0; vy *= -1; }
        if (y >= maxY) { y = maxY; vy *= -1; }

        // Rotation limits
        if (rotation > 45 || rotation < -45) rotationSpeed *= -1;

        // Friction (slow down naturally if moving fast)
        // Keep a minimum movement so they don't stop completely
        if (Math.abs(vx) > VELOCITY_LIMIT) vx *= 0.99;
        if (Math.abs(vy) > VELOCITY_LIMIT) vy *= 0.99;

        // Update if changed
        if (x !== p.x || y !== p.y || rotation !== p.rotation) {
            nextPhysics[key] = { ...p, x, y, vx, vy, rotation, rotationSpeed };
            changed = true;
        }
      });

      return changed ? nextPhysics : prevPhysics;
    });

    requestRef.current = requestAnimationFrame(animate);
  }, [dragState.id]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  // --- 3. Interaction Handlers ---

  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const p = physics[id];
    if (!p) return;

    // Bring to front
    const maxZ = Math.max(0, ...Object.values(physics).map((o: TapePhysics) => o.zIndex));
    setPhysics(prev => ({
        ...prev,
        [id]: { ...prev[id], zIndex: maxZ + 1 }
    }));

    setIsDragging(false);
    setDragState({
        id,
        offsetX: e.clientX - p.x,
        offsetY: e.clientY - p.y,
        lastX: e.clientX,
        lastY: e.clientY
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragState.id) return;

    const dx = e.clientX - dragState.lastX;
    const dy = e.clientY - dragState.lastY;

    // Determine if it's a drag or a click
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        setIsDragging(true);
    }

    setPhysics(prev => ({
        ...prev,
        [dragState.id!]: {
            ...prev[dragState.id!],
            x: e.clientX - dragState.offsetX,
            y: e.clientY - dragState.offsetY,
            // Add "throw" velocity
            vx: dx * 0.5,
            vy: dy * 0.5
        }
    }));

    setDragState(prev => ({ ...prev, lastX: e.clientX, lastY: e.clientY }));
  }, [dragState]);

  const handleMouseUp = useCallback(() => {
    setDragState(prev => ({ ...prev, id: null }));
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handleTapeClick = (id: string) => {
    if (isDragging) return; // Ignore if it was a drag action
    setCurrentTapeId(id);
    setIsPlayerOpen(true);
    setIsClosing(false); // Reset closing state
    setActiveArticleIndex(0);
    setViewMode('list');
    setPlayerState(PlayerState.IDLE);
    synthRef.current.cancel();
  };

  const handleOpenArticleFromSearch = (tapeId: string, articleId: string) => {
    const tape = tapes.find(t => t.id === tapeId);
    if (!tape) return;

    const index = tape.items.findIndex(item => item.id === articleId);
    if (index === -1) return;

    setCurrentTapeId(tapeId);
    setIsPlayerOpen(true);
    setIsClosing(false);
    setActiveArticleIndex(index);
    setViewMode('article');
    setPlayerState(PlayerState.IDLE);
    synthRef.current.cancel();
    setShowPlaylist(false);
    setShowSearch(false);
  };

  // --- 4. Player Logic (Audio & Scroll) ---
  useEffect(() => {
    const synth = synthRef.current;
    if (scrollContainerRef.current && playerState === PlayerState.IDLE) {
       scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (playerState === PlayerState.PLAYING) {
      if (synth.paused && synth.speaking) {
         synth.resume();
      } 
      else if (!synth.speaking && currentArticle) {
         const textToRead = stripMarkdown(currentArticle.content);
         const utterance = new SpeechSynthesisUtterance(textToRead);
         utterance.rate = 1.0; 
         utterance.pitch = 1.0;
         const voices = synth.getVoices();
         const preferredVoice = voices.find(v => (v.lang.startsWith('zh') || v.name.includes('CN')));
         if (preferredVoice) utterance.voice = preferredVoice;
         utterance.onend = () => setPlayerState(PlayerState.IDLE);
         utteranceRef.current = utterance;
         synth.speak(utterance);
      }
    } else if (playerState === PlayerState.PAUSED && synth.speaking) {
      synth.pause();
    } else if (playerState === PlayerState.IDLE) {
      synth.cancel();
    }

    let scrollInterval: ReturnType<typeof setInterval>;
    if (playerState === PlayerState.PLAYING && scrollContainerRef.current) {
      scrollInterval = setInterval(() => {
        if (scrollContainerRef.current) {
            if (scrollContainerRef.current.scrollTop + scrollContainerRef.current.clientHeight < scrollContainerRef.current.scrollHeight) {
                 // Simulate paper moving up (content scrolling)
                 scrollContainerRef.current.scrollTop += 1;
            }
        }
      }, 80); 
    }
    return () => clearInterval(scrollInterval);
  }, [playerState, currentArticle]);

  // Player controls
  const handlePlayPause = () => setPlayerState(prev => prev === PlayerState.PLAYING ? PlayerState.PAUSED : PlayerState.PLAYING);
  const handleStop = () => { setPlayerState(PlayerState.IDLE); if (scrollContainerRef.current) scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' }); };
  
  const handleClosePlayer = () => { 
    setIsClosing(true);
    // Wait for animation to finish before unmounting
    setTimeout(() => {
      setIsPlayerOpen(false);
      setIsClosing(false);
      setPlayerState(PlayerState.IDLE);
      synthRef.current.cancel(); 
    }, 300);
  };

  const handleNext = () => { if (currentTape && activeArticleIndex < currentTape.items.length - 1) { synthRef.current.cancel(); setActiveArticleIndex(p => p + 1); setPlayerState(PlayerState.IDLE); }};
  const handlePrev = () => { if (activeArticleIndex > 0) { synthRef.current.cancel(); setActiveArticleIndex(p => p - 1); setPlayerState(PlayerState.IDLE); }};
  
  const handleSelectArticle = (index: number) => { 
    if (index !== activeArticleIndex || viewMode !== 'article') { 
      synthRef.current.cancel(); 
      setActiveArticleIndex(index); 
      setViewMode('article');
      setPlayerState(PlayerState.IDLE); 
    }
  };

  // Generator
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;
    setIsGenerating(true);
    try {
      const newArticle = await generateBlogTrack(newTopic);
      const generatedTapeId = 'generated-tape';
      let newTapes = [...tapes];
      const existingTapeIndex = newTapes.findIndex(t => t.id === generatedTapeId);
      if (existingTapeIndex >= 0) {
          newTapes[existingTapeIndex] = { ...newTapes[existingTapeIndex], items: [newArticle, ...newTapes[existingTapeIndex].items] };
      } else {
          newTapes = [ { 
              id: generatedTapeId, 
              title: "AI 生成信号", 
              color: "#ff4d4d", 
              description: "来自机器的合成思维。", 
              items: [newArticle],
              cover: getRandomCover() // Assign random cover
          }, ...newTapes ];
      }
      setTapes(newTapes);
      setNewTopic('');
      setShowGenerator(false);
    } catch (error) { alert("合成失败。"); } finally { setIsGenerating(false); }
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-deck-900 bg-grid selection:bg-deck-accent selection:text-deck-accentText">
      
      {/* --- BACKGROUND: FLOATING TAPES --- */}
      <div className="absolute inset-0 z-0">
          {tapes.map(tape => {
              const p = physics[tape.id];
              if (!p) return null;
              return (
                <Tape
                    key={tape.id}
                    tape={tape}
                    variant="list"
                    isActive={currentTapeId === tape.id && playerState === PlayerState.PLAYING}
                    onMouseDown={(e) => handleMouseDown(e, tape.id)}
                    onClick={(e) => handleTapeClick(tape.id)}
                    style={{
                        transform: `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rotation}deg)`,
                        zIndex: p.zIndex,
                    }}
                />
              );
          })}
      </div>

      {/* --- UI: HEADER & TOOLS --- */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-10 pointer-events-none">
          <div className="bg-white/80 backdrop-blur border border-gray-200 p-3 rounded-2xl shadow-sm pointer-events-auto">
                <h1 className="text-xl font-bold tracking-tight text-gray-900 leading-none">
                    GROW<span className="text-deck-accentHover">PAL</span>.FM
                </h1>
                <p className="text-[10px] text-gray-400 font-mono tracking-widest mt-1">INTERACTIVE DESK</p>
          </div>

          <div className="flex flex-col items-end gap-2 pointer-events-auto">
                <div className="flex flex-col items-end gap-2">
                    <div className="flex gap-2">
                        <button 
                            onClick={() => {
                              setShowGenerator(!showGenerator);
                              if (!showGenerator) {
                                setShowSearch(false);
                              }
                            }}
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border shadow-lg
                                ${showGenerator ? 'bg-deck-accent text-deck-accentText border-deck-accentHover' : 'bg-white hover:bg-gray-50 text-gray-500 border-gray-200'}
                            `}
                        >
                            <Plus size={20} />
                        </button>

                        <button
                            onClick={() => {
                              setShowSearch(!showSearch);
                              if (!showSearch) {
                                setShowGenerator(false);
                              }
                            }}
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border shadow-lg
                                ${showSearch ? 'bg-deck-accent text-deck-accentText border-deck-accentHover' : 'bg-white hover:bg-gray-50 text-gray-500 border-gray-200'}
                            `}
                        >
                            <Search size={18} />
                        </button>
                    </div>

                    {showGenerator && (
                        <div className="w-64 bg-white/90 backdrop-blur border border-gray-200 rounded-2xl p-4 shadow-xl animate-in slide-in-from-right-2">
                            <form onSubmit={handleGenerate} className="space-y-3">
                                <label className="text-[10px] font-mono text-gray-400 uppercase tracking-wider flex items-center gap-1">
                                    <Sparkles size={10} />
                                    Generate New Tape
                                </label>
                                <input 
                                    type="text" 
                                    value={newTopic}
                                    onChange={(e) => setNewTopic(e.target.value)}
                                    placeholder="Topic..."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-deck-accent focus:outline-none transition-all"
                                />
                                <button 
                                    type="submit" 
                                    disabled={isGenerating}
                                    className="w-full bg-black text-white px-4 py-2 rounded-lg font-bold text-xs hover:bg-gray-800 disabled:opacity-50 transition-colors"
                                >
                                    {isGenerating ? "Synthesizing..." : "Create"}
                                </button>
                            </form>
                        </div>
                    )}

                    {showSearch && (
                        <div className="w-80 max-w-[90vw] bg-white/95 backdrop-blur border border-gray-200 rounded-2xl p-4 shadow-xl animate-in slide-in-from-right-2">
                            <div className="flex items-center justify-between mb-3">
                                <label className="text-[10px] font-mono text-gray-400 uppercase tracking-wider flex items-center gap-1">
                                    <Search size={10} />
                                    全局搜索
                                </label>
                                <button
                                  className="text-gray-400 hover:text-gray-600"
                                  onClick={() => {
                                    setShowSearch(false);
                                    setSearchQuery('');
                                  }}
                                >
                                  <X size={14} />
                                </button>
                            </div>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="搜索合集或文章标题..."
                                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-deck-accent focus:outline-none transition-all mb-3"
                            />

                            {hasSearchQuery ? (
                              <div className="space-y-3 max-h-72 overflow-y-auto pr-1 text-sm">
                                  <div>
                                      <div className="text-[10px] font-mono text-gray-400 uppercase tracking-wider mb-1">合集</div>
                                      {matchingTapes.length === 0 ? (
                                        <div className="text-xs text-gray-400">没有匹配的合集</div>
                                      ) : (
                                        <ul className="space-y-1">
                                            {matchingTapes.map(tape => (
                                              <li key={tape.id}>
                                                <button
                                                  className="w-full text-left px-2 py-1 rounded hover:bg-gray-100 flex items-center justify-between"
                                                  onClick={() => {
                                                    handleTapeClick(tape.id);
                                                    setShowSearch(false);
                                                  }}
                                                >
                                                  <span className="truncate">{tape.title}</span>
                                                  <span className="text-[10px] text-gray-400">{tape.items.length} 篇</span>
                                                </button>
                                              </li>
                                            ))}
                                        </ul>
                                      )}
                                  </div>

                                  <div className="h-px bg-gray-100" />

                                  <div>
                                      <div className="text-[10px] font-mono text-gray-400 uppercase tracking-wider mb-1">文章</div>
                                      {matchingArticles.length === 0 ? (
                                        <div className="text-xs text-gray-400">没有匹配的文章</div>
                                      ) : (
                                        <ul className="space-y-1">
                                            {matchingArticles.map(({ tapeId, tapeTitle, article }) => (
                                              <li key={`${tapeId}-${article.id}`}>
                                                <button
                                                  className="w-full text-left px-2 py-1 rounded hover:bg-gray-100 flex flex-col"
                                                  onClick={() => handleOpenArticleFromSearch(tapeId, article.id)}
                                                >
                                                  <span className="truncate">{article.title}</span>
                                                  <span className="text-[10px] text-gray-400 truncate">合集：{tapeTitle}</span>
                                                </button>
                                              </li>
                                            ))}
                                        </ul>
                                      )}
                                  </div>
                              </div>
                            ) : (
                              <div className="text-xs text-gray-400">输入关键词以搜索合集和文章标题。</div>
                            )}
                        </div>
                    )}
                </div>
          </div>
      </div>


      {/* --- PLAYER VIEW (Full Overlay) --- */}
      {(isPlayerOpen || isClosing) && currentTape && (
         <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none p-4 md:p-12 overflow-hidden">
             
             {/* Backdrop */}
             <div 
                className={`absolute inset-0 pointer-events-auto overflow-hidden ${isClosing ? 'animate-fade-out' : 'animate-fade-in'}`}
                onClick={handleClosePlayer}
             >
                 {/* Background Image Layer */}
                 <div 
                    className="absolute inset-0 bg-cover bg-center transform scale-110"
                    style={{ 
                        backgroundImage: currentTape.cover ? `url(${currentTape.cover})` : 'none',
                    }}
                 ></div>
                 <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-3xl"></div>
                 <div className="absolute inset-0 bg-black/30"></div>
             </div>

             {/* Main Layout Container (Separated) */}
             <div className={`
                relative w-full h-full flex flex-col md:flex-row gap-8 lg:gap-16
                ${isClosing ? 'animate-modal-out' : 'animate-modal-in'}
             `}>
                  
                  {/* LEFT COLUMN: Walkman & Controls */}
                  <div className="w-full md:w-[30%] lg:w-[25%] h-full flex flex-col items-center justify-center pointer-events-auto shrink-0">
                       <div className="w-full max-w-sm flex flex-col gap-8">
                            
                            {/* The Walkman Object */}
                            <div className="relative group">
                                <Tape tape={currentTape} variant="player" isActive={playerState === PlayerState.PLAYING} />
                            </div>

                            {/* Control Deck (Detached) */}
                            <div className="bg-deck-plate rounded-[32px] p-8 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] border border-white/40 space-y-8">
                                 {/* VU Meter / Display */}
                                 <div className="bg-[#0a0a0a] rounded-2xl p-6 border border-white/10 shadow-inner">
                                      <div className="flex justify-between items-center mb-4">
                                           <div className="flex items-center gap-3">
                                                <div className={`w-3 h-3 rounded-full ${playerState === PlayerState.PLAYING ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse' : 'bg-red-900'}`}></div>
                                                <span className="text-[11px] font-mono text-gray-500 uppercase tracking-[0.2em] font-bold">Signal</span>
                                           </div>
                                           <div className="font-mono text-[12px] text-deck-accentHover font-black tracking-tighter">
                                                T-{String(activeArticleIndex + 1).padStart(2, '0')} / {String(currentTape.items.length).padStart(2, '0')}
                                           </div>
                                      </div>
                                      <div className="flex gap-1.5 h-12 items-end px-1">
                                           {[...Array(20)].map((_, i) => (
                                                <div 
                                                     key={i} 
                                                     className={`flex-1 rounded-t-sm transition-all duration-100 ${i > 16 ? 'bg-red-500/80' : 'bg-deck-accent/80'}`}
                                                     style={{ 
                                                          height: playerState === PlayerState.PLAYING 
                                                               ? `${25 + Math.random() * 75}%` 
                                                               : '4px' 
                                                     }}
                                                ></div>
                                           ))}
                                      </div>
                                 </div>

                                 {/* Mechanical Buttons */}
                                 <div className="scale-110 transform-gpu">
                                      <Controls 
                                           isPlaying={playerState === PlayerState.PLAYING} 
                                           onPlayPause={handlePlayPause}
                                           onEject={handleClosePlayer}
                                           onStop={handleStop}
                                           onNext={handleNext}
                                           onPrev={handlePrev}
                                           hasTrack={true}
                                           onTogglePlaylist={() => setShowPlaylist(!showPlaylist)}
                                           showPlaylist={showPlaylist}
                                      />
                                 </div>
                            </div>

                            {/* Additional Deck Info */}
                            <div className="px-8 flex justify-between items-center text-[10px] font-mono text-white/30 uppercase tracking-[0.4em] font-bold">
                                 <span>High Bias</span>
                                 <div className="flex gap-1">
                                      <div className="w-1.5 h-1.5 rounded-full bg-white/20"></div>
                                      <div className="w-1.5 h-1.5 rounded-full bg-white/20"></div>
                                 </div>
                                 <span>Stereo</span>
                            </div>
                       </div>
                  </div>

                  {/* RIGHT COLUMN: Redesigned Liner Notes / J-Card Style */}
                  <div className="flex-1 min-w-0 pointer-events-auto h-full overflow-hidden flex flex-col pl-2 pb-2">
                       <div className="h-full bg-[#f4f4f0] rounded-none shadow-[1px_1px_0_#dcdcd9,2px_2px_0_#dcdcd9,3px_3px_0_#dcdcd9,4px_4px_0_#dcdcd9,5px_5px_0_#dcdcd9,6px_6px_0_#dcdcd9,0_15px_30px_rgba(0,0,0,0.3)] border-l border-t border-white/60 border-r border-b border-black/5 overflow-hidden flex flex-col relative transform-gpu">
                            
                            {/* Paper Folds & Texture */}
                            <div className="absolute inset-0 pointer-events-none z-10">
                                 <div className="absolute inset-y-0 left-1/2 w-px bg-black/[0.03] shadow-[0_0_15px_rgba(0,0,0,0.05)]"></div>
                                 <div className="absolute inset-x-0 top-1/3 h-px bg-black/[0.03] shadow-[0_0_15px_rgba(0,0,0,0.05)]"></div>
                                 <div className="absolute inset-x-0 top-2/3 h-px bg-black/[0.03] shadow-[0_0_15px_rgba(0,0,0,0.05)]"></div>
                                 <div className="absolute inset-0 opacity-40 bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')]"></div>
                                 <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/[0.05]"></div>
                            </div>

                            {/* --- VIEW MODE: LIST --- */}
                            {viewMode === 'list' && (
                                <div className="flex-1 overflow-y-auto retro-scrollbar relative z-0 flex flex-col">
                                    {/* Header Section */}
                                    <header className="p-10 md:p-16 border-b-[3px] border-black/90 flex flex-col md:flex-row justify-between items-end gap-8 bg-white/30">
                                        <div className="font-['MiSans-Bold'] text-6xl md:text-8xl leading-[0.85] uppercase tracking-[-0.05em] text-black">
                                            <div className="flex flex-col">
                                                <span>{currentTape.title.split(' ')[0]}</span>
                                                <span className="text-black/40">{currentTape.title.split(' ').slice(1).join(' ')}</span>
                                            </div>
                                        </div>
                                        <div className="flex gap-10 font-['MiSans-Bold'] text-[10px] tracking-[0.2em] uppercase text-black/60">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-black/30">ISSUE</span>
                                                <span>VOL. {String(currentTape.items.length).padStart(3, '0')}</span>
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-black/30">SIDE</span>
                                                <span>A / B</span>
                                            </div>
                                        </div>
                                    </header>

                                    {/* Panels Section */}
                                    <div className="p-6 md:p-10 space-y-1">
                                        {currentTape.items.map((item, idx) => (
                                            <section 
                                                key={item.id} 
                                                onClick={() => handleSelectArticle(idx)}
                                                className={`group relative grid grid-cols-1 ${item.cover ? 'md:grid-cols-[200px_1fr_300px]' : 'md:grid-cols-[200px_1fr]'} gap-8 p-10 border-t-2 border-black/90 hover:bg-black/[0.02] cursor-pointer transition-all duration-500 overflow-hidden`}
                                            >
                                                {/* Panel Fold Shadow */}
                                                <div className="absolute inset-0 bg-gradient-to-b from-black/[0.02] to-transparent pointer-events-none h-4"></div>
                                                
                                                {/* Sidebar Info */}
                                                <div className="flex flex-col justify-between">
                                                    <div>
                                                        <span className="font-['DelaGothicOne'] text-5xl mb-4 block text-black/10 group-hover:text-black transition-colors duration-500">
                                                            {String(idx + 1).padStart(2, '0')}
                                                        </span>
                                                        <h2 className="font-['MiSans-Bold'] text-2xl leading-tight uppercase mb-4 break-words">
                                                            {item.title}
                                                        </h2>
                                                    </div>
                                                    <div className="font-['MiSans-Bold'] text-[9px] tracking-[0.1em] text-black/40 space-y-1 mt-auto">
                                                        <p>DURATION: {item.duration}</p>
                                                        <p>AUTHOR: {item.author.toUpperCase()}</p>
                                                    </div>
                                                </div>

                                                {/* Preview Text */}
                                                <div className={`font-['MiSans-Regular'] text-[13px] leading-relaxed text-black/70 ${item.cover ? 'columns-2' : ''} gap-8 text-justify`}>
                                                    <p className="mb-4">
                                                        {stripMarkdown(item.content).substring(0, 50)}...
                                                    </p>
                                                    <div className="inline-flex items-center gap-2 text-deck-accentHover font-black uppercase text-[10px] mt-4">
                                                        READ FULL TRACK <i className="ri-arrow-right-line"></i>
                                                    </div>
                                                </div>

                                                {/* Thumbnail Area */}
                                                {item.cover && (
                                                    <div className="relative overflow-hidden border border-black/10 grayscale group-hover:grayscale-0 transition-all duration-700 aspect-[4/3] md:aspect-auto">
                                                        <img 
                                                            src={item.cover} 
                                                            className="w-full h-full object-cover scale-110 group-hover:scale-100 transition-transform duration-700" 
                                                            alt="" 
                                                        />
                                                        <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors"></div>
                                                    </div>
                                                )}
                                            </section>
                                        ))}
                                    </div>

                                    {/* Footer */}
                                    <footer className="mt-auto p-10 md:p-16 border-t-[3px] border-black/90 flex flex-col md:flex-row justify-between items-center gap-8 bg-white/30">
                                        <div className="flex items-center gap-6">
                                            <div className="w-12 h-12 rounded-full border-2 border-black flex items-center justify-center">
                                                <div className="w-3 h-3 bg-black rounded-full"></div>
                                            </div>
                                            <div className="h-[2px] w-24 bg-black"></div>
                                            <div className="w-12 h-12 rounded-full border-2 border-black flex items-center justify-center">
                                                <div className="w-3 h-3 bg-black rounded-full"></div>
                                            </div>
                                        </div>
                                        <div className="font-['MiSans-Bold'] text-[10px] text-black/40 uppercase tracking-[0.5em] text-center">
                                            © {new Date().getFullYear()} RETRODECK SIGNAL CORP.
                                        </div>
                                        <div className="flex flex-col items-center">
                                            <div className="flex gap-[2px] h-10 items-end">
                                                <div className="w-[2px] h-full bg-black"></div>
                                                <div className="w-[4px] h-full bg-black"></div>
                                                <div className="w-[1px] h-full bg-black"></div>
                                                <div className="w-[3px] h-full bg-black"></div>
                                                <div className="w-[1px] h-full bg-black"></div>
                                                <div className="w-[2px] h-full bg-black"></div>
                                                <div className="w-[5px] h-full bg-black"></div>
                                                <div className="w-[1px] h-full bg-black"></div>
                                                <div className="w-[2px] h-full bg-black"></div>
                                                <div className="w-[3px] h-full bg-black"></div>
                                            </div>
                                            <span className="font-mono text-[8px] mt-1 tracking-[0.2em]">{currentTape.id.toUpperCase()}</span>
                                        </div>
                                    </footer>
                                </div>
                            )}

                            {/* --- VIEW MODE: ARTICLE --- */}
                            {viewMode === 'article' && (
                                <div className="flex-1 relative z-0 flex flex-col bg-white overflow-hidden">
                                    {/* Paper Container - Moves Up/Down */}
                                    <div 
                                        ref={scrollContainerRef}
                                        className="flex-1 overflow-y-auto retro-scrollbar flex flex-col bg-white"
                                        style={{ scrollBehavior: 'smooth' }}
                                    >
                                        <div style={{ position: 'relative' }}>
                                            <div className="absolute top-6 left-6 w-4 h-4 rounded-full bg-[#ccc] shadow-inner flex items-center justify-center"><div className="w-2 h-[1px] bg-black/20 rotate-45"></div></div>
                                            <div className="absolute top-6 right-6 w-4 h-4 rounded-full bg-[#ccc] shadow-inner flex items-center justify-center"><div className="w-2 h-[1px] bg-black/20 -rotate-45"></div></div>
                                            <div className="h-4 w-full bg-[repeating-linear-gradient(45deg,#1a1a1a,#1a1a1a_10px,#fff_10px,#fff_20px)] border-b-2 border-black"></div>
                                        </div>

                                        <header className="p-10 md:p-20 text-center relative border-b-4 border-black bg-[#f7f7f5]">
                                            <button 
                                                onClick={() => setViewMode('list')}
                                                className="absolute top-10 left-10 p-4 hover:bg-black/5 rounded-full transition-colors group flex items-center gap-2"
                                            >
                                                <ArrowLeft size={24} className="group-hover:-translate-x-1 transition-transform" />
                                                <span className="font-['MiSans-Bold'] text-[10px] uppercase tracking-widest">Back to Tracks</span>
                                            </button>

                                            <div className="bg-[#ffcc00] border border-dashed border-black px-4 py-2 font-['DelaGothicOne'] text-xs absolute top-10 right-10 rotate-6 shadow-md">
                                                MASTER SIGNAL
                                            </div>

                                            <div className="flex justify-center items-center gap-4 font-['MiSans-Bold'] text-xs text-black/50 uppercase tracking-[0.2em] mb-8">
                                                <span><i className="ri-user-3-fill"></i> {currentArticle?.author}</span>
                                                <span className="w-1.5 h-1.5 bg-black rounded-full"></span>
                                                <span><i className="ri-calendar-fill"></i> {formatDate(currentArticle?.date)}</span>
                                                <span className="w-1.5 h-1.5 bg-black rounded-full"></span>
                                                <span><i className="ri-time-fill"></i> {currentArticle?.duration}</span>
                                            </div>

                                            <h1 className="font-['DelaGothicOne'] text-5xl md:text-7xl lg:text-8xl leading-[0.95] uppercase tracking-[-0.04em] text-black mb-10 drop-shadow-sm">
                                                {currentArticle?.title}
                                            </h1>

                                            <div className="flex justify-center gap-10 text-3xl text-black/20">
                                                <i className="ri-rewind-fill"></i>
                                                <i className="ri-play-fill text-black/60"></i>
                                                <i className="ri-speed-fill"></i>
                                                <i className="ri-record-circle-fill"></i>
                                            </div>
                                        </header>

                                        <div className="flex-1 flex flex-col relative isolate">
                                            {/* Lyrics Sheet Fold Lines */}
                                            <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                                                {/* Vertical Center Fold */}
                                                <div className="absolute top-0 bottom-0 left-1/2 w-px bg-gradient-to-b from-transparent via-black/10 to-transparent shadow-[1px_0_5px_rgba(0,0,0,0.1)]"></div>
                                                
                                                {/* Horizontal Folds (Thirds) */}
                                                <div className="absolute left-0 right-0 top-1/3 h-px bg-gradient-to-r from-transparent via-black/10 to-transparent shadow-[0_1px_5px_rgba(0,0,0,0.1)]"></div>
                                                <div className="absolute left-0 right-0 top-2/3 h-px bg-gradient-to-r from-transparent via-black/10 to-transparent shadow-[0_1px_5px_rgba(0,0,0,0.1)]"></div>
                                            </div>

                                            {/* Article Content (full width, sidebar removed) */}
                                            <article className="flex-1 p-10 md:p-20 overflow-visible relative z-0">
                                                <div className="max-w-3xl mx-auto prose prose-slate prose-strong:text-black prose-strong:font-['MiSans-Bold']">
                                                    <div className="font-['MiSans-Regular'] text-[16px] leading-[1.8] text-black/80 text-justify [column-count:1] md:[column-count:2] gap-12 mb-16">
                                                        <ReactMarkdown
                                                            components={{
                                                                p: ({node, children}) => {
                                                                    // Apply drop cap to first paragraph
                                                                    const isFirst = node?.position?.start.line === 1;
                                                                    return (
                                                                        <p className={`mb-8 text-indent-[1em] ${isFirst ? 'text-[18px] font-medium leading-relaxed' : ''}`}>
                                                                            {isFirst && <span className="float-left text-7xl font-['DelaGothicOne'] leading-[0.7] mr-4 mt-2 text-black">{children?.toString().charAt(0)}</span>}
                                                                            {isFirst ? children?.toString().substring(1) : children}
                                                                        </p>
                                                                    );
                                                                },
                                                                h2: ({node, children}) => (
                                                                    <div className="flex items-center gap-4 my-12 [column-span:all]">
                                                                        <div className="h-px flex-1 bg-black"></div>
                                                                        <h2 className="font-['DelaGothicOne'] text-2xl uppercase m-0 px-4">{children}</h2>
                                                                        <div className="h-px flex-1 bg-black"></div>
                                                                    </div>
                                                                ),
                                                                blockquote: ({node, children}) => (
                                                                    <blockquote className="[column-span:all] border-y-2 border-black border-l-0 py-12 my-12 text-center bg-[#f7f7f5] rounded-none px-10">
                                                                        <div className="font-['NotoSerifCJKsc-Regular'] text-3xl italic leading-relaxed text-black m-0">{children}</div>
                                                                    </blockquote>
                                                                )
                                                            }}
                                                        >
                                                            {currentArticle?.content || ''}
                                                        </ReactMarkdown>
                                                    </div>

                                                    {/* Collage Section */}
                                                    <div className="[column-span:all] grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-6 h-[400px] mb-16">
                                                        <div className="relative border-2 border-black grayscale overflow-hidden group">
                                                            <img src={currentTape.cover} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" alt="" />
                                                            <div className="absolute bottom-4 left-4 bg-white px-3 py-1 font-['MiSans-Bold'] text-[9px] uppercase tracking-widest border border-black">Reference A.01</div>
                                                        </div>
                                                        <div className="flex flex-col gap-6">
                                                            <div className="flex-1 bg-gray-100 border-2 border-black flex items-center justify-center p-8 text-center relative overflow-hidden">
                                                                <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent,transparent_2px,rgba(0,0,0,0.05)_2px,rgba(0,0,0,0.05)_4px)]"></div>
                                                                <span className="font-['DelaGothicOne'] text-2xl leading-tight text-black relative z-10">REWIND<br/>THE<br/>PAST</span>
                                                            </div>
                                                            <div className="bg-black text-white p-6 font-['MiSans-Bold'] text-[11px] leading-relaxed uppercase tracking-wider">
                                                                "The medium is the message. The constraints of the format shape the art itself."
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </article>
                                        </div>

                                        {/* Article Footer */}
                                        <footer className="mt-auto border-t-4 border-black p-10 md:p-20 flex flex-col md:flex-row justify-between items-start gap-10 bg-[#f0f0eb]">
                                            <div>
                                                <h4 className="font-['DelaGothicOne'] text-sm uppercase mb-6 tracking-widest">Keywords</h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {['#ANALOG', '#DESIGN', '#TYPOGRAPHY', '#RETRO', '#SIGNAL'].map(tag => (
                                                        <span key={tag} className="border border-black px-3 py-1 font-['MiSans-Bold'] text-[10px] text-black tracking-widest">{tag}</span>
                                                    ))}
                                                </div>
                                                <div className="mt-10 font-['MiSans-Regular'] text-[10px] text-black/40 leading-relaxed uppercase tracking-wider">
                                                    © {new Date().getFullYear()} RETRO FORMAT PUBLISHING.<br/>
                                                    DESIGNED FOR PHYSICAL MEDIA.
                                                </div>
                                            </div>
                                            <div className="text-right flex flex-col items-end">
                                                <div className="w-48 h-12 bg-[repeating-linear-gradient(90deg,#1a1a1a,#1a1a1a_2px,transparent_2px,transparent_4px)] mb-2"></div>
                                                <div className="font-['MiSans-Bold'] text-[10px] tracking-[0.4em] mb-6">88902-114-X</div>
                                                <div className="flex gap-6 text-xl text-black/40">
                                                    <i className="ri-facebook-circle-fill hover:text-black transition-colors cursor-pointer"></i>
                                                    <i className="ri-twitter-x-fill hover:text-black transition-colors cursor-pointer"></i>
                                                    <i className="ri-instagram-fill hover:text-black transition-colors cursor-pointer"></i>
                                                </div>
                                            </div>
                                        </footer>

                                        <div className="relative">
                                            <div className="absolute bottom-6 left-6 w-4 h-4 rounded-full bg-[#ccc] shadow-inner flex items-center justify-center"><div className="w-2 h-[1px] bg-black/20 rotate-45"></div></div>
                                            <div className="absolute bottom-6 right-6 w-4 h-4 rounded-full bg-[#ccc] shadow-inner flex items-center justify-center"><div className="w-2 h-[1px] bg-black/20 -rotate-45"></div></div>
                                            <div className="h-4 w-full bg-black"></div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Playlist UI Button removed per design request */}
                        </div>
                  </div>
             </div>
         </div>
      )}

    </div>
  );
};

export default App;
