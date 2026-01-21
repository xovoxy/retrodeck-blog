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
  
  // SHARED DESIGNS (Used by both variants)
  const renderTapeBody = (isSmall: boolean, isGoldReels: boolean = false) => {
    return (
      <div className={`
        relative w-full h-full rounded-[12px] overflow-hidden
        ${isGoldReels ? 'bg-[#1a1a1a]' : 'bg-[#e6e6e6]'}
        shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-4px_6px_rgba(0,0,0,0.1)]
        border border-gray-400/50
      `}>
        {/* Texture/Noise */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-40 mix-blend-multiply"></div>

        {/* 1. The Label Area (Sticker) */}
        <div className={`absolute top-[8%] left-[5%] right-[5%] bottom-[16%] rounded-[4px] overflow-hidden shadow-sm z-10 border border-black/5 ${isGoldReels ? 'bg-[#1a1a1a]' : 'bg-white'}`}>
             {/* Label Background */}
             {tape.cover ? (
                <div className="absolute inset-0">
                    <img src={tape.cover} className={`w-full h-full object-cover ${isGoldReels ? 'opacity-60 brightness-[0.8]' : 'opacity-95'}`} alt="" />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-black/10 mix-blend-overlay"></div>
                </div>
             ) : (
                <div className="absolute inset-0" style={{ backgroundColor: isGoldReels ? '#222' : (tape.color || '#eee') }}>
                   <div className="w-full h-4 bg-black/10 absolute top-4"></div>
                   <div className="w-full h-1 bg-black/10 absolute top-9"></div>
                </div>
             )}

             {/* Label Content - Only show title if not in gold reels mode to avoid cluttering the window */}
             {!isGoldReels && (
               <div className="absolute top-0 left-0 w-full h-full p-3 flex flex-col justify-between z-20">
                   {/* Header */}
                   <div className="flex justify-between items-start">
                       <div className="bg-white/90 backdrop-blur px-1.5 py-0.5 rounded text-[8px] font-black text-gray-900 border border-gray-300 shadow-sm uppercase tracking-widest">
                           SIDE A
                       </div>
                       <div className="bg-white/90 backdrop-blur px-1.5 py-0.5 rounded text-[8px] font-mono font-bold text-gray-900 border border-gray-300">
                          NR {tape.items.length}
                       </div>
                   </div>
                   
                   {/* Title */}
                   <div className="bg-white/90 backdrop-blur px-2 py-1 rounded shadow-sm border border-gray-100 max-w-[80%] mx-auto transform translate-y-4">
                      <h3 className={`font-display font-black text-gray-900 leading-none text-center truncate uppercase tracking-tight ${isSmall ? 'text-sm' : 'text-xl md:text-2xl'}`}>
                          {tape.title}
                      </h3>
                   </div>
               </div>
             )}
        </div>

        {/* 2. The Center Window (Transparent Plastic) */}
        <div className={`absolute top-[45%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[65%] h-[35%] rounded-[25px] z-20 flex items-center justify-between px-4 ${isGoldReels ? 'bg-transparent' : 'bg-[#333] shadow-inner border border-gray-600'}`}>
             
             {/* Left Reel */}
             <div className={`relative w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-lg ${isGoldReels ? 'bg-[#c5a059] border-2 border-[#b08d48]' : 'bg-white'}`}>
                {/* Gold Reel Holes (Image style) */}
                {isGoldReels && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-full h-full rounded-full border-[6px] border-[#8a6d3b] opacity-50"></div>
                    <div className="absolute w-2 h-full bg-[#1a1a1a]/40 rotate-0"></div>
                    <div className="absolute w-2 h-full bg-[#1a1a1a]/40 rotate-60"></div>
                    <div className="absolute w-2 h-full bg-[#1a1a1a]/40 rotate-120"></div>
                  </div>
                )}
                {/* Spindle Teeth */}
                <div className={`w-full h-full absolute flex items-center justify-center ${isActive ? 'animate-spin-slow' : ''}`}>
                     <div className={`rounded-full z-10 ${isGoldReels ? 'w-3 h-3 bg-[#1a1a1a]' : 'w-1.5 h-1.5 bg-black'}`}></div>
                     <div className={`absolute bg-gray-300/50 ${isGoldReels ? 'w-[4px] h-[70%]' : 'w-[2px] h-full'}`}></div>
                     <div className={`absolute bg-gray-300/50 ${isGoldReels ? 'w-[70%] h-[4px]' : 'w-full h-[2px]'}`}></div>
                </div>
                {/* Tape Visual */}
                <div className={`absolute rounded-full shadow-inner -z-10 ${isGoldReels ? '-inset-4 border-[20px] border-[#2a1a1a]' : '-inset-2 md:-inset-3 border-[8px] md:border-[12px] border-[#221a1a]'}`}></div>
             </div>

             {/* Right Reel */}
             <div className={`relative w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-lg ${isGoldReels ? 'bg-[#c5a059] border-2 border-[#b08d48]' : 'bg-white'}`}>
                {isGoldReels && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-full h-full rounded-full border-[6px] border-[#8a6d3b] opacity-50"></div>
                    <div className="absolute w-2 h-full bg-[#1a1a1a]/40 rotate-0"></div>
                    <div className="absolute w-2 h-full bg-[#1a1a1a]/40 rotate-60"></div>
                    <div className="absolute w-2 h-full bg-[#1a1a1a]/40 rotate-120"></div>
                  </div>
                )}
                 <div className={`w-full h-full absolute flex items-center justify-center ${isActive ? 'animate-spin-slow' : ''}`}>
                     <div className={`rounded-full z-10 ${isGoldReels ? 'w-3 h-3 bg-[#1a1a1a]' : 'w-1.5 h-1.5 bg-black'}`}></div>
                     <div className={`absolute bg-gray-300/50 ${isGoldReels ? 'w-[4px] h-[70%]' : 'w-[2px] h-full'}`}></div>
                     <div className={`absolute bg-gray-300/50 ${isGoldReels ? 'w-[70%] h-[4px]' : 'w-full h-[2px]'}`}></div>
                 </div>
                 {/* Tape Visual */}
                 <div className={`absolute rounded-full shadow-inner -z-10 ${isGoldReels ? '-inset-1 border-[4px] border-[#2a1a1a]' : '-inset-0.5 border-[2px] border-[#221a1a]'}`}></div>
             </div>
        </div>

        {/* 3. Screws */}
        <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-[#d1d1d1] border border-gray-400 flex items-center justify-center shadow-inner z-20">
           <div className="w-1.5 h-px bg-gray-500 rotate-12"></div>
        </div>
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#d1d1d1] border border-gray-400 flex items-center justify-center shadow-inner z-20">
           <div className="w-1.5 h-px bg-gray-500 -rotate-45"></div>
        </div>
        <div className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-[#d1d1d1] border border-gray-400 flex items-center justify-center shadow-inner z-20">
           <div className="w-1.5 h-px bg-gray-500 rotate-90"></div>
        </div>
        <div className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-[#d1d1d1] border border-gray-400 flex items-center justify-center shadow-inner z-20">
           <div className="w-1.5 h-px bg-gray-500 rotate-0"></div>
        </div>
      </div>
    );
  };

  // PLAYER VARIANT (SONY WALKMAN WM-EX633 Style)
  if (variant === 'player') {
    return (
      <div className={`
        relative w-full max-w-lg mx-auto aspect-[1.3/1] select-none animate-tape-load
        bg-[#3d4652] rounded-[18px] p-6 shadow-[0_40px_80px_-15px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.2),0_10px_20px_rgba(0,0,0,0.4)]
        border-b-[6px] border-r-[4px] border-[#2a313a] flex flex-col items-center overflow-hidden
      `}>
          {/* Metallic Sheen */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/20 pointer-events-none"></div>
          
          {/* SONY Branding */}
          <div className="mt-2 mb-8 z-30">
              <span className="text-2xl font-black tracking-[0.15em] text-[#d1d5db] font-serif">SONY</span>
          </div>

          {/* AUTO REVERSE Center Label */}
          <div className="flex items-center gap-4 mb-4 z-30">
              <div className="w-4 h-4 border-t-2 border-l-2 border-[#d1d5db] rotate-[-45deg] transform translate-x-1"></div>
              <span className="text-[12px] font-bold text-[#d1d5db] tracking-[0.1em] uppercase">AUTO REVERSE</span>
              <div className="w-4 h-4 border-t-2 border-r-2 border-[#d1d5db] rotate-[45deg] transform -translate-x-1"></div>
          </div>

          {/* The Pill Window (Showing the Gold Reels & Cover) */}
          <div className="relative w-[90%] h-40 rounded-[30px] bg-[#0c0c0c] border-[3px] border-[#2a313a] shadow-[inset_0_4px_12px_rgba(0,0,0,0.8)] overflow-hidden flex items-center justify-center">
              {/* Internal Shadow/Mechanism depth */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-transparent z-10"></div>
              
              {/* The Tape Inside (Positioned to show label/cover) */}
              <div className="w-[105%] h-[105%] transform scale-100 flex items-center justify-center mt-2">
                  {renderTapeBody(false, true)}
              </div>

              {/* Glass Reflection */}
              <div className="absolute inset-0 z-30 pointer-events-none">
                  <div className="absolute top-4 left-8 w-1/3 h-[1px] bg-white/20 rounded-full"></div>
                  <div className="absolute top-0 -left-[50%] w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-[-30deg] animate-pulse" style={{ animationDuration: '4s' }}></div>
              </div>
          </div>

          {/* WALKMAN Branding & Labels */}
          <div className="mt-6 w-full px-8 flex flex-col items-center z-30">
              <div className="flex items-center gap-1 mb-1">
                <span className="text-xl font-black tracking-tighter text-[#d1d5db] italic">WALKMAN</span>
              </div>
              
              {/* Bottom Specs Line */}
              <div className="flex items-center gap-2 text-[7px] font-bold text-[#9ca3af] uppercase tracking-tighter">
                  <div className="border border-[#9ca3af] px-1 rounded-sm">DOLBY B NR</div>
                  <span className="text-[#d1d5db]">MEGA BASS</span>
                  <div className="bg-[#9ca3af] text-[#3d4652] px-1 rounded-sm">AVLS</div>
                  <div className="border border-[#9ca3af] px-1 rounded-sm">AMS</div>
                  <span className="ml-2">WM-EX633</span>
              </div>
          </div>

          {/* Top Right Japanese Sticker */}
          <div className="absolute top-6 right-6 w-24 p-1.5 bg-[#d1d5db]/10 backdrop-blur-sm border border-white/10 rounded shadow-sm z-40 transform rotate-1">
              <div className="text-[5px] leading-tight text-white/60 font-medium">
                  再生中に電源をはずした<br/>
                  り、消耗した電池を使用<br/>
                  したりすると、カセット<br/>
                  ぶたが開かなくなります。<br/>
                  この場合には、電源を<br/>
                  入れ直し、消耗した電池<br/>
                  は新しいものと交換して<br/>
                  ください。
              </div>
          </div>

          {/* Side Details (Screws/Lines) */}
          <div className="absolute bottom-4 left-6 w-2 h-2 rounded-full bg-black/40 shadow-inner"></div>
          <div className="absolute bottom-4 right-6 w-2 h-2 rounded-full bg-black/40 shadow-inner"></div>
      </div>
    );
  }

  // LIST VARIANT (Vertical Cassette Case / J-Card Design)
  return (
    <div 
      style={style}
      className={`absolute select-none ${className}`}
      onMouseDown={onMouseDown}
      onClick={onClick}
    >
        <div className={`
            group relative w-[220px] h-[320px] cursor-grab active:cursor-grabbing transition-all duration-300 ease-out
            ${isActive ? 'scale-[0.98]' : 'hover:scale-[1.05] hover:-rotate-1'}
        `}>
            {/* 1. Case Shadow */}
            <div className="absolute top-6 left-3 w-full h-full bg-black/25 rounded-[4px] blur-lg transform translate-y-2 pointer-events-none transition-all group-hover:blur-xl group-hover:bg-black/35"></div>

            {/* 2. Clear Plastic Case */}
            <div className="relative w-full h-full rounded-[4px] bg-white/10 backdrop-blur-[1px] border border-white/30 shadow-[inset_0_0_15px_rgba(255,255,255,0.2),0_10px_30px_rgba(0,0,0,0.1)] overflow-hidden p-1 flex flex-col">
                
                {/* 3. J-Card (The Paper Insert) */}
                <div className="flex-1 bg-white rounded-[2px] overflow-hidden flex flex-col shadow-sm">
                    
                    {/* Artwork Area (Top Part) */}
                    <div className="relative h-[75%] overflow-hidden bg-gray-100">
                        {tape.cover ? (
                            <img src={tape.cover} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-deck-900" style={{ backgroundColor: tape.color }}>
                                <Disc className="w-12 h-12 text-black/10 animate-spin-slow" />
                            </div>
                        )}
                        
                        {/* Artwork Lighting */}
                        <div className="absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/10"></div>

                        {/* Round Authenticity Seal (Bottom Left of artwork) */}
                        <div className="absolute bottom-4 left-4 w-10 h-10 rounded-full bg-gradient-to-br from-[#ccc] via-[#eee] to-[#999] shadow-md border border-white/20 flex items-center justify-center overflow-hidden mix-blend-screen opacity-80">
                             <div className="w-full h-full absolute animate-spin-slow opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
                             <div className="relative z-10 text-[6px] font-black text-black/40 text-center leading-none">
                                 ORIGINAL<br/>SIGNAL
                             </div>
                        </div>
                    </div>

                    {/* Text Area (Bottom Part) */}
                    <div className="flex-1 p-4 flex flex-col justify-center items-center text-center bg-white relative">
                        {/* Decorative side line */}
                        <div className="absolute left-0 top-0 bottom-0 w-1 opacity-50" style={{ backgroundColor: tape.color }}></div>
                        
                        <h3 className="font-display font-black text-lg text-gray-900 leading-[1.1] uppercase tracking-tighter line-clamp-2">
                            {tape.title}
                        </h3>
                        <div className="mt-2 flex items-center gap-2">
                            <span className="text-[8px] font-mono font-bold text-gray-400 uppercase tracking-[0.2em] border-t border-gray-100 pt-1">
                                {tape.items.length} TRACKS / HI-FI
                            </span>
                        </div>
                    </div>
                </div>

                {/* 4. Plastic Case Reflections & Highlights */}
                <div className="absolute inset-0 pointer-events-none z-20">
                    {/* Left Hinge Highlight */}
                    <div className="absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-r from-white/20 to-transparent"></div>
                    {/* Top Edge Highlight */}
                    <div className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-b from-white/30 to-transparent"></div>
                    {/* Corner Shine */}
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-white/10 to-transparent opacity-50"></div>
                </div>
            </div>

            {/* PLAYING INDICATOR (Floats next to case) */}
            {isActive && (
                <div className="absolute -top-3 -right-3 z-50">
                    <div className="bg-deck-accent text-deck-accentText text-[10px] font-mono font-bold px-3 py-1 rounded-full shadow-xl animate-bounce border border-white/50">
                        ON AIR
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};
