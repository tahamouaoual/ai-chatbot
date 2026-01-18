
import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../types';
import { streamGeminiResponse, GroundingChunk } from '../services/geminiService';

interface EnhancedMessage extends Message {
  sources?: GroundingChunk[];
  isStreaming?: boolean;
}

const STORAGE_KEY = 'ironcore_chat_history';

const INITIAL_MESSAGE: EnhancedMessage = {
  role: 'model',
  text: "Welcome to the IronCore zone. I'm Titan, your AI Head Coach. Ready to smash some goals today? Ask me about workouts, form, or nutrition. 💪",
  timestamp: new Date()
};

const Chatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<EnhancedMessage[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }));
      } catch (e) {
        return [INITIAL_MESSAGE];
      }
    }
    return [INITIAL_MESSAGE];
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Persistence effect
  useEffect(() => {
    const messagesToSave = messages.filter(m => !m.isStreaming);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messagesToSave));
  }, [messages]);

  useEffect(() => {
    // Check for speech recognition support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSpeechSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isLoading]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setIsListening(true);
      recognitionRef.current?.start();
    }
  };

  const handleClearChat = () => {
    const confirmed = window.confirm("Are you sure you want to clear your training history with Titan? This cannot be undone.");
    if (confirmed) {
      setMessages([INITIAL_MESSAGE]);
      localStorage.removeItem(STORAGE_KEY);
      setSelectedImage(null);
      setInput('');
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || isLoading) return;

    const userMsg: EnhancedMessage = {
      role: 'user',
      text: input,
      image: selectedImage || undefined,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSelectedImage(null);
    setIsLoading(true);

    const streamMessage: EnhancedMessage = {
      role: 'model',
      text: "",
      timestamp: new Date(),
      isStreaming: true
    };
    
    setMessages(prev => [...prev, streamMessage]);

    const history = messages.slice(-6).map(m => ({
      role: m.role as 'user' | 'model',
      parts: [{ text: m.text }]
    }));

    await streamGeminiResponse(
      userMsg.text, 
      userMsg.image || null, 
      history,
      {
        onChunk: (chunkText) => {
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMsg = newMessages[newMessages.length - 1];
            if (lastMsg.role === 'model' && lastMsg.isStreaming) {
              lastMsg.text += chunkText;
            }
            return newMessages;
          });
        },
        onFinished: (fullText, sources) => {
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMsg = newMessages[newMessages.length - 1];
            if (lastMsg.role === 'model' && lastMsg.isStreaming) {
              lastMsg.text = fullText;
              lastMsg.sources = sources;
              lastMsg.isStreaming = false;
            }
            return newMessages;
          });
          setIsLoading(false);
        },
        onError: (err) => {
          console.error("Titan Chat Error Detail:", err);
          
          let errorMessage = "Titan encountered an unexpected obstacle. Let's try that set again.";
          const errString = String(err).toLowerCase();

          if (errString.includes("401") || errString.includes("api key") || errString.includes("unauthorized")) {
            errorMessage = "Titan's core is locked. (Authentication Error). Please verify the system API key configuration.";
          } else if (errString.includes("429") || errString.includes("rate limit") || errString.includes("too many requests")) {
            errorMessage = "Titan is over-training! (Rate Limit Exceeded). Give it a minute before your next question.";
          } else if (errString.includes("500") || errString.includes("503") || errString.includes("overloaded") || errString.includes("unavailable")) {
            errorMessage = "The training servers are maxed out right now. Titan will be back in a moment once the load lightens.";
          } else if (errString.includes("fetch") || errString.includes("network") || errString.includes("offline")) {
            errorMessage = "Communication link severed. Check your internet connection and let's resume training.";
          } else if (errString.includes("safety") || errString.includes("blocked") || errString.includes("finish_reason: safety")) {
            errorMessage = "Titan cannot discuss that topic for safety reasons. Let's stay focused on your specific fitness goals.";
          } else if (errString.includes("requested entity was not found")) {
            errorMessage = "Model unavailable. Please ensure your API project is configured correctly for this model.";
          }

          setMessages(prev => {
            const newMessages = [...prev];
            const lastMsg = newMessages[newMessages.length - 1];
            if (lastMsg.role === 'model' && lastMsg.isStreaming) {
              lastMsg.text = errorMessage;
              lastMsg.isStreaming = false;
            }
            return newMessages;
          });
          setIsLoading(false);
        }
      }
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Trigger Button */}
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className="w-16 h-16 bg-cyan-500 rounded-full shadow-[0_0_20px_rgba(6,182,212,0.5)] flex items-center justify-center hover:scale-110 active:scale-95 transition-all group border-2 border-cyan-400"
        >
          <svg className="w-8 h-8 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
          </svg>
        </button>
      )}

      {/* Chat Interface */}
      {isOpen && (
        <div className="w-[90vw] md:w-[420px] h-[650px] bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Top Bar */}
          <div className="bg-zinc-900/80 backdrop-blur-md p-5 flex items-center justify-between border-b border-zinc-800">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg transform rotate-3">
                  <span className="font-black text-black text-xl italic tracking-tighter">T</span>
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-4 border-zinc-950 rounded-full"></div>
              </div>
              <div>
                <h3 className="font-black text-lg italic tracking-tighter uppercase leading-none">Titan AI</h3>
                <p className="text-[10px] text-cyan-400 font-bold tracking-[0.2em] mt-1 uppercase">Head Coach Active</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleClearChat}
                className="text-zinc-500 hover:text-red-400 transition-colors p-2 hover:bg-zinc-800 rounded-xl"
                title="Clear Chat"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
              </button>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors p-2 hover:bg-zinc-800 rounded-xl"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
          </div>

          {/* Conversation Area */}
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-hide bg-zinc-950"
          >
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] ${msg.role === 'user' ? 'order-1' : 'order-2'}`}>
                  <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-cyan-500 text-black font-semibold rounded-tr-none shadow-lg shadow-cyan-500/10' 
                      : msg.text.includes("(Authentication Error)") || msg.text.includes("(Rate Limit Exceeded)") 
                        ? 'bg-red-950/40 text-red-200 rounded-tl-none border border-red-500/30 shadow-xl italic'
                        : 'bg-zinc-900 text-zinc-100 rounded-tl-none border border-zinc-800 shadow-xl'
                  }`}>
                    {msg.image && (
                      <div className="mb-3 rounded-xl overflow-hidden border border-white/10">
                        <img src={msg.image} alt="User submission" className="w-full object-cover max-h-48" />
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-zinc-800 space-y-2">
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Research Sources:</p>
                        <div className="flex flex-wrap gap-2">
                          {msg.sources.map((source, sIdx) => source.web && (
                            <a 
                              key={sIdx} 
                              href={source.web.uri} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-[10px] bg-zinc-800 hover:bg-zinc-700 text-cyan-400 px-2 py-1 rounded-md border border-zinc-700 transition-colors flex items-center gap-1"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                              </svg>
                              {source.web.title || "View Source"}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className={`text-[10px] mt-2 text-zinc-600 font-bold uppercase tracking-tighter ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {msg.role === 'user' ? 'Athlete' : 'Titan'}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && !messages[messages.length - 1].isStreaming && (
              <div className="flex justify-start">
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl rounded-tl-none px-5 py-4 flex gap-1.5 shadow-lg">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce delay-100"></div>
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce delay-200"></div>
                </div>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="p-5 bg-zinc-900/50 backdrop-blur-xl border-t border-zinc-800">
            {selectedImage && (
              <div className="relative inline-block mb-4">
                <img src={selectedImage} className="w-16 h-16 object-cover rounded-xl border-2 border-cyan-500 shadow-lg shadow-cyan-500/20" />
                <button 
                  onClick={() => setSelectedImage(null)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:scale-110 transition-transform"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleImageUpload}
              />
              
              <div className="flex items-center gap-1.5">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="p-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-cyan-400 rounded-2xl transition-all border border-zinc-700"
                  title="Upload Image"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path>
                  </svg>
                </button>

                {isSpeechSupported && (
                  <button 
                    onClick={toggleListening}
                    className={`p-3 rounded-2xl transition-all border ${
                      isListening 
                        ? 'bg-red-500/20 text-red-500 border-red-500/50 animate-pulse' 
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-cyan-400 border-zinc-700'
                    }`}
                    title={isListening ? "Listening..." : "Voice Command"}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
                    </svg>
                  </button>
                )}
              </div>
              
              <div className="flex-1 relative">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={isListening ? "Listening to your coach..." : "Ask your coach..."}
                  className={`w-full bg-zinc-800/50 text-white text-sm border rounded-2xl pl-4 pr-12 py-3.5 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none resize-none transition-all placeholder:text-zinc-600 ${
                    isListening ? 'border-red-500/30 ring-1 ring-red-500/20' : 'border-zinc-700'
                  }`}
                  rows={1}
                />
                <button 
                  onClick={handleSend}
                  disabled={isLoading || (!input.trim() && !selectedImage)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-cyan-500 text-black rounded-xl hover:bg-cyan-400 transition-all disabled:opacity-30 disabled:grayscale"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
                  </svg>
                </button>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-[8px] font-black tracking-[0.2em] text-zinc-700 uppercase">
              <span>Hyper-Intelligence V3.5</span>
              <span>Encrypted Connection</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
