import React, { useEffect, useState, useCallback } from 'react';
import { ComicPanelData } from '../types';

interface ComicPanelProps {
  data: ComicPanelData;
  isLast: boolean;
}

// Icons
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const EyeSlashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
  </svg>
);

// Simple Audio Context Singleton
let audioCtx: AudioContext | null = null;

const playComicSound = (type: 'enter' | 'hover' | 'boss') => {
  if (typeof window === 'undefined') return;
  
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const t = audioCtx.currentTime;
    const gainNode = audioCtx.createGain();
    gainNode.connect(audioCtx.destination);

    if (type === 'enter') {
      // Standard Panel Slam
      const osc = audioCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(0.01, t + 0.4);
      
      const bufferSize = audioCtx.sampleRate * 0.4;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(100, t);
      filter.frequency.linearRampToValueAtTime(800, t + 0.1);
      filter.frequency.linearRampToValueAtTime(100, t + 0.3);

      osc.connect(gainNode);
      noise.connect(filter);
      filter.connect(gainNode);

      gainNode.gain.setValueAtTime(0, t);
      gainNode.gain.linearRampToValueAtTime(0.1, t + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

      osc.start(t);
      osc.stop(t + 0.4);
      noise.start(t);
    } 
    else if (type === 'boss') {
      // Dramatic Boss Sound (Deep Drone + Impact)
      const osc = audioCtx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(50, t);
      osc.frequency.linearRampToValueAtTime(30, t + 1);
      
      gainNode.gain.setValueAtTime(0, t);
      gainNode.gain.linearRampToValueAtTime(0.2, t + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.001, t + 1.5);

      osc.connect(gainNode);
      osc.start(t);
      osc.stop(t + 1.5);
    }
    else if (type === 'hover') {
      // Subtle "Pop"
      const osc = audioCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, t);
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.1);
      
      gainNode.gain.setValueAtTime(0.05, t);
      gainNode.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      osc.connect(gainNode);
      osc.start(t);
      osc.stop(t + 0.1);
    }

  } catch (e) {
    // Ignore audio errors
  }
};

export const ComicPanel: React.FC<ComicPanelProps> = ({ data, isLast }) => {
  const [hasMounted, setHasMounted] = useState(false);
  const [isTextVisible, setIsTextVisible] = useState(true);

  useEffect(() => {
    const timer = requestAnimationFrame(() => {
      setHasMounted(true);
      if (isLast) {
         playComicSound(data.isBoss ? 'boss' : 'enter');
      }
    });
    return () => cancelAnimationFrame(timer);
  }, [isLast, data.isBoss]);

  const handleMouseEnter = useCallback(() => {
    playComicSound('hover');
  }, []);

  // Conditional Styles
  const borderColor = data.isBoss ? 'border-red-600' : 'border-black';
  const shadowColor = data.isBoss ? 'shadow-[12px_12px_0px_0px_rgba(220,38,38,1)]' : 'shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]';
  const shakeClass = data.isBoss ? 'animate-[comic-shake_0.5s_ease-in-out_infinite]' : 'hover-shake';

  return (
    <div className={`relative w-full max-w-2xl mx-auto mb-20 transition-opacity duration-300 ${hasMounted ? 'opacity-100' : 'opacity-0'}`}>
      
      {/* Main Container */}
      <div className={`relative ${hasMounted ? 'animate-comic-enter' : ''}`}>
        
        {/* Boss Label */}
        {data.isBoss && (
           <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-red-600 text-white font-comic text-2xl px-6 py-2 border-4 border-black z-30 animate-pulse tracking-widest whitespace-nowrap">
             BOSS BATTLE
           </div>
        )}

        {/* Comic Panel Frame */}
        <div 
          className={`bg-white p-2 md:p-3 border-4 ${borderColor} ${shadowColor} ${shakeClass} transition-all group cursor-pointer`}
          onMouseEnter={handleMouseEnter}
        >
          
          <div className={`relative overflow-hidden border-2 border-black bg-stone-900 aspect-square md:aspect-[4/3]`}>
            
            {/* Toggle Visibility Button */}
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setIsTextVisible(!isTextVisible);
              }}
              className="absolute top-2 right-2 z-40 bg-white border-2 border-black p-1.5 hover:bg-yellow-200 transition-colors shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none"
              title={isTextVisible ? "Hide Text" : "Show Text"}
              aria-label={isTextVisible ? "Hide narrative text" : "Show narrative text"}
            >
              {isTextVisible ? <EyeSlashIcon /> : <EyeIcon />}
            </button>

            {/* Image */}
            <img 
              src={data.imageUrl} 
              alt={data.imagePrompt}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              loading="lazy"
            />
            
            {/* Halftone Overlay */}
            <div className="absolute inset-0 bg-halftone opacity-10 pointer-events-none mix-blend-multiply"></div>
            
            {/* Flash Effect on Entry */}
            <div className="absolute inset-0 pointer-events-none animate-flash bg-white z-20"></div>

            {/* Narrative Box (Caption) */}
            <div className={`absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6 md:right-6 z-30 transition-all duration-500 ease-in-out transform ${isTextVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'}`}>
               <div className={`bg-white border-2 ${data.isBoss ? 'border-red-600' : 'border-black'} p-3 md:p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transform -rotate-1 group-hover:rotate-0 transition-transform duration-300 max-h-32 md:max-h-40 overflow-y-auto`}>
                  <p className={`font-comic ${data.isBoss ? 'text-red-900 font-bold' : 'text-black'} text-lg md:text-xl uppercase leading-tight tracking-wide`}>
                    {data.narrative}
                  </p>
               </div>
            </div>
          </div>
        </div>

        {/* Panel Number Badge */}
        <div className={`absolute -top-6 -left-4 ${data.isBoss ? 'bg-red-600 text-white' : 'bg-yellow-400 text-black'} font-comic text-xl px-4 py-2 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] -rotate-6 z-30 group-hover:rotate-0 transition-transform duration-300`}>
           PANEL #{data.id.slice(0, 4)}
        </div>

        {/* Visual FX: Starburst Particles (Only for the latest panel) */}
        {isLast && (
           <div className="absolute -right-12 -top-12 w-32 h-32 pointer-events-none z-40 animate-[spin_3s_linear_infinite]">
             <svg viewBox="0 0 100 100" className="w-full h-full fill-red-600 drop-shadow-[2px_2px_0_rgba(0,0,0,1)]">
                <path d="M50 0 L63 35 L100 40 L65 60 L75 100 L50 75 L25 100 L35 60 L0 40 L37 35 Z" />
             </svg>
             <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-comic text-white text-2xl rotate-12 drop-shadow-md">
                   {data.isBoss ? 'DANGER!' : 'NEW!'}
                </span>
             </div>
           </div>
        )}

      </div>
    </div>
  );
};