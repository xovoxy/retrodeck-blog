import React from 'react';
import { Play, Pause, Square, SkipBack, SkipForward, CornerRightUp, ListMusic } from 'lucide-react';

interface ControlsProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  onStop: () => void;
  onEject: () => void;
  onNext: () => void;
  onPrev: () => void;
  hasTrack: boolean;
  onTogglePlaylist: () => void;
  showPlaylist: boolean;
}

export const Controls: React.FC<ControlsProps> = ({ 
  isPlaying, 
  onPlayPause, 
  onStop, 
  onEject, 
  onNext, 
  onPrev, 
  hasTrack,
  onTogglePlaylist,
  showPlaylist
}) => {
  return (
    <div className="flex items-center justify-between p-4 bg-deck-800 rounded-2xl border border-deck-700 shadow-xl">
      
      {/* Playback Group */}
      <div className="flex items-center gap-3">
          <button 
            disabled={!hasTrack}
            onClick={onPrev}
            className="w-10 h-10 rounded-lg bg-deck-900 text-gray-500 hover:text-black hover:bg-deck-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center border border-deck-700 active:scale-95 shadow-sm"
          >
            <SkipBack size={18} fill="currentColor" />
          </button>

          <button 
            onClick={onPlayPause}
            disabled={!hasTrack}
            className={`
                w-14 h-14 rounded-xl flex items-center justify-center shadow-lg border border-transparent transition-all duration-200 transform hover:scale-[1.02] active:scale-95
                ${hasTrack 
                    ? 'bg-deck-accent text-black hover:bg-deck-accentHover' 
                    : 'bg-deck-900 text-gray-400 cursor-not-allowed'}
            `}
          >
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1"/>}
          </button>
          
          <button 
            disabled={!hasTrack}
            onClick={onNext}
            className="w-10 h-10 rounded-lg bg-deck-900 text-gray-500 hover:text-black hover:bg-deck-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center border border-deck-700 active:scale-95 shadow-sm"
          >
            <SkipForward size={18} fill="currentColor" />
          </button>

          <button disabled={!hasTrack} onClick={onStop} className="w-10 h-10 rounded-lg bg-deck-900 text-gray-500 hover:text-black hover:bg-deck-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center border border-deck-700 ml-2 shadow-sm">
            <Square size={16} fill="currentColor" />
          </button>
      </div>

      {/* Utilities Group */}
      <div className="flex items-center gap-3 sm:gap-4">
          
           {/* Decorative Volume/Levels */}
           <div className="hidden sm:flex space-x-1 items-end h-6 opacity-60">
              <div className="w-1 bg-deck-accent h-2 rounded-full"></div>
              <div className="w-1 bg-deck-accent h-4 rounded-full"></div>
              <div className="w-1 bg-deck-accent h-6 rounded-full animate-pulse"></div>
              <div className="w-1 bg-gray-300 h-3 rounded-full"></div>
           </div>

           <div className="h-8 w-px bg-deck-700 mx-1 sm:mx-2"></div>

           {/* Playlist Toggle */}
           <button 
            onClick={onTogglePlaylist}
            disabled={!hasTrack}
            className={`
                w-10 h-10 rounded-lg border flex items-center justify-center transition-all shadow-sm
                ${showPlaylist 
                    ? 'bg-deck-900 text-deck-accent border-deck-600 shadow-inner' 
                    : 'bg-deck-900 text-gray-400 border-deck-700 hover:text-black hover:bg-deck-700'}
                disabled:opacity-30 disabled:cursor-not-allowed
            `}
            title="播放列表"
          >
            <ListMusic size={18} />
          </button>

           <button 
            onClick={onEject}
            disabled={!hasTrack}
            className="flex items-center space-x-2 px-3 sm:px-4 py-2 rounded-lg bg-deck-900 text-gray-500 text-xs font-mono hover:bg-deck-700 hover:text-black transition-all disabled:opacity-30 border border-deck-700 shadow-sm"
          >
            <CornerRightUp size={14} />
            <span className="hidden sm:inline">弹出</span>
          </button>
      </div>

    </div>
  );
};