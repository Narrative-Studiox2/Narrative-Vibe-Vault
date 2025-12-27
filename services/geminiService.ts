
import { GoogleGenAI, Type } from "@google/genai";
import { AISuggestion, Folder, LinkItem } from '../types';
import { TONE_TAGS, GENRE_TAGS } from '../constants';

// Initialize the API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const categorizeLink = async (
  url: string,
  userNotes: string,
  existingFolders: Folder[]
): Promise<AISuggestion> => {
  try {
    const folderNames = existingFolders.map(f => f.name).join(', ');
    const tones = TONE_TAGS.join(', ');
    const genres = GENRE_TAGS.join(', ');

    const prompt = `
      Analyze the following URL and User Notes to categorize this content link.
      
      URL: ${url}
      User Notes: ${userNotes}
      
      Available Folders: [${folderNames}]
      Available Tones: [${tones}]
      Available Genres: [${genres}]
      
      Task:
      1. Suggest the BEST fitting Folder from the provided list.
      2. Suggest up to 2 Tone tags from the provided list.
      3. Suggest up to 2 Genre tags from the provided list.
      4. Write a very short (1 sentence) description of what this likely is.
      5. Provide a confidence level.
      
      Return ONLY valid JSON matching the schema.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            folderName: { type: Type.STRING, description: "The exact name of the suggested folder" },
            toneTags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Array of suggest tone strings" },
            genreTags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Array of suggested genre strings" },
            description: { type: Type.STRING, description: "Short description of content" },
            confidence: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          },
          required: ['folderName', 'toneTags', 'genreTags', 'confidence']
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return result as AISuggestion;

  } catch (error) {
    console.error("Gemini API Error:", error);
    // Fallback if API fails
    return {
      folderName: existingFolders[0]?.name || 'To Study',
      toneTags: [],
      genreTags: [],
      confidence: 'Low',
      description: 'Could not auto-categorize.'
    };
  }
};

export const analyzeVault = async (
  query: string,
  links: LinkItem[],
  folders: Folder[]
): Promise<string> => {
  try {
    // Prepare context from links
    // Limit to recent 50 links to avoid token limits if list is huge, or map concise data
    const contextData = links.map(l => {
        const folderNames = l.folderIds
            .map(id => folders.find(f => f.id === id)?.name)
            .filter(Boolean)
            .join(', ');
        return `- Title: "${l.title}"\n  Desc: "${l.description}"\n  Notes: "${l.notes}"\n  Folders: [${folderNames}]\n  Tags: [${l.toneTags.join(', ')}, ${l.genreTags.join(', ')}]`;
    }).join('\n\n');

    const prompt = `
      You are the "Vibe Vault AI", an intelligent assistant for a creative inspiration library.
      
      User Query: "${query}"
      
      Here is the content of the user's vault (list of saved links):
      
      ${contextData}
      
      Answer the user's question based on the content above. Be helpful, creative, and insightful. 
      If they ask for a summary, look for patterns in tones and genres.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "I couldn't analyze the vault at this moment.";

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Sorry, I encountered an error while analyzing your vault. Please try again.";
  }
};

export const generateFolderImage = async (
  userPrompt: string,
  contextLinks: LinkItem[],
  size: '1K' | '2K' | '4K'
): Promise<string | null> => {
    try {
        // Summarize context from the folder links to give the model a "vibe"
        const contextSummary = contextLinks.map(l => 
            `[${l.platform}] ${l.title}: ${l.description} (Tags: ${l.toneTags.join(',')}, ${l.genreTags.join(',')})`
        ).join('\n').slice(0, 8000); // Allow substantial context for Gemini Pro

        const fullPrompt = `
            You are a creative director visualization tool helping a user visualize the "Hero Image" for a moodboard folder.
            
            Context: The user has a folder of inspiration links with the following content:
            ${contextSummary}
            
            Task: Generate a high-quality visual image that captures the collective "Vibe" of this folder, while strictly incorporating the user's specific direction.
            
            User Direction: "${userPrompt}"
            
            The image should be artistic, high resolution, and visually striking.
        `;

        // Check for API Key selection (Required for Veo/Pro Image models)
        if ((window as any).aistudio) {
            const hasKey = await (window as any).aistudio.hasSelectedApiKey();
            if (!hasKey) {
                await (window as any).aistudio.openSelectKey();
            }
        }

        // Create new instance to ensure key is fresh from selection
        const dynamicAi = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        const response = await dynamicAi.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: { parts: [{ text: fullPrompt }] },
            config: {
                imageConfig: {
                    imageSize: size,
                    aspectRatio: "16:9" // Cinematic aspect ratio for hero images
                }
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
             if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
             }
        }
        return null;

    } catch (error) {
        console.error("Image Gen Error:", error);
        throw error;
    }
};
