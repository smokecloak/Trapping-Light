import React, { useState, useRef, useEffect } from 'react';
import { ComicPanelData, GenerationStage, Character, Antagonist } from './types';
import { generateStorySegment, generatePanelImage } from './services/geminiService';
import { ComicPanel } from './components/ComicPanel';

// Icons
const SparkleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
  </svg>
);

const SaveIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 3.75V16.5L12 14.25L7.5 16.5V3.75m9 0H18A2.25 2.25 0 0120.25 6v12A2.25 2.25 0 0118 20.25H6A2.25 2.25 0 013.75 18V6A2.25 2.25 0 016 3.75h1.5m9 0h-9" />
  </svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill={filled ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-red-500">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
  </svg>
);

const SkullIcon = () => (
   <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className="w-5 h-5 text-white">
     <path d="M12 2C7.589 2 4 5.589 4 10a12.87 12.87 0 00.128 1.696c.036.262.081.522.135.778C4.834 16.592 8.41 19.5 12 19.5c3.59 0 7.166-2.908 7.737-7.026.054-.256.099-.516.135-.778C19.966 11.23 20 10.619 20 10c0-4.411-3.589-8-8-8zm3.5 11c-.828 0-1.5-.672-1.5-1.5S14.672 10 15.5 10s1.5.672 1.5 1.5-.672 1.5-1.5 1.5zm-7 0c-.828 0-1.5-.672-1.5-1.5S7.672 10 8.5 10s1.5.672 1.5 1.5-.672 1.5-1.5 1.5zm8.176-5.719a4.01 4.01 0 00-1.282.902c-.221.221-.371.496-.432.793-.053.255.08.513.315.617.235.105.513.033.674-.174.45-.58.855-1.203 1.2-1.859.13-.245.029-.553-.223-.685a.505.505 0 00-.252-.064zM8.5 7c.276 0 .5.224.5.5v1a.5.5 0 01-1 0v-1c0-.276.224-.5.5-.5z"/>
   </svg>
);

const ARCHETYPES = [
  'The Hero', 'The Rogue', 'The Scholar', 'The Outlaw',
  'The Jester', 'The Sage', 'The Explorer', 'The Caregiver'
];

const SAVE_KEY = 'infinite_comic_save';

const App: React.FC = () => {
  const [panels, setPanels] = useState<ComicPanelData[]>([]);
  const [currentChoices, setCurrentChoices] = useState<string[]>([]);
  const [stage, setStage] = useState<GenerationStage>(GenerationStage.IDLE);
  
  // Game State
  const [genre, setGenre] = useState<string | null>(null);
  const [character, setCharacter] = useState<Character | null>(null);
  const [antagonist, setAntagonist] = useState<Antagonist | null>(null);
  const [creationStep, setCreationStep] = useState<'GENRE' | 'CHARACTER' | 'STORY'>('GENRE');
  
  const [score, setScore] = useState(0);
  const [integrity, setIntegrity] = useState(100);
  const [turnsSinceBoss, setTurnsSinceBoss] = useState(0);
  const [showBossWarning, setShowBossWarning] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [autoPlayCount, setAutoPlayCount] = useState(0);
  const [hasSave, setHasSave] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Form State for Character
  const [charName, setCharName] = useState('');
  const [charArchetype, setCharArchetype] = useState(ARCHETYPES[0]);
  const [charHair, setCharHair] = useState('');
  const [charClothing, setCharClothing] = useState('');
  const [charAccessory, setCharAccessory] = useState('');
  const [charOther, setCharOther] = useState('');

  // Check for save on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) setHasSave(true);
    } catch (e) {
      console.error("Error checking local storage", e);
    }
  }, []);

  // Save state logic
  useEffect(() => {
    if (creationStep === 'STORY' && panels.length > 0) {
      try {
        const stateToSave = {
          genre,
          character,
          antagonist,
          panels,
          currentChoices,
          score,
          integrity,
          turnsSinceBoss
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(stateToSave));
        setHasSave(true);
      } catch (e) {
        console.warn("Failed to save to localStorage", e);
      }
    }
  }, [panels, genre, character, antagonist, currentChoices, creationStep, score, integrity, turnsSinceBoss]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [panels, stage, currentChoices]);

  const resumeGame = () => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        setGenre(data.genre);
        setCharacter(data.character);
        setAntagonist(data.antagonist || null);
        setPanels(data.panels);
        setCurrentChoices(data.currentChoices);
        setScore(data.score || 0);
        setIntegrity(data.integrity || 100);
        setTurnsSinceBoss(data.turnsSinceBoss || 0);
        setCreationStep('STORY');
        
        if (data.integrity <= 0) {
          setStage(GenerationStage.GAME_OVER);
        } else {
          setStage(GenerationStage.COMPLETE); 
        }
      }
    } catch (e) {
      console.error("Failed to load save", e);
      setError("Failed to load saved story.");
    }
  };

  const clearSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      localStorage.removeItem(SAVE_KEY);
      setHasSave(false);
    } catch (e) {
      console.error("Error clearing save", e);
    }
  };

  // Step 1: Genre Selection
  const selectGenre = (selectedGenre: string) => {
    setGenre(selectedGenre);
    setCreationStep('CHARACTER');
  };

  // Step 2: Character Creation
  const submitCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!charName.trim() || !genre) return;

    const newChar: Character = { 
      name: charName, 
      archetype: charArchetype,
      hairstyle: charHair || 'Messy generic hair',
      clothing: charClothing || 'Standard adventure gear',
      accessory: charAccessory || 'None',
      appearance: charOther || 'No distinctive features'
    };
    setCharacter(newChar);
    setScore(0);
    setIntegrity(100);
    setTurnsSinceBoss(0);
    setAntagonist(null);
    setCreationStep('STORY');
    
    // Clear old save when starting new
    localStorage.removeItem(SAVE_KEY);
    
    await handleTurn(genre, newChar, null, null, 0, 100, 0, 0);
  };

  // Core Game Loop
  const handleTurn = async (
    currentGenre: string, 
    currentCharacter: Character, 
    currentAntagonist: Antagonist | null,
    choice: string | null, 
    currentAutoCount: number,
    currentInt: number,
    currentScore: number,
    turnsSinceLastBoss: number
  ) => {
    setStage(GenerationStage.WRITING);
    setError(null);
    setCurrentChoices([]); 
    setShowBossWarning(false);

    try {
      // Determine if Boss Battle Triggered
      // Chance increases as turns go by since the last boss
      const minTurnsBeforeBoss = 3;
      const baseChance = 0.05;
      const chanceIncrement = 0.1;
      
      let isBossEncounter = false;
      if (turnsSinceLastBoss > minTurnsBeforeBoss) {
         const chance = baseChance + ((turnsSinceLastBoss - minTurnsBeforeBoss) * chanceIncrement);
         if (Math.random() < chance) {
           isBossEncounter = true;
         }
      }

      // If Boss triggered, show warning animation briefly
      if (isBossEncounter) {
         setShowBossWarning(true);
         // Small artificial delay for effect
         await new Promise(r => setTimeout(r, 2000));
      }

      // 1. Generate Text
      const storyData = await generateStorySegment(
        currentGenre, 
        currentCharacter,
        currentAntagonist, 
        panels, 
        choice, 
        currentAutoCount,
        currentInt,
        currentScore,
        isBossEncounter
      );
      
      setStage(GenerationStage.DRAWING);

      // Handle new antagonist creation
      let nextAntagonist = currentAntagonist;
      if (storyData.antagonistDetails && !currentAntagonist) {
         nextAntagonist = storyData.antagonistDetails;
         setAntagonist(nextAntagonist);
      }

      // 2. Generate Image
      const imageUrl = await generatePanelImage(storyData.visualPrompt);

      // 3. Update State
      const newIntegrity = Math.max(0, Math.min(100, currentInt + storyData.integrityChange));
      const newScore = currentScore + storyData.scoreReward;
      
      setIntegrity(newIntegrity);
      setScore(newScore);

      // Reset boss counter if we just had one, else increment
      const newTurnsSinceBoss = isBossEncounter ? 0 : turnsSinceLastBoss + 1;
      setTurnsSinceBoss(newTurnsSinceBoss);

      const newPanel: ComicPanelData = {
        id: crypto.randomUUID(),
        narrative: storyData.narrative,
        imageUrl: imageUrl,
        choices: storyData.choices,
        imagePrompt: storyData.visualPrompt,
        integrityChange: storyData.integrityChange,
        scoreReward: storyData.scoreReward,
        isBoss: isBossEncounter
      };

      setPanels(prev => [...prev, newPanel]);
      
      // Check Game Over
      if (newIntegrity <= 0) {
        setStage(GenerationStage.GAME_OVER);
        setCurrentChoices([]); 
        localStorage.removeItem(SAVE_KEY); 
        return;
      }

      // Auto-Continue Logic
      if (storyData.choices.length === 0) {
         setStage(GenerationStage.COMPLETE); 
         setAutoPlayCount(currentAutoCount + 1);
         setTimeout(() => {
            handleTurn(currentGenre, currentCharacter, nextAntagonist, "Continue action", currentAutoCount + 1, newIntegrity, newScore, newTurnsSinceBoss);
         }, 1000);
      } else {
         setCurrentChoices(storyData.choices);
         setStage(GenerationStage.COMPLETE);
         setAutoPlayCount(0); 
      }

    } catch (err) {
      console.error(err);
      setError("Failed to generate the next page. Please try again.");
      setStage(GenerationStage.IDLE);
    }
  };

  const handleChoice = (choice: string) => {
    if (genre && character) {
      handleTurn(genre, character, antagonist, choice, 0, integrity, score, turnsSinceBoss);
    }
  };

  // -- Render Helpers --

  const renderIntro = () => (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-center px-4 animate-comic-enter">
      <h1 className="text-6xl md:text-8xl font-comic text-transparent bg-clip-text bg-gradient-to-br from-yellow-400 to-red-600 mb-6 drop-shadow-[4px_4px_0_rgba(255,255,255,0.2)]">
        INFINITE COMIC
      </h1>
      <p className="text-xl text-stone-400 mb-8 max-w-lg font-body">
        Select a genre. Make smart choices to increase your score. Reckless choices damage your timeline integrity.
      </p>

      {hasSave && (
        <div className="mb-12 w-full max-w-md">
           <button 
             onClick={resumeGame}
             className="w-full flex items-center justify-center gap-3 bg-stone-800 border-2 border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-black transition-all p-4 rounded-lg group mb-2"
           >
             <SaveIcon />
             <span className="font-comic text-2xl uppercase tracking-wider">Resume</span>
           </button>
           <div className="flex justify-end">
             <button onClick={clearSave} className="text-xs text-stone-500 hover:text-red-500 flex items-center gap-1">
               <TrashIcon /> Delete Save
             </button>
           </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
        {['Cyberpunk Detective', 'Space Opera', 'Eldritch Horror', 'Super Hero Origin'].map((g) => (
          <button
            key={g}
            onClick={() => selectGenre(g)}
            className="group relative px-8 py-6 bg-stone-800 hover:bg-red-600 border-2 border-stone-600 hover:border-white transition-all duration-300"
          >
            <span className="font-comic text-2xl text-white uppercase tracking-wider relative z-10 group-hover:scale-105 inline-block transition-transform">
              {g}
            </span>
            <div className="absolute inset-0 bg-stone-900 transform translate-x-1 translate-y-1 -z-10 group-hover:translate-x-2 group-hover:translate-y-2 transition-transform"></div>
          </button>
        ))}
      </div>
    </div>
  );

  const renderCharacterCreation = () => (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 py-12 animate-comic-enter">
      <div className="w-full max-w-2xl bg-stone-900 border-4 border-white shadow-[10px_10px_0px_0px_rgba(255,255,255,0.1)] p-6 md:p-8">
        <h2 className="text-4xl font-comic text-yellow-400 mb-2 uppercase text-center">Create Hero</h2>
        <p className="text-stone-400 text-center mb-6 font-body">Who is the protagonist of this {genre?.toLowerCase()} story?</p>
        
        <form onSubmit={submitCharacter} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-comic text-lg text-white mb-2 uppercase">Hero Name</label>
              <input 
                type="text" 
                value={charName}
                onChange={(e) => setCharName(e.target.value)}
                className="w-full bg-stone-800 border-2 border-stone-600 focus:border-yellow-400 focus:outline-none text-white font-comic text-xl p-3"
                placeholder="e.g. Jack 'The Hammer'"
                maxLength={30}
                required
              />
            </div>
             <div>
              <label className="block font-comic text-lg text-white mb-2 uppercase">Archetype</label>
               <select 
                 value={charArchetype}
                 onChange={(e) => setCharArchetype(e.target.value)}
                 className="w-full bg-stone-800 border-2 border-stone-600 focus:border-yellow-400 focus:outline-none text-white font-body text-lg p-3"
               >
                 {ARCHETYPES.map(a => <option key={a} value={a}>{a}</option>)}
               </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <div>
                <label className="block font-comic text-sm text-stone-300 mb-1 uppercase">Hairstyle</label>
                <input 
                  type="text" 
                  value={charHair}
                  onChange={(e) => setCharHair(e.target.value)}
                  className="w-full bg-stone-800 border-2 border-stone-600 focus:border-yellow-400 focus:outline-none text-white p-2"
                  placeholder="e.g. Spiky blue mohawk"
                  maxLength={40}
                />
             </div>
             <div>
                <label className="block font-comic text-sm text-stone-300 mb-1 uppercase">Clothing</label>
                <input 
                  type="text" 
                  value={charClothing}
                  onChange={(e) => setCharClothing(e.target.value)}
                  className="w-full bg-stone-800 border-2 border-stone-600 focus:border-yellow-400 focus:outline-none text-white p-2"
                  placeholder="e.g. Red leather jacket"
                  maxLength={40}
                />
             </div>
             <div>
                <label className="block font-comic text-sm text-stone-300 mb-1 uppercase">Accessory</label>
                <input 
                  type="text" 
                  value={charAccessory}
                  onChange={(e) => setCharAccessory(e.target.value)}
                  className="w-full bg-stone-800 border-2 border-stone-600 focus:border-yellow-400 focus:outline-none text-white p-2"
                  placeholder="e.g. Golden eyepatch"
                  maxLength={40}
                />
             </div>
          </div>
          
          <div>
            <label className="block font-comic text-lg text-white mb-2 uppercase">Additional Details</label>
            <textarea 
              value={charOther}
              onChange={(e) => setCharOther(e.target.value)}
              className="w-full bg-stone-800 border-2 border-stone-600 focus:border-yellow-400 focus:outline-none text-white font-body text-lg p-3 h-24 resize-none"
              placeholder="Any other defining features..."
              maxLength={200}
            />
          </div>

          <button 
            type="submit"
            disabled={!charName.trim()}
            className="w-full bg-white text-black font-comic text-2xl py-4 border-2 border-black shadow-[4px_4px_0px_0px_#EF4444] hover:translate-y-1 hover:shadow-none hover:bg-yellow-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Start Adventure
          </button>
        </form>
      </div>
    </div>
  );

  const renderHUD = () => {
    // Determine integrity color
    let barColor = 'bg-green-500';
    if (integrity < 60) barColor = 'bg-yellow-500';
    if (integrity < 30) barColor = 'bg-red-600';

    return (
      <header className="fixed top-0 left-0 right-0 z-50 bg-stone-950/90 backdrop-blur-md border-b border-stone-800 p-2 md:p-3 shadow-lg">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-2">
           
           {/* Left: Identity */}
           <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-yellow-500">
                <SparkleIcon />
                <span className="font-comic text-lg md:text-xl tracking-widest hidden md:inline">{genre}</span>
              </div>
           </div>

           {/* Center: Stats */}
           <div className="flex items-center gap-6 flex-1 justify-center">
              
              {/* Score */}
              <div className="flex flex-col items-center">
                 <span className="text-xs text-stone-400 font-bold uppercase tracking-widest">Score</span>
                 <span className="font-comic text-xl text-yellow-400 drop-shadow-[0_2px_0_rgba(0,0,0,1)]">{score.toLocaleString()}</span>
              </div>

              {/* Integrity Bar */}
              <div className="flex flex-col items-center w-32 md:w-48">
                 <div className="flex items-center gap-1 mb-1">
                   <HeartIcon filled={integrity > 0} />
                   <span className="text-xs text-stone-400 font-bold uppercase tracking-widest">Integrity</span>
                 </div>
                 <div className="w-full h-3 bg-stone-800 border border-stone-600 rounded-full overflow-hidden relative">
                    <div 
                      className={`h-full ${barColor} transition-all duration-500`} 
                      style={{ width: `${integrity}%` }}
                    ></div>
                    {/* Tick marks */}
                    <div className="absolute top-0 bottom-0 left-1/4 w-px bg-black/20"></div>
                    <div className="absolute top-0 bottom-0 left-1/2 w-px bg-black/20"></div>
                    <div className="absolute top-0 bottom-0 left-3/4 w-px bg-black/20"></div>
                 </div>
              </div>
           </div>

           {/* Right: Boss Status */}
            {antagonist && (
               <div className="hidden md:flex flex-col items-end mr-4 animate-pulse">
                   <span className="text-xs text-red-500 font-bold uppercase tracking-widest">Nemesis</span>
                   <span className="font-comic text-white">{antagonist.name}</span>
               </div>
            )}

           <button 
             onClick={() => {
               if (confirm("Restarting will take you back to the main menu.")) {
                 window.location.reload();
               }
             }} 
             className="text-xs text-stone-500 hover:text-white uppercase font-bold tracking-widest px-2"
           >
             Exit
           </button>
        </div>
      </header>
    );
  };

  const renderBossWarning = () => (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 pointer-events-none">
       <div className="w-full py-12 bg-red-600 border-y-8 border-black text-center transform -rotate-3 animate-[comic-shake_0.5s_ease-in-out_infinite]">
          <h2 className="text-6xl md:text-9xl font-comic text-white drop-shadow-[8px_8px_0_#000] tracking-tighter">
             BOSS BATTLE
          </h2>
          <div className="flex justify-center gap-4 mt-4">
             <SkullIcon />
             <p className="font-comic text-2xl text-black uppercase tracking-widest">Warning: Extreme Danger</p>
             <SkullIcon />
          </div>
       </div>
    </div>
  );

  const renderLoading = () => (
    <div className="flex flex-col items-center justify-center py-12 space-y-4 animate-pulse">
      <div className="w-16 h-16 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
      <p className="font-comic text-2xl text-yellow-400 uppercase tracking-widest">
        {stage === GenerationStage.WRITING ? 'Writing Script...' : 'Inking Panels...'}
      </p>
    </div>
  );

  const renderGameOver = () => (
    <div className="flex flex-col items-center justify-center py-12 text-center animate-comic-enter">
       <h2 className="text-6xl md:text-8xl font-comic text-red-600 mb-4 drop-shadow-[4px_4px_0_#000]">GAME OVER</h2>
       <p className="text-xl text-stone-300 font-body max-w-lg mb-8">
         Your timeline integrity has reached 0. The story ends here.
       </p>
       <div className="bg-stone-800 p-6 border-2 border-stone-600 rounded-lg mb-8">
         <span className="block text-stone-400 uppercase text-sm mb-2">Final Score</span>
         <span className="font-comic text-5xl text-yellow-400">{score.toLocaleString()}</span>
       </div>
       <button 
         onClick={() => window.location.reload()}
         className="bg-white text-black font-comic text-2xl px-8 py-4 border-4 border-black shadow-[4px_4px_0px_0px_#EF4444] hover:translate-y-1 hover:shadow-none hover:bg-red-100 transition-all"
       >
         Try Again
       </button>
    </div>
  );

  const renderControls = () => {
    if (stage === GenerationStage.GAME_OVER) return renderGameOver();

    if (stage !== GenerationStage.COMPLETE && stage !== GenerationStage.IDLE) {
       return renderLoading();
    }
    
    if (currentChoices.length === 0 && panels.length > 0) {
       return (
          <div className="flex flex-col items-center justify-center py-8 animate-pulse">
             <p className="font-comic text-xl text-stone-400 uppercase tracking-wide">
               Action continues...
             </p>
          </div>
       );
    }

    if (currentChoices.length > 0) {
      return (
        <div className="max-w-2xl mx-auto px-4 py-8">
          <h3 className="text-center font-comic text-2xl text-white mb-6 uppercase">What happens next?</h3>
          <div className="grid grid-cols-1 gap-4">
            {currentChoices.map((c, idx) => (
              <button
                key={idx}
                onClick={() => handleChoice(c)}
                className="
                  bg-white text-black font-comic text-xl p-4 md:p-6 
                  border-4 border-black shadow-[8px_8px_0px_0px_#EF4444] 
                  hover:translate-y-1 hover:shadow-[4px_4px_0px_0px_#EF4444] 
                  hover:bg-yellow-100
                  transition-all active:translate-y-2 active:shadow-none
                  text-left leading-tight w-full
                "
              >
                <span className="text-red-600 mr-2">{idx + 1}.</span> {c}
              </button>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] bg-stone-950 pb-20">
      {/* Warning Overlay */}
      {showBossWarning && renderBossWarning()}

      {/* Header */}
      {creationStep === 'STORY' && renderHUD()}

      {/* Main Content */}
      <main className={`transition-all duration-500 ${creationStep === 'STORY' ? 'pt-24' : 'pt-0'}`}>
        {creationStep === 'GENRE' && renderIntro()}
        {creationStep === 'CHARACTER' && renderCharacterCreation()}
        {creationStep === 'STORY' && (
          <div className="max-w-3xl mx-auto px-4">
            {panels.map((panel, index) => (
              <div key={panel.id}>
                 <ComicPanel 
                  data={panel} 
                  isLast={index === panels.length - 1} 
                />
                {/* Feedback Toast for Score/Integrity changes */}
                {(panel.integrityChange !== 0 || panel.scoreReward !== 0) && (
                  <div className="max-w-xl mx-auto mb-12 flex justify-center gap-4 animate-bounce">
                    {panel.integrityChange! < 0 && (
                      <span className="text-red-500 font-comic text-lg">Integrity {panel.integrityChange}</span>
                    )}
                    {panel.scoreReward! > 0 && (
                      <span className="text-yellow-400 font-comic text-lg">+{panel.scoreReward} PTS</span>
                    )}
                  </div>
                )}
              </div>
            ))}
            
            {error && (
               <div className="bg-red-900/50 border border-red-500 p-4 rounded text-center my-4">
                 <p className="text-red-200">{error}</p>
                 <button 
                   onClick={() => genre && character && handleTurn(genre, character, antagonist, panels.length > 0 ? panels[panels.length-1].choices[0] : null, 0, integrity, score, turnsSinceBoss)}
                   className="mt-2 bg-red-600 text-white px-4 py-2 rounded font-bold"
                 >
                   Try Again
                 </button>
               </div>
            )}

            <div ref={bottomRef} className="pt-4">
               {renderControls()}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;