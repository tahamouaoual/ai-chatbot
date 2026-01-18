
import React from 'react';
import Chatbot from './components/Chatbot';

/**
 * App Component
 * 
 * This is a minimal wrapper for the Titan AI Chatbot.
 * The Chatbot is designed to be a "drop-in" component that manages its own 
 * visibility, trigger button, and state.
 */
const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-zinc-950 relative overflow-hidden">
      {/* Background aesthetic for the standalone preview environment */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
        <div className="flex flex-col items-center gap-4 opacity-10">
          <div className="w-24 h-24 bg-cyan-500 rounded-3xl rotate-12"></div>
          <div className="text-zinc-100 font-black text-6xl md:text-8xl uppercase italic tracking-tighter text-center">
            Titan AI<br/>Ready
          </div>
        </div>
      </div>

      {/* 
          The Chatbot component is completely self-contained. 
          It renders a floating action button in the bottom-right corner 
          which toggles the chat interface.
      */}
      <Chatbot />
    </div>
  );
};

export default App;
