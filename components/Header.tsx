
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800 glass">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center">
            <span className="font-black text-black text-xl">I</span>
          </div>
          <span className="text-xl font-bold tracking-tighter uppercase italic">IronCore</span>
        </div>
        
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-400">
          <a href="#" className="hover:text-cyan-400 transition-colors">Home</a>
          <a href="#" className="hover:text-cyan-400 transition-colors">Programs</a>
          <a href="#" className="hover:text-cyan-400 transition-colors">Memberships</a>
          <a href="#" className="hover:text-cyan-400 transition-colors">Locations</a>
        </nav>

        <button className="bg-cyan-500 hover:bg-cyan-400 text-black px-5 py-2 rounded-full font-bold text-sm transition-all transform active:scale-95">
          Join Now
        </button>
      </div>
    </header>
  );
};

export default Header;
