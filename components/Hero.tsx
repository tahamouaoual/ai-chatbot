
import React from 'react';

const Hero: React.FC = () => {
  return (
    <section className="relative h-[80vh] flex items-center justify-center overflow-hidden hero-gradient">
      <div className="absolute inset-0 opacity-20">
        <img 
          src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=2070" 
          alt="Gym background" 
          className="w-full h-full object-cover grayscale"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-zinc-950"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 text-center">
        <h2 className="text-cyan-500 font-bold tracking-widest uppercase mb-4 text-sm md:text-base">Push Beyond Your Limits</h2>
        <h1 className="text-5xl md:text-8xl font-black italic uppercase tracking-tighter mb-6 leading-none">
          Evolve with <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">Intelligence</span>
        </h1>
        <p className="max-w-2xl mx-auto text-zinc-400 text-lg md:text-xl mb-10 leading-relaxed">
          IronCore isn't just a gym. It's an ecosystem of strength, powered by our Titan AI coach to ensure every rep counts.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button className="w-full sm:w-auto px-8 py-4 bg-white text-black font-black uppercase tracking-tighter rounded-sm hover:bg-cyan-500 hover:text-white transition-all">
            Get Started Free
          </button>
          <button className="w-full sm:w-auto px-8 py-4 border border-zinc-700 font-black uppercase tracking-tighter rounded-sm hover:border-cyan-500 transition-all">
            View Programs
          </button>
        </div>
      </div>
      
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
        <svg className="w-6 h-6 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path></svg>
      </div>
    </section>
  );
};

export default Hero;
