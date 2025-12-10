import { GoogleGenAI, Type } from "@google/genai";
import { ComicPanelData, Character, Antagonist } from "../types";

// Initialize Gemini Client
// CRITICAL: process.env.API_KEY is handled by the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Models
const TEXT_MODEL = 'gemini-2.5-flash';
const IMAGE_MODEL = 'gemini-2.5-flash-image';

interface StoryGenerationResult {
  narrative: string;
  visualPrompt: string;
  choices: string[];
  integrityChange: number;
  scoreReward: number;
  antagonistDetails?: Antagonist;
}

/**
 * Generates the next part of the story (Text Only)
 */
export const generateStorySegment = async (
  genre: string,
  character: Character,
  antagonist: Antagonist | null,
  history: ComicPanelData[],
  userChoice: string | null,
  consecutiveAutoPanels: number,
  currentIntegrity: number,
  currentScore: number,
  isBossEncounter: boolean
): Promise<StoryGenerationResult> => {
  
  // Construct context from history
  const historyText = history.map((h, i) => 
    `Panel ${i + 1}: ${h.narrative} (Visual: ${h.imagePrompt})`
  ).join('\n');

  const characterContext = `
    Main Character: ${character.name}. 
    Archetype: ${character.archetype}. 
    Visuals: ${character.hairstyle}, ${character.clothing}, ${character.accessory}.
  `;

  const antagonistContext = antagonist 
    ? `MAIN ANTAGONIST: ${antagonist.name}, the ${antagonist.title}. Appearance: ${antagonist.appearance}.`
    : `MAIN ANTAGONIST: Not yet revealed.`;

  // Calculate Difficulty Tier based on score
  const difficultyLevel = Math.floor(currentScore / 300) + 1; // 1 = Easy, 2 = Medium, 3+ = Hard
  
  // Logic to determine if we allow auto-continue (0 choices)
  // Disable auto-continue during boss encounters to force player agency
  const allowAutoContinue = consecutiveAutoPanels < 2 && !isBossEncounter; 

  let prompt = "";
  if (history.length === 0) {
    prompt = `Start a new comic book story in the genre: "${genre}". 
    ${characterContext}
    
    Create the first panel. Establish the setting and introduce the protagonist.
    Visual Description: Must match ${character.appearance} exactly.
    Provide between 2 and 3 choices for the first action.
    Since this is the start, integrityChange is 0 and scoreReward is 0.
    `;
  } else {
    prompt = `
    You are a Game Master for an interactive comic. 
    Current Game State: 
    - Genre: ${genre}
    - Integrity (Health): ${currentIntegrity}% (If <= 0, the story MUST END tragically).
    - Score: ${currentScore}
    - Difficulty Level: ${difficultyLevel}.
    - Is Boss Encounter: ${isBossEncounter ? 'YES - THIS IS A MAJOR BATTLE' : 'No'}.
    
    ${characterContext}
    ${antagonistContext}

    Story History:
    ${historyText}
    
    The reader chose: "${userChoice || "Continue action"}".
    
    TASK:
    1. Evaluate the User's Choice (Score/Integrity).
    
    2. Write the Narrative:
       ${isBossEncounter 
          ? antagonist 
             ? `- The antagonist ${antagonist.name} is ATTACKING. Make it epic. High stakes.` 
             : `- SUDDENLY, A BOSS APPEARS! You MUST create a new, scary Main Antagonist fitting the genre. Introduce them dramatically.`
          : `- Continue the story naturally.`}
       
    3. Visual Prompt:
       - Detailed description for the artist. 
       ${isBossEncounter ? "- VISUALS MUST BE INTENSE, DYNAMIC ANGLES, EXPLOSIONS OR DARK MAGIC. FOCUS ON THE ANTAGONIST." : ""}
    
    4. Generate Next Choices:
       - If Game Over: Return empty list [].
       - If Boss Encounter: Provide tactical/combat choices. Risk is HIGH.
       - If Auto-Continue allowed: Return empty list [].
    `;
  }

  // Response Schema for structured output
  const schema = {
    type: Type.OBJECT,
    properties: {
      narrative: { 
        type: Type.STRING, 
        description: "The caption/dialogue." 
      },
      visualPrompt: { 
        type: Type.STRING,
        description: "Visual description for the image generator." 
      },
      choices: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: "Next options. Empty if Game Over or Auto-Continue."
      },
      integrityChange: {
        type: Type.INTEGER,
        description: isBossEncounter 
          ? "Large negative number (-20 to -60) for mistakes, small positive for critical hits." 
          : "Negative number for damage, 0 for neutral, small positive for healing."
      },
      scoreReward: {
        type: Type.INTEGER,
        description: isBossEncounter 
           ? "Large reward (+200 to +500) for surviving/winning." 
           : "Points awarded for the previous choice."
      },
      antagonistDetails: {
        type: Type.OBJECT,
        nullable: true,
        description: "Only populate this if a NEW antagonist is introduced in this specific panel.",
        properties: {
           name: { type: Type.STRING },
           title: { type: Type.STRING },
           appearance: { type: Type.STRING }
        }
      }
    },
    required: ["narrative", "visualPrompt", "choices", "integrityChange", "scoreReward"]
  };

  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        systemInstruction: "You are a master comic book writer. If Is Boss Encounter is YES, you must make the scene dramatic and dangerous."
      }
    });

    const text = response.text;
    if (!text) throw new Error("No text returned from Gemini");
    
    return JSON.parse(text) as StoryGenerationResult;
  } catch (error) {
    console.error("Story Generation Error:", error);
    throw error;
  }
};

/**
 * Generates the image for the panel
 */
export const generatePanelImage = async (visualPrompt: string): Promise<string> => {
  try {
    const enhancedPrompt = `${visualPrompt}, comic book art style, high contrast, cel shading, ink outlines, cinematic composition, masterpiece`;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [{ text: enhancedPrompt }]
      },
      config: {}
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Image Generation Error:", error);
    return `https://picsum.photos/800/800?grayscale&blur=2`; 
  }
};