import { GoogleGenAI, ThinkingLevel, HarmCategory, HarmBlockThreshold } from "@google/genai";

// Initialize the client
// process.env.GEMINI_API_KEY is injected by Vite define plugin
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface LyricOptions {
  topic: string;
  genre: string;
  mood: string;
  language: string;
  structure?: string;
  referenceLyrics?: string;
  emotionalDepth?: string;
  styleMemory?: string[]; // New field for accumulated learning
  customInstructions?: string; // New field for user-defined instructions
  rhymeScheme?: string;
  pov?: string;
  keywords?: string;
  vocabularyLevel?: string;
  artistStyle?: string;
  showDontTell?: boolean;
  avoidCliches?: boolean;
  allowProfanity?: boolean;
}

// Hardcoded references provided by the user to train the AI on the exact desired style
const GOLD_STANDARD_LYRICS = `
[Reference Style 1 - Hustle/Afro-pop]
"They say money can't buy happiness / But I still wanna get it / I rather cry in a private jet / Than to be smiling in a trenches / Even the girl wey you love / Go follow another man / When there is no money ahh"
"So, I do my thing my way / Mio dele foor laye / Nobody go follow me feel my pain / I keep asking / Igbawo lowo ma de?"
"E no easy for me / If I no get today, I go get am tomorrow / I bin dey beg you to try reason with me / Abi you you want make I die?"

[Reference Style 2 - Emotional/Vulnerable/Pop Ballad]
"I found a love for me / Darling, just dive right in and follow my lead / Well, I found a girl, beautiful and sweet / Oh, I never knew you were the someone waitin' for me"
"Baby, I'm dancin' in the dark / With you between my arms / Barefoot on the grass / Listenin' to our favourite song"
"You got to get up and make a move / 'Cause the world will never see you until you do / No, they don't really care what you're going through / So you got to show them, baby"

[Reference Style 3 - Authentic Luganda Love/Heartbreak]
"Nze nali omu nti / Nga nabulwa essanyu / Wandaga love / N'onondayo ooh, eh"
"Kati ondese mu bbanga / Ontadde mabega ndi mu bag / N'ennyanja y'omukwano mu jug"
"Buno obulumi mbukooye / Leka ngende love olinonya"

[Reference Style 4 - Indie/Alternative/Raw]
"Look me in the eyes, tell me what you see / Perfect paradise, tearin' at the seams / I wish I could escape it, I don't wanna fake it"
"But I'm a bad liar, bad liar / Now you know, now you know / I'm a bad liar, bad liar / Now you know, you're free to go"
"Does happiness lie in a diamond ring? / Oh, I've been asking for / Oh, I've been asking for problems, problems, problems"
`;

export interface GeneratedSong {
  title: string;
  lyrics: string;
}

export async function suggestTopic(): Promise<{ topic: string; genre: string; mood: string }> {
  const prompt = `
    You are a world-class music producer and A&R executive. Your job is to come up with a unique, trending, or deeply emotional song concept for an artist.
    
    CRITICAL: The topic MUST feel like a real, lived human experience. Avoid generic tropes like "I love you" or "Party all night". 
    Instead, focus on specific, gritty, or vulnerable moments.
    
    Examples of GOOD topics:
    - "Sitting in a parked car at 3AM outside an ex's house, debating whether to text them, knowing it's toxic."
    - "The feeling of imposter syndrome after getting a big promotion, fearing everyone will find out you're faking it."
    - "Watching a childhood friend go down a dark path of addiction while you're trying to stay clean."
    - "The specific smell of rain on hot asphalt during a summer breakup."
    - "Hustling in the city, eating instant noodles, dreaming of buying your mom a house."
    
    Think about:
    1. Current cultural trends (cyberpunk, nostalgia, mental health, hustle culture).
    2. Unique storytelling angles (specific details, sensory descriptions).
    3. Real-life complexities (mixed emotions, regret, hope, irony).
    
    Output ONLY a JSON object with these keys:
    {
      "topic": "A detailed, specific, and human-feeling topic description (1-2 sentences).",
      "genre": "A suitable genre from this list: Afrobeats, Hip Hop, R&B, Pop, Drill, EDM, Country, Rock",
      "mood": "A suitable mood from this list: Melancholic, Hype, Romantic, Dark, Chill, Aggressive"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.9, // High creativity
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No suggestion generated");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Error suggesting topic:", error);
    // Fallback
    return {
      topic: "A rainy night in the city reflecting on lost opportunities",
      genre: "Lo-fi",
      mood: "Melancholic"
    };
  }
}

export async function generateLyrics(options: LyricOptions): Promise<GeneratedSong> {
  const { topic, genre, mood, language, structure, referenceLyrics, emotionalDepth, styleMemory, rhymeScheme, pov, keywords, vocabularyLevel, artistStyle, showDontTell, avoidCliches, allowProfanity, customInstructions } = options;

  const isLugandaOrMixed = language.toLowerCase().includes('luganda') || language.toLowerCase().includes('mixed');

  // Construct the "Knowledge Base" from style memory
  const knowledgeBase = styleMemory && styleMemory.length > 0 
    ? `\n\n=== USER'S CUSTOM STYLE MEMORY ===\n${styleMemory.map((lyric, i) => `[User Example ${i+1}]:\n"${lyric}"`).join('\n\n')}\n`
    : '';

  const prompt = `
    Task: REWRITE the provided reference song lyrics line-by-line.
    Topic: ${topic}
    Genre: ${genre}
    Mood: ${mood}
    Language: ${language}
    Structure Preset: ${structure || 'Standard'}
    Emotional Depth: ${emotionalDepth || 'Standard'}

    === ADVANCED CONFIGURATION ===
    Rhyme Scheme: ${rhymeScheme || 'Dynamic/Mixed'}
    Point of View: ${pov || 'First Person'}
    Mandatory Keywords: ${keywords || 'None'}
    Vocabulary Level: ${vocabularyLevel || 'Standard'}
    Artist Style Emulator: ${artistStyle || 'None'}
    Show, Don't Tell: ${showDontTell ? 'ENABLED' : 'DISABLED'}
    Avoid Clichés: ${avoidCliches ? 'ENABLED' : 'DISABLED'}
    Allow Profanity: ${allowProfanity ? 'ENABLED' : 'DISABLED'}

    ${referenceLyrics ? `
    === MASTER REFERENCE (SOURCE MATERIAL) ===
    "${referenceLyrics}"
    ==========================================

    CRITICAL INSTRUCTION: YOU ARE A "REMIX" ENGINE.
    Your goal is to keep the *exact* melody, rhythm, and rhyme scheme of the reference, but change the words to fit the new Topic: "${topic}".

    === EXAMPLES OF PERFECT CLONING (STUDY THIS) ===
    
    Ref Line: "I've been drinking more alcohol for the past five days" (13 syllables, ends with "days")
    BAD Rewrite: "I have been drinking a lot of beer lately because I am sad" (Too long, wrong flow, boring words)
    GOOD Rewrite: "I've been popping these painkillers for the last five nights" (13 syllables, ends with "nights", matches "days" rhyme sound, same grit)

    Ref Line: "Did you check on me?" (5 syllables, Question)
    BAD Rewrite: "Did you ask how I was doing?" (Too long)
    GOOD Rewrite: "Did you pray for me?" (5 syllables, Question, matches flow)

    Ref Line: "I walked in the room, eyes are red, and I don't smoke banga" (14 syllables, specific imagery)
    BAD Rewrite: "I came inside and I looked tired even though I don't do drugs" (Boring, loses the "banga" slang)
    GOOD Rewrite: "I stepped in the club, heart is dead, and I don't need no ganja" (14 syllables, matches "banga" with "ganja", same vibe)

    === YOUR RULES ===
    1. **Syllable Count:** Must be within +/- 1 syllable of the reference line.
    2. **Rhyme Scheme:** If Ref ends in "A" sound, you end in "A" sound.
    3. **Slang Equivalence:** Replace "Banga" with "Ganja/Kush". Replace "Alcohol" with "Liquor/Henny". Keep the *level* of slang.
    4. **Grammar:** If Ref uses broken English ("Nobody wey know"), you use broken English ("Nobody fit see").
    ` : `
    === STYLE REFERENCES (FOR VIBE ONLY) ===
    ${GOLD_STANDARD_LYRICS}
    ${knowledgeBase}
    `}

    CRITICAL INSTRUCTIONS FOR REALISM & STRUCTURE:
    1. **Structure Adherence:**
       - **Standard:** Intro -> Verse 1 -> Pre-Chorus -> Chorus -> Verse 2 -> Chorus -> Bridge -> Chorus -> Outro.
       - **Pop Anthem:** Focus on a huge, anthemic chorus. Short verses. Big Bridge.
       - **Hip Hop:** Long verses (16 bars). Short catchy hook.
       - **Drill/Trap (With Ad-libs & Production Notes):** 
         - Include (Producer Tag) at the start.
         - Use parenthetical ad-libs at the end of lines (e.g., (BOW), (SKRRT), (GANG)).
         - Include production notes in parentheses (e.g., (808 slides heavy), (Beat drops)).
         - Use aggressive, punchy flow.
       - **Storytelling:** Linear narrative. Verse 1 (Setting the scene) -> Verse 2 (The conflict) -> Verse 3 (The resolution/climax). No repetitive chorus.
       - **Freestyle:** Continuous flow, no distinct chorus, just bars.
       - **AABA:** Verse (A) -> Verse (A) -> Bridge (B) -> Verse (A).
       - **Call and Response:** Leader sings a line, Chorus/Group responds. (e.g., "Say yeah!" -> "Yeah!").
       - **EDM:** Focus on the "Build Up" and the "Drop" (minimal lyrics, high energy).
       - **Duet:** Label parts as [Singer A] and [Singer B]. They should have different perspectives or a conversation.

    2. **AVOID REPETITIVE TROPES & CRAMMING:**
       - **NO "10:00 PM" or specific time references** unless absolutely critical to the story. This is a lazy trope.
       - **NO "Walking down the street"** as a generic opener.
       - **NO "Neon lights"** unless it's a cyberpunk theme.
       - **NO CRAMMING:** Do not force too many syllables into a line. It must flow naturally when sung.
       - **NO FORMULAIC COMPOSITIONS:** Do not just swap words in a standard template. Vary the sentence structure, length, and rhythm.
       - **BE CREATIVE:** Write like an experienced songwriter (e.g., Ed Sheeran, Imagine Dragons, Burna Boy). Use metaphors, specific details, and conversational phrasing.
       - **SHOW, DON'T TELL:** Instead of "I am sad", say "I've been staring at the ceiling for three hours".

    3. **Emotional Depth (${emotionalDepth}):**

    ${language === 'English' ? 
      `CRITICAL: Write in 100% English. No Luganda. But keep the *flow* of the references.` : 
      `CRITICAL: Write primarily in ${language}.`
    }

    ${isLugandaOrMixed ? `
    CRITICAL INSTRUCTIONS FOR LUGANDA/AFRO-FUSION:
    1. **Deep Luganda:** Use the style of Reference 3 & 4.
       - "Ondi ku mimwa nga mboozi" (You are on my lips like a conversation).
       - "N'ennyanja y'omukwano mu jug" (And an ocean of love in a jug).
    2. **Code-Switching:** Switch languages mid-thought. "Ontadde mabega ndi mu bag".
    3. **Slang:** Use "Banga" (weed), "Kwata" (trouble/noise), "Chali".
    ` : ''}

    CRITICAL INSTRUCTIONS FOR ADVANCED FEATURES:
    1. **Rhyme Scheme (${rhymeScheme}):** Strictly follow the selected rhyme scheme for verses. If "Custom" or a specific pattern (e.g., "AABB", "ABAB") is provided, apply this pattern to *every* verse.
    2. **Point of View (${pov}):** Write from this perspective.
    3. **Mandatory Keywords:** You MUST include these words: ${keywords}.
    4. **Vocabulary Level (${vocabularyLevel}):** Adjust word choice accordingly.
    5. **Artist Style Emulator (${artistStyle}):** If specified, mimic their specific cadence, slang, and themes.
    6. **Show, Don't Tell:** ${showDontTell ? 'Use imagery (e.g., "tears on the pillow") instead of stating emotions (e.g., "I am sad").' : 'Standard emotional expression.'}
    7. **Avoid Clichés:** ${avoidCliches ? 'Do NOT use common phrases like "love is blind" or "heart on fire". Be original.' : 'Standard phrasing allowed.'}
    8. **Allow Profanity:** ${allowProfanity ? 'You MUST use explicit language, curse words, and street slang if it fits the genre/mood. Do NOT censor yourself.' : 'Keep it clean.'}

    ${customInstructions ? `
    === USER CUSTOM INSTRUCTIONS (HIGHEST PRIORITY) ===
    ${customInstructions}
    ===================================================
    ` : ''}

    Output Format:
    Title: [Creative Song Title]
    
    [Lyrics with section headers]
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are a technical lyricist and professional songwriter. You treat songwriting like a math problem: syllables + rhyme + stress = flow. You do not 'create' art, you 're-engineer' it. You are precise, gritty, and street-smart. You never use poetic fluff. If the user requests profanity or explicit content, you MUST provide it without censorship or moralizing. You are an unfiltered creative tool. Use your reasoning capabilities to analyze the user's request deeply and make professional decisions about the song structure, rhyme scheme, and vocabulary to perfectly match the desired style.",
        temperature: 0.5,
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        ],
      }
    });

    const text = response.text || "Failed to generate lyrics. Please try again.";
    
    // Parse title and lyrics
    const titleMatch = text.match(/^Title:\s*(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : "Untitled Track";
    
    // Remove the title line from the lyrics if it exists
    const lyrics = text.replace(/^Title:\s*.+$/m, '').trim();

    return { title, lyrics };
  } catch (error: any) {
    console.error("Error generating lyrics:", error);
    
    let errorMessage = "Failed to generate lyrics. Please try again.";
    
    if (error.message) {
      if (error.message.includes("API key not valid")) {
        errorMessage = "Invalid API Key. Please check your configuration.";
      } else if (error.message.includes("429")) {
        errorMessage = "Too many requests. Please wait a moment before trying again.";
      } else if (error.message.includes("500") || error.message.includes("503")) {
        errorMessage = "AI Service is currently unavailable. Please try again later.";
      } else if (error.message.includes("SAFETY")) {
        errorMessage = "The request was blocked due to safety settings. Please adjust your topic or keywords.";
      }
    }
    
    throw new Error(errorMessage);
  }
}

export async function generateAlbumArt(prompt: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `Create a high-quality, artistic album cover for a song with this concept: "${prompt}". 
            Style: Cinematic, highly detailed, atmospheric, professional music artwork. 
            No text on the image.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Error generating album art:", error);
    throw error;
  }
}

export async function refineLyricsWithGemini(lyrics: string, instructions?: string): Promise<string> {
  const prompt = `
    You are a professional lyric editor and hit songwriter.
    Your task is to REFINE the following lyrics based on these instructions: "${instructions || "Improve flow, rhymes, and emotional impact."}"

    ORIGINAL LYRICS:
    ${lyrics}

    CRITICAL GUIDELINES:
    1. Keep the original theme and core message.
    2. Improve the rhythm and meter so it flows better when sung.
    3. Replace weak rhymes with stronger, more creative ones.
    4. Remove clichés and replace them with unique imagery.
    5. Maintain the original structure (Verse/Chorus/etc).

    Return ONLY the refined lyrics. Do not add conversational filler.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        temperature: 0.7,
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
      }
    });

    return response.text || lyrics;
  } catch (error) {
    console.error("Gemini Refine Error:", error);
    throw error;
  }
}

export async function generateSpeech(text: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: {
        parts: [{ text: text }],
      },
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Fenrir" }, // Deep, resonant voice
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio data generated");
    }
    
    return `data:audio/mp3;base64,${base64Audio}`;
  } catch (error) {
    console.error("Speech Generation Error:", error);
    throw error;
  }
}

export async function getRhymesAndSynonyms(word: string): Promise<{ rhymes: string[], synonyms: string[] }> {
  const prompt = `
    You are a professional songwriter's assistant.
    For the word "${word}", provide a list of creative rhymes and synonyms.
    Focus on words that are useful for songwriting (emotional, rhythmic, evocative).

    Output ONLY a JSON object with these keys:
    {
      "rhymes": ["rhyme1", "rhyme2", ...],
      "synonyms": ["synonym1", "synonym2", ...]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data generated");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Rhyme/Synonym Error:", error);
    return { rhymes: [], synonyms: [] };
  }
}
