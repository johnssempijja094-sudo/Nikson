import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { generateLyrics, suggestTopic, LyricOptions, generateAlbumArt, refineLyricsWithGemini, generateSpeech, getRhymesAndSynonyms } from '../services/gemini';
import { refineLyricsWithChatGPT } from '../services/openai';
import { Mic2, Music2, Sparkles, Copy, RefreshCw, Globe2, Settings2, ChevronDown, ChevronUp, X, Info, BrainCircuit, Cpu, MessageSquareText, Image as ImageIcon, Wand2, Play, Pause, FileText, Search, BookOpen, Layout, Maximize2, Minimize2 } from 'lucide-react';
import jsPDF from 'jspdf';

const GENRES = [
  "Afrobeats", "Afro-fusion", "Amapiano", "Dancehall", "Hip Hop", "Trap", "Drill", "Grime",
  "R&B", "Soul", "Neo-Soul", "Funk", "Disco",
  "Pop", "K-Pop", "J-Pop", "Latin Pop",
  "Reggae", "Ska", "Reggaeton", "Bachata", "Salsa",
  "Rock", "Alt-Rock", "Indie Rock", "Punk", "Metal", "Emo",
  "Country", "Folk", "Indie Folk", "Americana", "Bluegrass",
  "Jazz", "Blues", "Gospel", "Christian Contemporary",
  "EDM", "House", "Techno", "Trance", "Dubstep", "Drum & Bass", "Lo-fi", "Synthwave",
  "Classical", "Opera", "Musical Theatre", "Spoken Word", "Custom"
];
const MOODS = [
  "Hustle/Grind", 
  "Melancholic", 
  "Vibey", 
  "Party", 
  "Romantic", 
  "Heartbroken", 
  "Spiritual", 
  "Aggressive",
  "Chill/Relaxed",
  "Confident/Flexing",
  "Nostalgic",
  "Inspirational",
  "Seductive",
  "Betrayal",
  "Gratitude",
  "Patriotic",
  "Happy/Joyful",
  "Sad/Depressed",
  "Angry/Furious",
  "Anxious/Nervous",
  "Hopeful/Optimistic",
  "Dark/Gothic",
  "Funny/Comedic",
  "Sarcastic",
  "Dreamy/Ethereal",
  "Energetic/Hype",
  "Peaceful/Serene",
  "Lonely/Isolated",
  "Rebellious",
  "Mysterious",
  "Sensual/Sexy",
  "Playful",
  "Serious/Solemn",
  "Crazy/Manic",
  "Confused/Lost",
  "Empowered/Strong",
  "Regretful",
  "Jealous",
  "Grateful/Blessed",
  "Cold/Heartless",
  "Trippy/Psychedelic",
  "Custom"
];
const LANGUAGES = [
  "English", 
  "Luganda", 
  "Pidgin English", 
  "Swahili", 
  "Yoruba", 
  "Igbo", 
  "Hausa",
  "Twi",
  "Zulu",
  "Xhosa",
  "Amharic",
  "Somali",
  "French", 
  "Spanish", 
  "Portuguese", 
  "German", 
  "Italian", 
  "Dutch", 
  "Russian", 
  "Chinese (Mandarin)", 
  "Japanese", 
  "Korean", 
  "Hindi", 
  "Arabic", 
  "Turkish", 
  "Vietnamese", 
  "Thai", 
  "Indonesian", 
  "Tagalog",
  "Mixed (Afro-fusion)",
  "Mixed (Spanglish)",
  "Mixed (Franglais)",
  "Custom"
];
const STRUCTURES = [
  "Standard (Verse-Chorus)", 
  "Pop Anthem (Intro-V1-Pre-Ch-V2-Pre-Ch-Bridge-Ch-Outro)",
  "Hip Hop (16 Bar Verses + Hook)",
  "Drill/Trap (With Ad-libs & Production Notes)",
  "Storytelling (Linear/No Chorus)", 
  "Freestyle (Continuous Flow)", 
  "Rap Cypher (Back to Back)", 
  "AABA (Classic Jazz/Pop)",
  "Call and Response (African/Gospel)",
  "EDM Structure (Build-Drop-Verse-Build-Drop)",
  "Duet (Two Voices/Perspectives)",
  "Spoken Word / Poetry",
  "Short Skit / Interlude",
  "Custom"
];
const DEPTHS = [
  "Surface/Fun", 
  "Standard", 
  "Deep/Vulnerable", 
  "Philosophical", 
  "Abstract/Poetic",
  "Aggressive/Confrontational",
  "Nostalgic/Sentimental",
  "Dark/Twisted",
  "Hopeful/Uplifting",
  "Sarcastic/Witty",
  "Romantic/Passionate",
  "Heartbroken/Despair",
  "Spiritual/Transcendent",
  "Storytelling/Narrative",
  "Custom"
];

const RHYME_SCHEMES = ["Dynamic/Mixed", "AABB (Couplets)", "ABAB (Alternate)", "XAXA (Simple)", "AAAA (Monorhyme)", "AABBA (Limerick)", "ABBA (Enclosed)", "AA BB CC (Couplet Chain)", "Free Verse", "Custom"];
const POVS = ["First Person (I/Me)", "Second Person (You)", "Third Person (He/She/They)", "Narrator/Observer"];
const VOCAB_LEVELS = ["Standard", "Street/Slang", "Simple/Direct", "Poetic/Complex", "Academic/Formal"];

const EXAMPLE_LYRICS = [
  {
    label: "Melodic Drill (Valentine's)",
    text: "(INTRO)\n(Dark piano melody loops softly)\n“What would I do without your smart mouth…”\n(Producer Tag: “Cupid on the beat, boy!”)\nYeah. Look.\n\n(CHORUS: THE LEGEND FLOW)\nAll of me loves all of you (ALL OF IT)\nFlaws and scars, yeah I love that too (LOVE THAT)\nPerfect imperfections in the booth (GRRT)\nYou crazy, I’m insane — perfect rhythm. (WOI)"
  },
  {
    label: "Afro-Pop Hustle",
    text: "They say money can't buy happiness / But I still wanna get it / I rather cry in a private jet / Than to be smiling in a trenches"
  },
  {
    label: "Emotional Ballad",
    text: "I've been drinking more alcohol for the past five days / Did you check on me? / Now, did you look for me? / I walked in the room, eyes are red, and I don't smoke banga"
  },
  {
    label: "Rap Flow",
    text: "I stepped in the club, heart is dead, and I don't need no ganja / Looking for a way to escape the drama / But the drama follows me like a shadow in the summer"
  },
  {
    label: "Poetic/Abstract",
    text: "The neon lights are bleeding on the pavement / Reflections of a life I haven't lived yet / We are ghosts in the machine, searching for a signal"
  },
  {
    label: "Trap/Drill",
    text: "Ops outside, we don't hide, we slide / Black hoodie on, demons in my mind / Money on the table, loyalty is a fable / Watch your back cause the streets are unstable"
  },
  {
    label: "Amapiano Vibe",
    text: "Log drum hitting my chest like a heartbeat / Shakers going shh-shh, moving my feet / Piano keys dancing, spirits enhancing / We don't sleep tonight, we just keep advancing"
  },
  {
    label: "Reggae/Dancehall",
    text: "One love, one heart, let's get together / No matter the weather, we stand forever / Babylon system is falling down / But the righteous people wear the crown"
  },
  {
    label: "R&B Smooth",
    text: "Baby, the way you move is like a melody / Stuck in my head, playing on repeat / Your touch is fire, burning desire / Can't get enough, taking me higher"
  },
  {
    label: "Gospel/Inspirational",
    text: "Through the storm and the rain, I will praise Your name / You took away my shame, I'm never the same / Grace like a river, flowing forever / Your love is the anchor that holds me together"
  },
  {
    label: "Rock/Alternative",
    text: "Screaming at the walls, but nobody hears / Drowning in a sea of my own tears / Guitar distortion, mind contortion / Breaking the chains of this distortion"
  },
  {
    label: "Country Story",
    text: "Dusty boots on a dirt road, heading home / Sun setting low, feeling all alone / Whiskey in the jar, guitar in the car / Chasing a dream that's gone too far"
  }
];

// Key for storing learned style data in localStorage
const STYLE_MEMORY_KEY = 'lyric_generator_style_memory';
const HISTORY_KEY = 'lyric_generator_history';

interface HistoryItem {
  id: string;
  date: string;
  title: string;
  lyrics: string;
  topic: string;
  genre: string;
  mood: string;
}

export default function LyricGenerator() {
  const [topic, setTopic] = useState('');
  const [genre, setGenre] = useState(GENRES[0]);
  const [customGenre, setCustomGenre] = useState('');
  const [mood, setMood] = useState(MOODS[0]);
  const [customMood, setCustomMood] = useState('');
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [customLanguage, setCustomLanguage] = useState('');
  const [structure, setStructure] = useState(STRUCTURES[0]);
  const [customStructure, setCustomStructure] = useState('');
  const [emotionalDepth, setEmotionalDepth] = useState(DEPTHS[1]);
  const [customEmotionalDepth, setCustomEmotionalDepth] = useState('');
  const [referenceLyrics, setReferenceLyrics] = useState('');
  
  const [lyrics, setLyrics] = useState('');
  const [title, setTitle] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRandomizing, setIsRandomizing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [showTechInfo, setShowTechInfo] = useState(false);
  const [albumArt, setAlbumArt] = useState<string | null>(null);
  const [isGeneratingArt, setIsGeneratingArt] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Studio & Tools State
  const [isStudioMode, setIsStudioMode] = useState(false);
  const [rhymeSearch, setRhymeSearch] = useState('');
  const [rhymeResults, setRhymeResults] = useState<{ rhymes: string[], synonyms: string[] } | null>(null);
  const [isSearchingRhymes, setIsSearchingRhymes] = useState(false);
  
  const [error, setError] = useState('');
  
  const [copied, setCopied] = useState(false);
  
  const lyricsEndRef = useRef<HTMLDivElement>(null);

  // Advanced Options State
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [rhymeScheme, setRhymeScheme] = useState(RHYME_SCHEMES[0]);
  const [customRhymeScheme, setCustomRhymeScheme] = useState('');
  const [pov, setPov] = useState(POVS[0]);
  const [keywords, setKeywords] = useState('');
  const [vocabularyLevel, setVocabularyLevel] = useState(VOCAB_LEVELS[0]);
  const [artistStyle, setArtistStyle] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [showDontTell, setShowDontTell] = useState(false);
  const [avoidCliches, setAvoidCliches] = useState(false);
  const [allowProfanity, setAllowProfanity] = useState(false);

  // Style Memory State
  const [styleMemory, setStyleMemory] = useState<string[]>([]);
  const [showMemoryManager, setShowMemoryManager] = useState(false);
  const [isOpenAIConfigured, setIsOpenAIConfigured] = useState(false);

  // History State
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load style memory on mount
  useEffect(() => {
    fetch('/api/config/status')
      .then(res => res.json())
      .then(data => setIsOpenAIConfigured(data.openai))
      .catch(err => console.error("Failed to check OpenAI config", err));

    const memory = localStorage.getItem(STYLE_MEMORY_KEY);
    if (memory) {
      setStyleMemory(JSON.parse(memory));
    }
    
    const savedHistory = localStorage.getItem(HISTORY_KEY);
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  const saveToHistory = (lyrics: string, title: string, topic: string, genre: string, mood: string) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      title,
      lyrics,
      topic,
      genre,
      mood
    };
    
    const newHistory = [newItem, ...history].slice(0, 50);
    setHistory(newHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
  };

  const loadFromHistory = (item: HistoryItem) => {
    setTopic(item.topic);
    setGenre(item.genre);
    setMood(item.mood);
    setTitle(item.title);
    setLyrics(item.lyrics);
    setShowHistory(false);
  };

  const clearHistory = () => {
    if (confirm("Clear all generation history?")) {
      setHistory([]);
      localStorage.removeItem(HISTORY_KEY);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    
    setIsLoading(true);
    setError('');
    setLyrics(''); 
    
    try {
      // 1. Update style memory if new reference provided
      let currentMemory = [...styleMemory];
      if (referenceLyrics.trim()) {
        if (!currentMemory.includes(referenceLyrics.trim())) {
          currentMemory.push(referenceLyrics.trim());
          if (currentMemory.length > 5) {
            currentMemory = currentMemory.slice(-5);
          }
          setStyleMemory(currentMemory);
          localStorage.setItem(STYLE_MEMORY_KEY, JSON.stringify(currentMemory));
        }
      }

      // 2. Generate lyrics using the accumulated style memory
      const result = await generateLyrics({ 
        topic, 
        genre: genre === "Custom" ? customGenre : genre, 
        mood: mood === "Custom" ? customMood : mood, 
        language: language === "Custom" ? customLanguage : language, 
        structure: structure === "Custom" ? customStructure : structure,
        emotionalDepth: emotionalDepth === "Custom" ? customEmotionalDepth : emotionalDepth,
        referenceLyrics: referenceLyrics.trim() || undefined,
        styleMemory: currentMemory, // Pass the full history
        // New options
        rhymeScheme: rhymeScheme === "Custom" ? customRhymeScheme : rhymeScheme,
        pov,
        keywords,
        vocabularyLevel,
        artistStyle,
        customInstructions,
        showDontTell,
        avoidCliches,
        allowProfanity
      });
      
      setLyrics(result.lyrics);
      setTitle(result.title);
      saveToHistory(result.lyrics, result.title, topic, genre, mood);
    } catch (err: any) {
      setError(err.message || 'Failed to generate lyrics. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearMemory = () => {
    if (confirm("Are you sure you want to clear the AI's learned style memory? This cannot be undone.")) {
      setStyleMemory([]);
      localStorage.removeItem(STYLE_MEMORY_KEY);
    }
  };

  const deleteMemoryItem = (index: number) => {
    const newMemory = [...styleMemory];
    newMemory.splice(index, 1);
    setStyleMemory(newMemory);
    localStorage.setItem(STYLE_MEMORY_KEY, JSON.stringify(newMemory));
  };

  // Auto-scroll to lyrics when generated
  useEffect(() => {
    if (lyrics && lyricsEndRef.current) {
      lyricsEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [lyrics]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(`${title}\n\n${lyrics}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRandomize = async () => {
    setIsRandomizing(true);
    try {
      const suggestion = await suggestTopic();
      setTopic(suggestion.topic);
      
      // Try to match the suggested genre to our list, or default to Custom
      // Simple fuzzy match
      const matchedGenre = GENRES.find(g => g.toLowerCase().includes(suggestion.genre.toLowerCase())) || "Custom";
      setGenre(matchedGenre);
      if (matchedGenre === "Custom") setCustomGenre(suggestion.genre);

      // Try to match the suggested mood to our list, or default to Custom
      const matchedMood = MOODS.find(m => m.toLowerCase().includes(suggestion.mood.toLowerCase())) || "Custom";
      setMood(matchedMood);
      if (matchedMood === "Custom") setCustomMood(suggestion.mood);

      // Randomize other parameters for variety
      setStructure(STRUCTURES[Math.floor(Math.random() * (STRUCTURES.length - 1))]);
      setEmotionalDepth(DEPTHS[Math.floor(Math.random() * (DEPTHS.length - 1))]);
    } catch (e) {
      console.error("Randomize failed", e);
      // Fallback to simple random
      const randomTopic = ["Cyberpunk Love Story", "Hustle in the City", "Broken Dreams", "Summer Vibes", "Late Night Drive"][Math.floor(Math.random() * 5)];
      setTopic(randomTopic);
    } finally {
      setIsRandomizing(false);
    }
  };

  const handleRefine = async () => {
    if (!lyrics) return;
    setIsRefining(true);
    try {
      let refined;
      if (isOpenAIConfigured) {
        refined = await refineLyricsWithChatGPT(lyrics, customInstructions);
      } else {
        // Fallback to Gemini if OpenAI is not configured
        refined = await refineLyricsWithGemini(lyrics, customInstructions);
      }
      setLyrics(refined);
    } catch (e: any) {
      console.error("Refine failed", e);
      setError(e.message || "Failed to refine lyrics.");
    } finally {
      setIsRefining(false);
    }
  };

  const handleGenerateArt = async () => {
    if (!topic) return;
    setIsGeneratingArt(true);
    try {
      const art = await generateAlbumArt(topic);
      setAlbumArt(art);
    } catch (e: any) {
      console.error("Art generation failed", e);
      setError("Failed to generate album art. Please try again.");
    } finally {
      setIsGeneratingArt(false);
    }
  };

  const togglePlayback = async () => {
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      if (!audioUrl) {
        await handleGenerateSpeech();
      } else {
        audioRef.current?.play();
        setIsPlaying(true);
      }
    }
  };

  const handleGenerateSpeech = async () => {
    if (!lyrics) return;
    setIsGeneratingSpeech(true);
    try {
      // Generate speech for title + lyrics (truncated for demo if too long)
      const textToSpeak = `${title}. ${lyrics.slice(0, 1000)}`; 
      const url = await generateSpeech(textToSpeak);
      setAudioUrl(url);
      
      // Auto-play
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setIsPlaying(false);
      audio.play();
      setIsPlaying(true);
    } catch (e: any) {
      console.error("Speech generation failed", e);
      setError("Failed to generate audio demo.");
    } finally {
      setIsGeneratingSpeech(false);
    }
  };

  const handleExportPDF = () => {
    if (!lyrics || !title) return;
    
    const doc = new jsPDF();
    
    // Add Title
    doc.setFontSize(24);
    doc.text(title, 20, 20);
    
    // Add Metadata
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Topic: ${topic}`, 20, 30);
    doc.text(`Genre: ${genre} | Mood: ${mood}`, 20, 35);
    
    // Add Lyrics
    doc.setFontSize(12);
    doc.setTextColor(0);
    const splitLyrics = doc.splitTextToSize(lyrics, 170);
    doc.text(splitLyrics, 20, 50);
    
    // Add Footer
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Generated by Lyrical AI - Powered by Gemini Pro", 20, 280);
    
    doc.save(`${title.replace(/\s+/g, '-').toLowerCase()}.pdf`);
  };

  const handleRhymeSearch = async () => {
    if (!rhymeSearch.trim()) return;
    setIsSearchingRhymes(true);
    try {
      const results = await getRhymesAndSynonyms(rhymeSearch);
      setRhymeResults(results);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSearchingRhymes(false);
    }
  };

  return (
    <div className={`min-h-screen w-full relative overflow-hidden text-white/90 font-sans selection:bg-indigo-500/30 transition-colors duration-700 ${isStudioMode ? 'bg-[#050505]' : 'bg-[#0a0a0a]'}`}>
      {/* Background Atmosphere */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className={`absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full blur-[120px] transition-all duration-1000 ${isStudioMode ? 'bg-indigo-900/10' : 'bg-indigo-600/10'}`} />
        <div className={`absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full blur-[120px] transition-all duration-1000 ${isStudioMode ? 'bg-emerald-900/10' : 'bg-emerald-600/10'}`} />
      </div>

      {/* Tech Info Modal */}
      <AnimatePresence>
        {showTechInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowTechInfo(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#111] border border-white/10 rounded-2xl max-w-2xl w-full p-6 md:p-8 shadow-2xl relative overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="absolute top-0 right-0 p-4">
                <button 
                  onClick={() => setShowTechInfo(false)}
                  className="text-white/40 hover:text-white transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-indigo-500/20 text-indigo-400">
                  <BrainCircuit size={24} />
                </div>
                <h2 className="text-2xl font-light tracking-tight text-white">Under the Hood</h2>
              </div>

              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="mt-1 text-emerald-400 shrink-0">
                    <Cpu size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white mb-1">Large Language Models (LLMs)</h3>
                    <p className="text-white/60 text-sm leading-relaxed">
                      Used for lyric generation. Models like GPT-4 and Gemini are trained on vast datasets of existing song lyrics to understand rhyme schemes, metaphors, and narrative structures.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="mt-1 text-purple-400 shrink-0">
                    <BrainCircuit size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white mb-1">Deep Learning & Neural Networks</h3>
                    <p className="text-white/60 text-sm leading-relaxed">
                      These "mimic how our brain works" by recognizing patterns in melodies, rhythms, and harmonies from existing musical datasets to create new compositions.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="mt-1 text-amber-400 shrink-0">
                    <MessageSquareText size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white mb-1">Natural Language Processing (NLP)</h3>
                    <p className="text-white/60 text-sm leading-relaxed">
                      Essential for interpreting user prompts (e.g., "sad breakup song in a minor key") and translating those into a specific lyrical tone and style.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/5 text-center flex flex-col gap-2">
                <p className="text-xs text-white/30 uppercase tracking-widest">Powered by Gemini 2.0 Flash Thinking & GPT-4</p>
                <div className="flex justify-center gap-4 text-[10px] font-mono">
                  <span className="text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Gemini Active
                  </span>
                  <span className={`${isOpenAIConfigured ? 'text-emerald-400' : 'text-amber-400'} flex items-center gap-1`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isOpenAIConfigured ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span> 
                    Refinement: {isOpenAIConfigured ? 'GPT-4' : 'Gemini Pro'}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
          >
            <div className="bg-red-500/10 border border-red-500/20 backdrop-blur-xl text-red-200 p-4 rounded-2xl shadow-2xl flex items-start gap-4">
              <div className="bg-red-500/20 p-2 rounded-full shrink-0">
                <Settings2 className="text-red-400" size={18} />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-red-100 mb-1 text-sm tracking-wide uppercase">Generation Failed</h3>
                <p className="text-sm opacity-80 leading-relaxed">{error}</p>
                <button 
                  onClick={handleGenerate}
                  className="mt-3 text-xs bg-red-500/20 hover:bg-red-500/30 text-white px-4 py-2 rounded-lg transition-colors font-medium tracking-wide"
                >
                  Try Again
                </button>
              </div>
              <button 
                onClick={() => setError('')}
                className="text-red-400 hover:text-white transition-colors p-1"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <div className="max-w-7xl mx-auto px-6 py-12 md:py-20 grid lg:grid-cols-12 gap-12 items-start">
        
        {/* Left Column: Controls */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={`lg:col-span-5 sticky top-10 max-h-[90vh] overflow-y-auto custom-scrollbar pr-2 transition-all duration-500 ${isStudioMode ? 'opacity-20 hover:opacity-100 blur-[2px] hover:blur-none scale-[0.98] hover:scale-100' : ''}`}
        >
          <div className="mb-8 flex justify-between items-end">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-4xl md:text-5xl font-light tracking-tighter bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">
                  Lyrical AI
                </h1>
                <button 
                  onClick={() => setShowTechInfo(true)}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/40 hover:text-indigo-400 transition-colors"
                  title="How it works"
                >
                  <Info size={16} />
                </button>
              </div>
              <p className="text-white/50 text-sm font-light">
                Studio-grade lyric composition engine.
              </p>
            </div>
            <div className="flex gap-4 items-center">
              <button 
                onClick={() => setIsStudioMode(!isStudioMode)}
                className={`text-[10px] uppercase tracking-widest px-3 py-1.5 rounded-full border transition-all flex items-center gap-2 ${isStudioMode ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300' : 'bg-white/5 border-white/10 text-white/40 hover:text-white'}`}
              >
                {isStudioMode ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                {isStudioMode ? 'Exit Studio' : 'Studio Mode'}
              </button>
              <button 
                onClick={() => setShowHistory(!showHistory)}
                className="text-xs text-white/40 hover:text-white transition-colors flex items-center gap-1"
              >
                <RefreshCw size={12} /> History
              </button>
              <button 
                onClick={handleRandomize}
                disabled={isRandomizing}
                className="text-xs text-indigo-400 hover:text-white transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles size={12} className={isRandomizing ? "animate-spin" : ""} /> 
                {isRandomizing ? "Thinking..." : "Suggest Concept"}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showHistory && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-8 overflow-hidden"
              >
                <div className="glass-panel rounded-3xl p-6 border border-white/5 bg-black/60 backdrop-blur-xl">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-semibold text-white/80 uppercase tracking-widest">Recent Generations</h3>
                    <button onClick={clearHistory} className="text-[10px] text-red-400 hover:text-red-300">Clear History</button>
                  </div>
                  
                  {history.length === 0 ? (
                    <p className="text-xs text-white/30 italic text-center py-4">No history yet. Start creating!</p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                      {history.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => loadFromHistory(item)}
                          className="w-full text-left bg-white/5 hover:bg-white/10 p-3 rounded-xl transition-all group border border-transparent hover:border-white/10"
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-medium text-white/90 text-sm truncate pr-2">{item.title || "Untitled"}</span>
                            <span className="text-[10px] text-white/30 whitespace-nowrap">{new Date(item.date).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-white/50">
                            <span className="bg-white/5 px-1.5 py-0.5 rounded text-indigo-300">{item.genre}</span>
                            <span className="truncate max-w-[150px] opacity-70">{item.topic}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="glass-panel rounded-3xl p-6 space-y-8 border border-white/5 shadow-2xl bg-black/40 backdrop-blur-xl">
            
            {/* SECTION 1: CORE IDENTITY */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px flex-1 bg-white/10"></div>
                <span className="text-[10px] uppercase tracking-widest text-white/30 font-semibold">Core Identity</span>
                <div className="h-px flex-1 bg-white/10"></div>
              </div>

              {/* Topic Input */}
              <div className="space-y-2">
                <label className="modern-label">Topic or Theme</label>
                <div className="relative group">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Neon lights in Tokyo, heartbreak at 3AM..."
                    className="modern-input text-base py-3 pl-4 pr-10"
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-indigo-500/50 transition-colors">
                    <Sparkles size={16} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Genre Select */}
                <div className="space-y-2">
                  <label className="modern-label">Genre</label>
                  <div className="relative">
                    <select
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="modern-select"
                    >
                      {GENRES.map(g => <option key={g} value={g} className="bg-[#111] text-white">{g}</option>)}
                    </select>
                  </div>
                  {genre === "Custom" && (
                    <input
                      type="text"
                      value={customGenre}
                      onChange={(e) => setCustomGenre(e.target.value)}
                      placeholder="Custom Genre"
                      className="modern-input mt-2 text-xs"
                    />
                  )}
                </div>

                {/* Mood Select */}
                <div className="space-y-2">
                  <label className="modern-label">Mood</label>
                  <div className="relative">
                    <select
                      value={mood}
                      onChange={(e) => setMood(e.target.value)}
                      className="modern-select"
                    >
                      {MOODS.map(m => <option key={m} value={m} className="bg-[#111] text-white">{m}</option>)}
                    </select>
                  </div>
                  {mood === "Custom" && (
                    <input
                      type="text"
                      value={customMood}
                      onChange={(e) => setCustomMood(e.target.value)}
                      placeholder="Custom Mood"
                      className="modern-input mt-2 text-xs"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 2: COMPOSITION */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px flex-1 bg-white/10"></div>
                <span className="text-[10px] uppercase tracking-widest text-white/30 font-semibold">Composition</span>
                <div className="h-px flex-1 bg-white/10"></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Structure Select */}
                <div className="space-y-2 col-span-2">
                  <label className="modern-label">Structure</label>
                  <div className="relative">
                    <select
                      value={structure}
                      onChange={(e) => setStructure(e.target.value)}
                      className="modern-select"
                    >
                      {STRUCTURES.map(s => <option key={s} value={s} className="bg-[#111] text-white">{s}</option>)}
                    </select>
                  </div>
                  {structure === "Custom" && (
                    <input
                      type="text"
                      value={customStructure}
                      onChange={(e) => setCustomStructure(e.target.value)}
                      placeholder="e.g., Intro - Verse - Chorus - Verse - Outro"
                      className="modern-input mt-2 text-xs"
                    />
                  )}
                </div>

                {/* Language Select */}
                <div className="space-y-2">
                  <label className="modern-label">Language</label>
                  <div className="relative">
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="modern-select"
                    >
                      {LANGUAGES.map(l => <option key={l} value={l} className="bg-[#111] text-white">{l}</option>)}
                    </select>
                  </div>
                  {language === "Custom" && (
                    <input
                      type="text"
                      value={customLanguage}
                      onChange={(e) => setCustomLanguage(e.target.value)}
                      placeholder="Custom Language"
                      className="modern-input mt-2 text-xs"
                    />
                  )}
                </div>

                {/* Emotional Depth Select */}
                <div className="space-y-2">
                  <label className="modern-label">Depth</label>
                  <div className="relative">
                    <select
                      value={emotionalDepth}
                      onChange={(e) => setEmotionalDepth(e.target.value)}
                      className="modern-select"
                    >
                      {DEPTHS.map(d => <option key={d} value={d} className="bg-[#111] text-white">{d}</option>)}
                    </select>
                  </div>
                  {emotionalDepth === "Custom" && (
                    <input
                      type="text"
                      value={customEmotionalDepth}
                      onChange={(e) => setCustomEmotionalDepth(e.target.value)}
                      placeholder="Custom Depth"
                      className="modern-input mt-2 text-xs"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 3: ADVANCED TUNING */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px flex-1 bg-white/10"></div>
                <span className="text-[10px] uppercase tracking-widest text-white/30 font-semibold">Fine Tuning</span>
                <div className="h-px flex-1 bg-white/10"></div>
              </div>

              {/* Artist Style Emulator */}
              <div className="space-y-2">
                <label className="modern-label">Artist Style Emulator</label>
                <input
                  type="text"
                  value={artistStyle}
                  onChange={(e) => setArtistStyle(e.target.value)}
                  placeholder="e.g., Taylor Swift, Drake, Bob Marley..."
                  className="modern-input"
                />
              </div>

              {/* Advanced Options Toggle */}
              <div className="pt-2">
                <button 
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/40 hover:text-indigo-400 transition-colors w-full justify-center py-2 group border border-white/5 rounded-lg hover:bg-white/5"
                >
                  <Settings2 size={12} className="group-hover:rotate-90 transition-transform duration-500" />
                  {showAdvanced ? "Hide Advanced Controls" : "Show Advanced Controls"}
                  {showAdvanced ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>

                <AnimatePresence>
                  {showAdvanced && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 space-y-6">
                        <div className="grid grid-cols-2 gap-5">
                          {/* Rhyme Scheme */}
                          <div className="space-y-2">
                            <label className="modern-label">Rhyme Scheme</label>
                            <select
                              value={rhymeScheme}
                              onChange={(e) => setRhymeScheme(e.target.value)}
                              className="modern-select"
                            >
                              {RHYME_SCHEMES.map(s => <option key={s} value={s} className="bg-[#111] text-white">{s}</option>)}
                            </select>
                            {rhymeScheme === "Custom" && (
                              <input
                                type="text"
                                value={customRhymeScheme}
                                onChange={(e) => setCustomRhymeScheme(e.target.value)}
                                placeholder="e.g., A B A B C C"
                                className="modern-input mt-2"
                              />
                            )}
                          </div>

                          {/* POV */}
                          <div className="space-y-2">
                            <label className="modern-label">Point of View</label>
                            <select
                              value={pov}
                              onChange={(e) => setPov(e.target.value)}
                              className="modern-select"
                            >
                              {POVS.map(p => <option key={p} value={p} className="bg-[#111] text-white">{p}</option>)}
                            </select>
                          </div>

                          {/* Vocabulary Level */}
                          <div className="space-y-2 col-span-2">
                            <label className="modern-label">Vocabulary</label>
                            <select
                              value={vocabularyLevel}
                              onChange={(e) => setVocabularyLevel(e.target.value)}
                              className="modern-select"
                            >
                              {VOCAB_LEVELS.map(v => <option key={v} value={v} className="bg-[#111] text-white">{v}</option>)}
                            </select>
                          </div>
                        </div>

                        {/* Keywords */}
                        <div className="space-y-2">
                          <label className="modern-label">Mandatory Keywords</label>
                          <input
                            type="text"
                            value={keywords}
                            onChange={(e) => setKeywords(e.target.value)}
                            placeholder="e.g., midnight, neon, heartbreak..."
                            className="modern-input"
                          />
                        </div>

                        {/* Custom Instructions */}
                        <div className="space-y-2">
                          <label className="modern-label">Custom Instructions (Prompt)</label>
                          <textarea
                            value={customInstructions}
                            onChange={(e) => setCustomInstructions(e.target.value)}
                            placeholder="Enter specific commands, rules, or context for the AI to follow..."
                            className="modern-input min-h-[80px] resize-y"
                          />
                        </div>

                        {/* Toggles */}
                        <div className="flex flex-wrap gap-4 pt-2">
                          <label className="flex items-center gap-3 cursor-pointer group bg-white/5 px-4 py-3 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                            <input 
                              type="checkbox" 
                              checked={showDontTell} 
                              onChange={(e) => setShowDontTell(e.target.checked)}
                              className="w-4 h-4 rounded border-white/20 bg-white/5 checked:bg-indigo-500 checked:border-indigo-500 transition-all"
                            />
                            <span className="text-xs text-white/60 group-hover:text-white transition-colors">Show, Don't Tell</span>
                          </label>

                          <label className="flex items-center gap-3 cursor-pointer group bg-white/5 px-4 py-3 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                            <input 
                              type="checkbox" 
                              checked={avoidCliches} 
                              onChange={(e) => setAvoidCliches(e.target.checked)}
                              className="w-4 h-4 rounded border-white/20 bg-white/5 checked:bg-indigo-500 checked:border-indigo-500 transition-all"
                            />
                            <span className="text-xs text-white/60 group-hover:text-white transition-colors">Avoid Clichés</span>
                          </label>

                          <label className="flex items-center gap-3 cursor-pointer group bg-white/5 px-4 py-3 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                            <input 
                              type="checkbox" 
                              checked={allowProfanity} 
                              onChange={(e) => setAllowProfanity(e.target.checked)}
                              className="w-4 h-4 rounded border-white/20 bg-white/5 checked:bg-indigo-500 checked:border-indigo-500 transition-all"
                            />
                            <span className="text-xs text-white/60 group-hover:text-white transition-colors">Uncensored / Explicit</span>
                          </label>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Reference Lyrics (Cloning) */}
            <div className="space-y-2 pt-4 border-t border-white/5">
              <label className="modern-label flex justify-between items-center">
                <span>Style Reference / Clone</span>
                <div className="flex gap-3 items-center">
                  <select 
                    onChange={(e) => setReferenceLyrics(e.target.value)}
                    className="bg-transparent border border-white/10 rounded px-2 py-1 text-[10px] text-white/40 focus:outline-none hover:bg-white/5 hover:text-white/80 transition-colors cursor-pointer"
                    defaultValue=""
                  >
                    <option value="" disabled>Load Example</option>
                    {EXAMPLE_LYRICS.map((ex, i) => (
                      <option key={i} value={ex.text} className="bg-[#111] text-white">{ex.label}</option>
                    ))}
                  </select>
                  <button 
                    onClick={() => setShowMemoryManager(!showMemoryManager)}
                    className="text-[10px] text-indigo-400/60 hover:text-indigo-400 hover:underline transition-colors"
                    title="Manage learned style history"
                  >
                    Manage Memory ({styleMemory.length})
                  </button>
                </div>
              </label>
              
              <AnimatePresence>
                {showMemoryManager && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mb-4 overflow-hidden"
                  >
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-3">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="text-xs font-semibold text-white/60 uppercase tracking-widest">Learned Styles</h4>
                        <button onClick={clearMemory} className="text-[10px] text-red-400 hover:text-red-300">Clear All</button>
                      </div>
                      {styleMemory.length === 0 ? (
                        <p className="text-xs text-white/30 italic">No styles learned yet.</p>
                      ) : (
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                          {styleMemory.map((mem, idx) => (
                            <div key={idx} className="flex justify-between items-start gap-3 bg-white/5 p-2 rounded-lg group hover:bg-white/10 transition-colors">
                              <p className="text-[10px] text-white/60 line-clamp-2 font-mono flex-1 leading-relaxed">"{mem}"</p>
                              <button 
                                onClick={() => deleteMemoryItem(idx)}
                                className="text-white/20 hover:text-red-400 transition-colors p-1"
                                title="Remove this style"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <textarea
                value={referenceLyrics}
                onChange={(e) => setReferenceLyrics(e.target.value)}
                placeholder="Paste a verse from a song you like here. The AI will analyze its rhythm, rhyme scheme, and slang..."
                className="modern-input min-h-[120px] resize-y leading-relaxed font-mono text-xs"
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={isLoading || !topic.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-lg py-5 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-lg shadow-indigo-900/20 hover:shadow-indigo-900/40 hover:-translate-y-0.5 active:translate-y-0"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="animate-spin" size={20} /> <span className="tracking-wide">COMPOSING...</span>
                </>
              ) : (
                <>
                  <span className="tracking-wide font-display">GENERATE LYRICS</span>
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* Right Column: Output */}
        <div className="lg:col-span-7 min-h-[50vh] relative">
          {/* Tools Sidebar (Rhyme Dictionary) */}
          <AnimatePresence>
            {isStudioMode && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="absolute -right-4 top-0 w-64 h-full hidden xl:block"
              >
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-xl sticky top-8">
                  <div className="flex items-center gap-2 mb-4 text-indigo-400">
                    <BookOpen size={16} />
                    <h3 className="text-xs font-bold uppercase tracking-widest">Songwriter Tools</h3>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="relative">
                      <input 
                        type="text"
                        value={rhymeSearch}
                        onChange={(e) => setRhymeSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleRhymeSearch()}
                        placeholder="Find rhymes..."
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-2 pl-3 pr-10 text-xs focus:outline-none focus:border-indigo-500/50 transition-colors"
                      />
                      <button 
                        onClick={handleRhymeSearch}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-indigo-400 transition-colors"
                      >
                        {isSearchingRhymes ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
                      </button>
                    </div>

                    {rhymeResults && (
                      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                        <style>{`
                          .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                          .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                          .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
                          .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
                        `}</style>
                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-white/30 mb-2">Rhymes</p>
                          <div className="flex flex-wrap gap-1.5">
                            {rhymeResults.rhymes.map((word, i) => (
                              <span key={i} className="px-2 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded text-[10px] text-indigo-300">{word}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-white/30 mb-2">Synonyms</p>
                          <div className="flex flex-wrap gap-1.5">
                            {rhymeResults.synonyms.map((word, i) => (
                              <span key={i} className="px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded text-[10px] text-emerald-300">{word}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {lyrics ? (
              <motion.div
                key="lyrics"
                initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, filter: 'blur(10px)' }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative"
              >
                {/* Actions Bar */}
                <div className="absolute -top-12 right-0 flex gap-4 items-center">
                  <AnimatePresence>
                    {copied && (
                      <motion.span
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-xs uppercase tracking-widest text-indigo-400 font-semibold"
                      >
                        Copied to Clipboard
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <button
                    onClick={handleRefine}
                    disabled={isRefining || !lyrics}
                    className={`p-3 rounded-full border border-white/5 flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed
                      ${isOpenAIConfigured 
                        ? 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 hover:text-indigo-300' 
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300'
                      }`}
                    title={isOpenAIConfigured ? "Refine with GPT-4" : "Refine with Gemini Pro (OpenAI Key missing)"}
                  >
                    {isRefining ? <Sparkles size={18} className="animate-spin" /> : (
                      isOpenAIConfigured ? <span className="text-[10px] font-bold px-1">GPT</span> : <Wand2 size={18} />
                    )}
                  </button>
                  <button
                    onClick={handleGenerateArt}
                    disabled={isGeneratingArt || !topic}
                    className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-emerald-400 hover:text-emerald-300 transition-colors border border-white/5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    title="Generate Album Art"
                  >
                    {isGeneratingArt ? <Sparkles size={18} className="animate-spin" /> : <ImageIcon size={18} />}
                  </button>
                  
                  <button
                    onClick={togglePlayback}
                    disabled={isGeneratingSpeech || !lyrics}
                    className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-amber-400 hover:text-amber-300 transition-colors border border-white/5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    title={audioUrl ? (isPlaying ? "Pause Demo" : "Play Demo") : "Generate Audio Demo"}
                  >
                    {isGeneratingSpeech ? <Sparkles size={18} className="animate-spin" /> : (isPlaying ? <Pause size={18} /> : <Play size={18} />)}
                  </button>

                  <button
                    onClick={handleExportPDF}
                    disabled={!lyrics}
                    className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-blue-400 hover:text-blue-300 transition-colors border border-white/5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    title="Export as PDF"
                  >
                    <FileText size={18} />
                  </button>

                  <button 
                    onClick={copyToClipboard}
                    className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors border border-white/5"
                    title="Copy to clipboard"
                  >
                    <Copy size={18} />
                  </button>
                </div>

                {/* Lyrics Content */}
                <div className="lyric-text text-xl md:text-2xl whitespace-pre-wrap text-white/90 leading-relaxed pl-8 border-l border-white/10">
                  {albumArt && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mb-8 relative group w-64 h-64 rounded-2xl overflow-hidden shadow-2xl border border-white/10"
                    >
                      <img src={albumArt} alt="Album Art" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <a href={albumArt} download={`album-art-${title}.png`} className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white transition-colors">
                          <Copy size={20} />
                        </a>
                      </div>
                    </motion.div>
                  )}
                  {title && (
                    <h2 className="text-4xl md:text-6xl font-light text-white mb-12 tracking-tight font-display bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">{title}</h2>
                  )}
                  {lyrics.split('\n').map((line, i) => {
                    // Simple parsing to style headers differently
                    const isHeader = line.trim().startsWith('[') && line.trim().endsWith(']');
                    if (isHeader) {
                      return (
                        <span key={i} className="block mt-12 mb-6 text-xs font-sans uppercase tracking-[0.2em] text-indigo-400/80 font-bold border-b border-indigo-500/20 pb-2 w-fit">
                          {line.replace(/[\[\]]/g, '')}
                        </span>
                      );
                    }
                    return <span key={i} className="block mb-2">{line}</span>;
                  })}
                </div>
                
                <div ref={lyricsEndRef} className="h-20" />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center text-white/20 space-y-6 min-h-[400px]"
              >
                <div className="w-32 h-32 rounded-full border border-white/5 bg-white/[0.02] flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-indigo-500/10 blur-xl rounded-full" />
                  <Music2 size={48} strokeWidth={0.5} className="relative z-10 opacity-50" />
                </div>
                <p className="font-light text-xl tracking-wide font-display opacity-40">Ready to compose your masterpiece.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
