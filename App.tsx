import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Disc, Sparkles, Plus, Radio, ListMusic, FileText, X, Settings2, Battery, Wifi, Minimize2, Trash2 } from 'lucide-react';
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
    return `${year}年${parseInt(month)}月${parseInt(day)}日`;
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
  
  // --- Generator State ---
  const [isGenerating, setIsGenerating] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [showGenerator, setShowGenerator] = useState(false);

  // --- Refs ---
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Derived state
  const currentTape = tapes.find(t => t.id === currentTapeId) || null;
  const currentArticle = currentTape ? currentTape.items[activeArticleIndex] : null;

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
        x: Math.random() * (window.innerWidth - 300),
        y: Math.random() * (window.innerHeight - 200),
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
        const width = 280; // Tape Width
        const height = 160; // Tape Height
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
    setPlayerState(PlayerState.IDLE);
    synthRef.current.cancel();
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
  const handleSelectArticle = (index: number) => { if (index !== activeArticleIndex) { synthRef.current.cancel(); setActiveArticleIndex(index); setPlayerState(PlayerState.IDLE); }};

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

      {/* --- UI: HEADER & TOOLS (Always visible but unobtrusive) --- */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-10 pointer-events-none">
          <div className="bg-white/80 backdrop-blur border border-gray-200 p-3 rounded-2xl shadow-sm pointer-events-auto">
                <h1 className="text-xl font-bold tracking-tight text-gray-900 leading-none">
                    GROW<span className="text-deck-accentHover">PAL</span>.FM
                </h1>
                <p className="text-[10px] text-gray-400 font-mono tracking-widest mt-1">INTERACTIVE DESK</p>
          </div>

          <div className="flex flex-col items-end gap-2 pointer-events-auto">
                <button 
                    onClick={() => setShowGenerator(!showGenerator)}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border shadow-lg
                        ${showGenerator ? 'bg-deck-accent text-deck-accentText border-deck-accentHover' : 'bg-white hover:bg-gray-50 text-gray-500 border-gray-200'}
                    `}
                >
                    <Plus size={20} />
                </button>
                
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
          </div>
      </div>


      {/* --- PLAYER OVERLAY (Centered Modal) --- */}
      {(isPlayerOpen || isClosing) && currentTape && (
         <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
             
             {/* Backdrop with Cover Image */}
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
                 
                 {/* Glass/Blur Overlay - creates the "frosted" look over the image */}
                 <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-3xl"></div>
                 <div className="absolute inset-0 bg-black/20"></div>
             </div>

             {/* Player Unit */}
             <div className={`
                relative w-full max-w-4xl h-[90vh] bg-deck-plate rounded-[40px] shadow-2xl border border-white/50 flex flex-col overflow-hidden pointer-events-auto 
                ${isClosing ? 'animate-modal-out' : 'animate-modal-in'}
             `}>
                  
                  {/* Top Bar */}
                  <header className="px-6 py-4 flex justify-between items-center bg-white/50 backdrop-blur border-b border-gray-100">
                      <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-lg bg-deck-accent flex items-center justify-center text-deck-accentText">
                              <Disc className={`w-4 h-4 ${playerState === PlayerState.PLAYING ? 'animate-spin-slow' : ''}`} />
                          </div>
                          <div>
                              <h2 className="text-sm font-bold text-gray-900">{currentTape.title}</h2>
                              <p className="text-[10px] text-gray-400 font-mono uppercase">Player Active</p>
                          </div>
                      </div>
                      <div className="flex items-center space-x-2">
                           <button onClick={handleClosePlayer} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
                               <Minimize2 size={18} />
                           </button>
                      </div>
                  </header>

                  {/* Main Content (Screen) */}
                  <div className="flex-1 flex flex-col min-h-0 relative">
                        <div className="flex-1 m-4 md:m-6 mt-2 bg-white rounded-2xl border border-gray-200 shadow-inner overflow-hidden flex flex-col relative">
                            {/* Status */}
                            <div className="bg-[#f0f0f0] border-b border-gray-200 py-2 px-4 flex justify-between items-center z-10 shrink-0">
                                <span className="font-mono text-[10px] text-gray-400">TRK {String(activeArticleIndex + 1).padStart(2, '0')}</span>
                                <span className="font-display text-xs font-bold text-gray-700 truncate">{currentArticle?.title}</span>
                                <span className="font-mono text-xs text-gray-500">{currentArticle?.duration}</span>
                            </div>

                            {/* Scrollable Reader */}
                            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto retro-scrollbar paper-texture relative p-8">
                                <div className="max-w-2xl mx-auto pb-32">
                                     {/* Tape Visual in Player */}
                                     <div className="mb-8 flex justify-center">
                                         <div className="w-full max-w-md">
                                             <Tape tape={currentTape} variant="player" isActive={playerState === PlayerState.PLAYING} />
                                         </div>
                                     </div>

                                     <div className="prose prose-slate prose-headings:font-display prose-headings:font-bold prose-strong:text-deck-accentText max-w-none">
                                          <h1 className="mb-2">{currentArticle?.title}</h1>
                                          <div className="text-xs font-mono text-gray-400 mb-8 border-b pb-4 flex items-center gap-2 flex-wrap">
                                            <span>Written by {currentArticle?.author}</span>
                                            {currentArticle?.date && (
                                              <>
                                                <span className="text-gray-300">•</span>
                                                <span>{formatDate(currentArticle.date)}</span>
                                              </>
                                            )}
                                          </div>
                                          <ReactMarkdown>{currentArticle?.content || ''}</ReactMarkdown>
                                     </div>
                                </div>
                            </div>

                            {/* Playlist Overlay Button */}
                            <button 
                                onClick={() => setShowPlaylist(!showPlaylist)}
                                className="absolute bottom-4 right-4 bg-white/90 backdrop-blur border border-gray-200 p-2 rounded-full shadow-lg hover:scale-105 transition-transform z-30"
                            >
                                <ListMusic size={20} className="text-gray-600" />
                            </button>

                            {/* Playlist Drawer */}
                            {showPlaylist && (
                                <div className="absolute inset-0 bg-white/95 backdrop-blur z-40 flex flex-col animate-in slide-in-from-bottom-10">
                                    <div className="p-4 border-b flex justify-between items-center">
                                        <h3 className="font-bold">Playlist</h3>
                                        <button onClick={() => setShowPlaylist(false)}><X size={18}/></button>
                                    </div>
                                    <div className="flex-1 overflow-y-auto p-2">
                                        {currentTape.items.map((item, idx) => (
                                            <button
                                                key={item.id}
                                                onClick={() => { handleSelectArticle(idx); setShowPlaylist(false); }}
                                                className={`w-full text-left px-4 py-3 rounded-lg flex items-center justify-between hover:bg-gray-100 ${idx === activeArticleIndex ? 'bg-gray-100 font-bold' : ''}`}
                                            >
                                                <span>{idx + 1}. {item.title}</span>
                                                <span className="text-xs text-gray-400">{item.duration}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                  </div>

                  {/* Footer Controls */}
                  <div className="p-6 bg-gray-50 border-t border-gray-200">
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
         </div>
      )}

    </div>
  );
};

export default App;