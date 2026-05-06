/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trash2, 
  Send, 
  Sparkles, 
  ScrollText, 
  RefreshCcw, 
  Heart,
  Quote,
  Feather,
  Mic,
  MicOff
} from 'lucide-react';
import { transformLetterToDiary, DiaryEntry } from './services/geminiService';

type AppState = 'welcome' | 'writing' | 'processing' | 'result';

// Speech Recognition Type Definitions
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionEvent extends Event {
  results: {
    length: number;
    [index: number]: {
      length: number;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

export default function App() {
  const [state, setState] = useState<AppState>('welcome');
  const [letter, setLetter] = useState('');
  const [recipient, setRecipient] = useState('');
  const [result, setResult] = useState<DiaryEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in your browser.");
      return;
    }

    if (!recognitionRef.current) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.results.length - 1; i >= 0; i--) {
          const transcript = event.results[i][0].transcript;
          if ((event.results[i] as any).isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        if (finalTranscript) {
          setLetter(prev => prev + (prev.length > 0 && !prev.endsWith(' ') ? ' ' : '') + finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setError("Microphone access denied.");
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    try {
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
    } catch (err) {
      console.error('Recognition start error:', err);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSubmit = async () => {
    if (!letter.trim()) return;
    
    stopListening();
    setState('processing');
    setError(null);
    
    try {
      const diary = await transformLetterToDiary(letter, recipient);
      setResult(diary);
      setState('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The abyss swallowed your words.');
      setState('writing');
    }
  };

  const handleReset = () => {
    stopListening();
    setLetter('');
    setRecipient('');
    setResult(null);
    setState('welcome');
  };

  return (
    <div id="app-root" className="min-h-screen void-gradient flex flex-col items-center justify-center p-4 selection:bg-zinc-700">
      <AnimatePresence mode="wait">
        
        {/* Welcome State */}
        {state === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="max-w-xl text-center space-y-8"
          >
            <div className="space-y-4">
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="w-20 h-20 bg-zinc-800/50 rounded-full flex items-center justify-center mx-auto mb-8 border border-zinc-700/50"
              >
                <Feather className="w-10 h-10 text-zinc-400" />
              </motion.div>
              <h1 className="font-serif text-5xl md:text-7xl font-light tracking-tight text-zinc-100">
                niruddesh<span className="text-zinc-500 italic">chithi</span>
              </h1>
              <p className="text-zinc-400 font-light text-lg max-w-sm mx-auto leading-relaxed">
                A digital dumpster for the words you don't want to keep. 
                Write a letter to the unknown, and watch it become reflection.
              </p>
            </div>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setState('writing')}
              className="px-8 py-4 bg-zinc-100 text-zinc-950 font-medium rounded-full hover:bg-white transition-colors"
            >
              Start Writing
            </motion.button>
            
            <p className="text-zinc-600 text-sm font-mono uppercase tracking-[0.2em]">
              niruddeshchithi.ink
            </p>
          </motion.div>
        )}

        {/* Writing State */}
        {state === 'writing' && (
          <motion.div
            key="writing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-3xl h-[80vh] flex flex-col"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-zinc-500 font-mono text-xs uppercase tracking-widest">Ink flow active</span>
              </div>
              <button 
                onClick={handleReset}
                className="text-zinc-600 hover:text-zinc-300 transition-colors"
                id="reset-btn"
              >
                <RefreshCcw className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 relative group bg-zinc-900/40 border border-zinc-800/50 rounded-2xl flex flex-col overflow-hidden">
              <div className="px-8 pt-8 md:px-12 flex flex-col gap-4 border-b border-zinc-800/20 pb-4">
                 <div className="flex items-center gap-4">
                    <span className="font-serif text-2xl text-zinc-600 italic">To:</span>
                    <input 
                      type="text" 
                      placeholder="The Abyss, My Future Self, You..."
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      className="flex-1 bg-transparent border-none text-zinc-200 text-xl font-serif focus:outline-none placeholder:text-zinc-800"
                    />
                 </div>
              </div>

              <div className="absolute top-24 right-8 flex gap-4 z-20">
                <button
                  onClick={toggleListening}
                  className={`p-3 rounded-full transition-all ${
                    isListening 
                      ? 'bg-red-500/20 text-red-500 animate-pulse ring-2 ring-red-500/50' 
                      : 'bg-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700'
                  }`}
                  title={isListening ? "Stop listening" : "Start dictating"}
                  id="voice-toggle-btn"
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              </div>

              <textarea
                ref={textareaRef}
                autoFocus
                placeholder="Write what you cannot say..."
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
                className="w-full flex-1 p-8 md:p-12 text-zinc-200 text-xl md:text-2xl font-serif leading-relaxed focus:outline-none bg-transparent resize-none transition-all placeholder:text-zinc-700 lg:group-hover:bg-zinc-800/10"
              />
              
              <div className="p-8 flex justify-end items-center gap-4 border-t border-zinc-800/10">
                {error && (
                  <span className="text-red-400 text-sm font-light self-center mr-4">
                    {error}
                  </span>
                )}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={!letter.trim()}
                  onClick={handleSubmit}
                  className={`flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all ${
                    letter.trim() 
                      ? 'bg-zinc-100 text-zinc-950 shadow-xl shadow-zinc-950/50' 
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }`}
                  id="submit-letter-btn"
                >
                  <Trash2 className="w-4 h-4" />
                  Discard into Void
                </motion.button>
              </div>
            </div>
            
            <p className="mt-4 text-center text-zinc-600 text-xs font-mono uppercase tracking-widest">
              WORDS WRITTEN: {letter.length}
            </p>
          </motion.div>
        )}

        {/* Processing State */}
        {state === 'processing' && (
          <motion.div
            key="processing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center space-y-6"
          >
            <motion.div
              animate={{ 
                rotate: 360,
                scale: [1, 1.1, 1],
              }}
              transition={{ 
                rotate: { duration: 10, repeat: Infinity, ease: "linear" },
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
              }}
              className="w-24 h-24 border-t-2 border-zinc-500 rounded-full mx-auto"
            />
            <div className="space-y-2">
              <h2 className="text-zinc-300 font-serif text-2xl italic">The dumpster is sifting...</h2>
              <p className="text-zinc-500 font-light italic">Your words are finding their meaning in the shadows.</p>
            </div>
          </motion.div>
        )}

        {/* Result State */}
        {state === 'result' && result && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ 
              type: "spring",
              damping: 25,
              stiffness: 100
            }}
            className="w-full max-w-4xl px-4 py-12"
          >
            <motion.div 
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="bg-[#fcfaf7] text-zinc-900 paper-texture p-8 md:p-14 rounded-sm shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] relative overflow-hidden border-l-8 border-zinc-200"
            >
              {/* Decorative elements */}
              <motion.div
                initial={{ opacity: 0, rotate: -10 }}
                animate={{ opacity: 1, rotate: 0 }}
                transition={{ delay: 1, duration: 1 }}
                className="absolute top-8 right-8"
              >
                <Quote className="w-12 h-12 text-zinc-100" />
              </motion.div>
              
              <div className="space-y-8 relative z-10">
                <div className="space-y-2">
                  <header className="flex flex-col md:flex-row md:items-baseline justify-between border-b border-zinc-200 pb-4 mb-8">
                    <motion.h2 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5, duration: 0.6 }}
                      className="font-serif text-3xl font-bold tracking-tight"
                    >
                      {result.title}
                    </motion.h2>
                    <motion.span 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.7, duration: 1 }}
                      className="font-mono text-xs uppercase text-zinc-400 tracking-widest mt-2 md:mt-0"
                    >
                      {result.date}
                    </motion.span>
                  </header>
                  
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="flex flex-wrap items-center gap-3 mb-6"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-[0.3em] text-zinc-400">Mood:</span>
                      <span className="px-2 py-0.5 bg-zinc-100 rounded text-xs font-mono italic text-zinc-600">{result.mood}</span>
                    </div>
                    {result.keyEmotions.map((emotion, i) => (
                      <span key={i} className="text-[10px] uppercase tracking-widest text-zinc-400 border border-zinc-200 px-2 py-0.5 rounded italic">
                        #{emotion}
                      </span>
                    ))}
                  </motion.div>
                </div>

                <div className="grid md:grid-cols-3 gap-8 border-y border-zinc-100 py-8 my-8">
                  <div className="md:col-span-2 space-y-4">
                    <h4 className="text-[10px] uppercase font-bold tracking-[0.4em] text-zinc-400">The Reflection</h4>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1.1, duration: 1.5 }}
                      className="prose prose-zinc"
                    >
                      <p className="font-serif text-xl md:text-2xl leading-relaxed text-zinc-800 whitespace-pre-wrap first-letter:text-5xl first-letter:font-bold first-letter:mr-3 first-letter:float-left first-letter:text-zinc-400">
                        {result.content}
                      </p>
                    </motion.div>
                  </div>
                  
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <h4 className="text-[10px] uppercase font-bold tracking-[0.4em] text-zinc-400">Core Essence</h4>
                      <p className="font-serif italic text-zinc-600 text-lg leading-snug">
                        "{result.summary}"
                      </p>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-[10px] uppercase font-bold tracking-[0.4em] text-zinc-400">Key Events</h4>
                      <ul className="space-y-2">
                        {result.mainEvents.map((event, i) => (
                          <li key={i} className="flex gap-2 items-start text-zinc-500 font-serif text-sm">
                            <span className="text-zinc-300 transform translate-y-1">•</span>
                            {event}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.5 }}
                  className="pt-4 flex justify-between items-center"
                >
                  <div className="flex gap-2">
                     <Heart className="w-5 h-5 text-red-100 fill-red-50 animate-pulse" />
                  </div>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 text-zinc-400 hover:text-zinc-600 transition-colors font-mono text-xs uppercase tracking-widest"
                  >
                    <RefreshCcw className="w-4 h-4" />
                    Write New Letter
                  </button>
                </motion.div>
              </div>
            </motion.div>
            
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2, duration: 1 }}
              className="mt-8 text-center text-zinc-500 font-light text-sm italic"
            >
              "Every letter thrown away is a memory given room to breathe."
            </motion.p>
          </motion.div>
        )}

      </AnimatePresence>

      <footer className="fixed bottom-6 text-zinc-700 text-[10px] tracking-[0.4em] uppercase pointer-events-none">
        Developed with silence
      </footer>
    </div>
  );
}

