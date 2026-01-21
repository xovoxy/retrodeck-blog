import React from 'react';
import { Tape as TapeType } from '../types';

interface TapeProps {
  tape: TapeType;
  onClick?: (e: React.MouseEvent) => void;
  isActive?: boolean;
  variant?: 'list' | 'player';
  style?: React.CSSProperties;
  className?: string;
  onMouseDown?: (e: React.MouseEvent) => void;
}

export const Tape: React.FC<TapeProps> = ({ 
  tape, 
  onClick, 
  isActive, 
  variant = 'list',
  style,
  className = '',
  onMouseDown
}) => {
  
  // PLAYER VARIANT (The main visual inside the player)
  if (variant === 'player') {
    return (
      <div className={`
        relative w-full h-48 rounded-3xl border 
        transition-all duration-500
        ${isActive 
            ? 'bg-white border-deck-accent/50 shadow-[0_10px_40px_-10px_rgba(201,243,100,0.4)]' 
            : 'bg-[#fafafa] border-gray-200 shadow-xl shadow-gray-200/50'}
        flex items-center justify-between p-3 overflow-hidden animate-tape-load select-none
      `}>
        {/* --- FULL BODY COVER IMAGE --- */}
        {tape.cover && (
            <div className="absolute inset-0 z-0">
                <img src={tape.cover} alt="" className="w-full h-full object-cover opacity-80" />
                {/* Lighter Gradient overlay to ensure text readability later, but keep image clear */}
                <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/10 to-white/30"></div>
            </div>
        )}

        {/* Screw heads (Decorative) - Light Silver */}
        <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-gray-300 flex items-center justify-center shadow-inner z-20"><div className="w-1.5 h-px bg-gray-400 rotate-45"></div></div>
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-gray-300 flex items-center justify-center shadow-inner z-20"><div className="w-1.5 h-px bg-gray-400 rotate-45"></div></div>
        <div className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-gray-300 flex items-center justify-center shadow-inner z-20"><div className="w-1.5 h-px bg-gray-400 rotate-45"></div></div>
        <div className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-gray-300 flex items-center justify-center shadow-inner z-20"><div className="w-1.5 h-px bg-gray-400 rotate-45"></div></div>

        {/* Subtle Texture Overlay (Plastic Grain) */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/noise-lines.png')] opacity-10 pointer-events-none z-10"></div>

        {/* Left Spool */}
        <div className="w-32 h-full relative flex items-center justify-center z-20">
             <div className="w-24 h-24 rounded-full bg-white/90 backdrop-blur-sm border-4 border-gray-100 shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] flex items-center justify-center overflow-hidden">
                {/* Tape Reel (Dark magnetic tape) */}
                <div className="absolute inset-2 rounded-full bg-[#2a2a2a] z-10 shadow-inner"></div>
                {/* Spindle (White Plastic) */}
                <div className={`w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center z-20 shadow-sm ${isActive ? 'animate-spin-slow' : ''}`}>
                    <div className="w-full h-1 bg-gray-300"></div>
                    <div className="h-full w-1 bg-gray-300 absolute"></div>
                </div>
                {/* Tape content visual (dark ring) */}
                <div className="absolute inset-0 rounded-full border-[12px] border-[#333]"></div>
             </div>
        </div>

        {/* Center Window / Label */}
        <div className="flex-1 h-full mx-2 relative flex flex-col z-20">
             
             {/* The Sticker Label (Now semi-transparent) */}
             <div className="absolute inset-x-0 top-3 bottom-3 bg-white/40 backdrop-blur-md border border-white/50 rounded-lg shadow-sm transform -skew-x-1 overflow-hidden flex flex-col group">
                
                {/* Color Strip (Top) */}
                <div className="h-2 w-full z-10 opacity-80" style={{ backgroundColor: tape.color }}></div>
                
                <div className="flex-1 p-3 flex flex-col justify-center items-center text-center relative z-10">
                    <h3 className="font-display font-black text-2xl text-gray-900 leading-none tracking-tighter uppercase break-words w-full line-clamp-2 drop-shadow-sm">
                        {tape.title}
                    </h3>
                    <div className="mt-2 flex items-center justify-center gap-2">
                        <span className="font-mono text-[9px] bg-white/60 border border-gray-400/50 text-gray-800 px-1.5 py-0.5 rounded shadow-sm">HQ-120</span>
                        <span className="font-mono text-[9px] text-gray-800 font-bold uppercase">{tape.items.length} 轨</span>
                    </div>
                </div>

                {/* Bottom Strip */}
                <div className="h-6 bg-white/60 border-t border-white/50 flex justify-between items-center px-2 z-10">
                     <span className="font-mono text-[8px] text-gray-600">TYPE I / NORMAL</span>
                     <div className="flex items-center gap-1">
                        <span className="font-bold text-[10px] text-gray-800 border border-gray-400/50 px-1 rounded-sm bg-white/80">A</span>
                     </div>
                </div>
             </div>

        </div>

        {/* Right Spool */}
        <div className="w-32 h-full relative flex items-center justify-center z-20">
             <div className="w-24 h-24 rounded-full bg-white/90 backdrop-blur-sm border-4 border-gray-100 shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] flex items-center justify-center overflow-hidden">
                <div className={`w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center z-20 shadow-sm ${isActive ? 'animate-spin-slow' : ''}`}>
                    <div className="w-full h-1 bg-gray-300"></div>
                    <div className="h-full w-1 bg-gray-300 absolute"></div>
                </div>
                 {/* Tape content visual (smaller ring initially) */}
                 <div className="absolute inset-0 rounded-full border-[6px] border-[#333]"></div>
             </div>
        </div>

      </div>
    );
  }

  // LIST VARIANT (Mini Cassette Physical Object)
  return (
    <div 
      style={style}
      className={`absolute select-none ${className}`}
      onMouseDown={onMouseDown}
      onClick={onClick}
    >
        <div className={`
            group relative w-[280px] h-[160px] cursor-grab active:cursor-grabbing transition-transform duration-100
            ${isActive ? 'scale-[0.98]' : 'hover:scale-[1.02]'}
        `}>
            {/* Physical Shadow (Simulates height from desk) */}
            <div className="absolute top-2 left-2 w-full h-full bg-black/10 rounded-xl blur-sm transform translate-y-2 pointer-events-none"></div>

            <div className={`
                relative w-full h-full bg-[#f4f4f5] rounded-xl border border-gray-300 overflow-hidden flex items-center px-4
                shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-1px_rgba(0,0,0,0.06)] 
                ${isActive ? 'ring-2 ring-deck-accent ring-offset-2' : ''}
            `}>
                
                {/* --- FULL BODY COVER IMAGE --- */}
                {tape.cover && (
                    <div className="absolute inset-0 z-0">
                        {/* Image covers the entire chassis - Clearer now */}
                        <img src={tape.cover} alt="" className="w-full h-full object-cover opacity-100" />
                        {/* Plastic shine overlay - Subtle */}
                        <div className="absolute inset-0 bg-gradient-to-tr from-black/20 via-transparent to-white/30 mix-blend-overlay pointer-events-none"></div>
                        {/* No blur mask */}
                    </div>
                )}

                {/* Play indicator overlay */}
                {isActive && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none bg-black/5">
                        <div className="bg-deck-accent text-deck-accentText text-xs font-mono font-bold px-3 py-1 rounded-full shadow-lg animate-pulse border border-deck-accentHover/50">
                            PLAYING
                        </div>
                    </div>
                )}

                {/* Shell Texture */}
                <div className="absolute inset-0 opacity-40 bg-[url('https://www.transparenttextures.com/patterns/noise-lines.png')] pointer-events-none z-10 mix-blend-overlay"></div>

                {/* Screws */}
                <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-gray-300 shadow-inner z-20 border border-gray-400/50"></div>
                <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-gray-300 shadow-inner z-20 border border-gray-400/50"></div>
                <div className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-gray-300 shadow-inner z-20 border border-gray-400/50"></div>
                <div className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-gray-300 shadow-inner z-20 border border-gray-400/50"></div>

                {/* Left Spool - Add backdrop blur to pop from background */}
                <div className="w-20 h-20 rounded-full bg-white/90 backdrop-blur-md border border-gray-200/50 flex items-center justify-center relative shadow-inner z-20">
                    <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
                    <div className="absolute inset-0 border-[4px] border-dashed border-gray-300 rounded-full opacity-50"></div>
                </div>

                {/* Label Area */}
                <div className="flex-1 mx-3 h-[85%] bg-white/60 backdrop-blur-md border border-white/50 rounded shadow-sm relative overflow-hidden flex flex-col group-hover:brightness-[1.05] transition-all z-20">
                    <div className="h-3 w-full shrink-0 z-10 opacity-90" style={{ backgroundColor: tape.color }}></div>
                    <div className="flex-1 p-3 flex flex-col justify-center text-center relative z-10">
                        <h4 className="font-display font-black text-lg text-gray-900 leading-tight uppercase line-clamp-2 tracking-tight drop-shadow-sm">
                            {tape.title}
                        </h4>
                        <div className="mt-2 flex justify-center items-center gap-2 opacity-80">
                            <span className="font-mono text-[9px] text-gray-800 font-bold border border-gray-400/50 bg-white/50 px-1 rounded">A</span>
                            <span className="font-mono text-[9px] text-gray-800 font-medium">{tape.items.length} 轨</span>
                        </div>
                    </div>
                </div>

                {/* Right Spool */}
                <div className="w-20 h-20 rounded-full bg-white/90 backdrop-blur-md border border-gray-200/50 flex items-center justify-center relative shadow-inner z-20">
                    <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
                    <div className="absolute inset-0 border-[4px] border-dashed border-gray-300 rounded-full opacity-50"></div>
                </div>
            </div>
        </div>
    </div>
  );
};