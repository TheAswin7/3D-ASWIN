import { FC, useRef, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion';
import { cn } from '../lib/utils';

interface TechItem {
  name: string;
  category: string;
  icon: string;
  description?: string;
}

interface TechTreeProps {
  techStack: TechItem[];
}

const CATEGORIES = [
  { id: 'web', label: 'Web Development', color: '#ff6a00', position: 'top' },
  { id: 'cv', label: 'Computer Vision', color: '#ff9a3c', position: 'left' },
  { id: 'ml', label: 'Machine Learning', color: '#ff6a00', position: 'right' },
  { id: 'core', label: 'Core Engineering', color: '#ff9a3c', position: 'center' },
];

const TechTree: FC<TechTreeProps> = ({ techStack }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedTech, setSelectedTech] = useState<TechItem | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const smoothProgress = useSpring(scrollYProgress, { stiffness: 40, damping: 20 });

  // Map tech items to the specific categories in the image
  const treeData = useMemo(() => {
    return {
      core: techStack.filter(t => t.category === 'Core'),
      web: techStack.filter(t => t.category === 'Web Development'),
      cv: techStack.filter(t => t.category === 'Computer Vision'),
      ml: techStack.filter(t => t.category === 'Machine Learning'),
    };
  }, [techStack]);

  // Particle Canvas Effect for the "Neural" Background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Array<{ x: number; y: number; vx: number; vy: number; size: number; opacity: number; phase: number }> = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      init();
    };

    const init = () => {
      particles = [];
      for (let i = 0; i < 60; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          size: Math.random() * 2 + 1,
          opacity: Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const time = Date.now() * 0.001;

      particles.forEach(p => {
        p.x += p.vx + Math.sin(time + p.phase) * 0.2;
        p.y += p.vy + Math.cos(time + p.phase) * 0.2;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(249, 115, 22, ${p.opacity * (0.5 + Math.sin(time + p.phase) * 0.5)})`;
        ctx.fill();

        // Connect nearby particles
        particles.forEach(p2 => {
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(249, 115, 22, ${(1 - dist / 150) * 0.05})`;
            ctx.stroke();
          }
        });
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    draw();
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative w-full min-h-[180vh] bg-[#020202] overflow-hidden flex flex-col items-center pt-32 pb-64">
      <canvas ref={canvasRef} className="absolute inset-0 z-0 pointer-events-none opacity-30" />
      
      {/* Header Section */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 text-center mb-32">
        <motion.div
           style={{ 
            opacity: useTransform(smoothProgress, [0, 0.15], [0, 1]),
            y: useTransform(smoothProgress, [0, 0.15], [30, 0])
          }}
        >
          <h2 className="text-4xl md:text-6xl font-display uppercase tracking-[0.2em] text-white brightness-125">
            Tech Tree <span className="text-orange-500 opacity-80">—</span> Digital Growth <span className="text-orange-500">V1</span>
          </h2>
          <p className="mt-4 text-[#ff9a3c]/60 font-mono text-sm tracking-[0.5em] uppercase">Aswin | Vision Engineer</p>
        </motion.div>
      </div>

      {/* SVG Tree Container */}
      <div className="relative w-full max-w-6xl aspect-[16/10] z-10">
        <svg viewBox="0 0 1000 700" className="w-full h-full overflow-visible drop-shadow-[0_0_30px_rgba(249,115,22,0.2)]">
          <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            
            <linearGradient id="trunkGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#ff6a00" stopOpacity="0" />
              <stop offset="20%" stopColor="#ff6a00" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ff9a3c" stopOpacity="1" />
            </linearGradient>

            <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff6a00" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#ff6a00" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Roots */}
          <g opacity="0.4">
            {[...Array(6)].map((_, i) => (
              <motion.path
                key={`root-${i}`}
                d={`M 500 600 Q ${450 - i * 30} 650, ${350 - i * 40} 690`}
                stroke="#ff6a00"
                strokeWidth="2"
                fill="none"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                transition={{ duration: 2, delay: i * 0.1 }}
              />
            ))}
            {[...Array(6)].map((_, i) => (
              <motion.path
                key={`root-r-${i}`}
                d={`M 500 600 Q ${550 + i * 30} 650, ${650 + i * 40} 690`}
                stroke="#ff6a00"
                strokeWidth="2"
                fill="none"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                transition={{ duration: 2, delay: i * 0.1 }}
              />
            ))}
          </g>

          {/* Main Organic Trunk (Multiple paths for fiber look) */}
          <g filter="url(#glow)">
            <motion.path
              d="M 500 600 C 500 550, 480 500, 500 450 L 500 350"
              stroke="url(#trunkGrad)"
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              transition={{ duration: 2 }}
            />
            {/* Fine Fiber lines */}
             {[...Array(3)].map((_, i) => (
               <motion.path
                key={`fiber-${i}`}
                d={`M ${495 + i * 5} 600 C ${495 + i * 5} 550, ${475 + i * 5} 500, ${495 + i * 5} 450 L ${495 + i * 5} 350`}
                stroke="#ff9a3c"
                strokeWidth="0.5"
                fill="none"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                transition={{ duration: 2.2, delay: i * 0.1 }}
              />
             ))}
          </g>

          {/* Category Hubs and Branches */}
          
          {/* 1. Core Engineering Hub (Center) */}
          <g transform="translate(500, 450)">
             <motion.rect
               x="-80" y="-30" width="160" height="60"
               rx="8" fill="rgba(0,0,0,0.8)" stroke="#ff6a00" strokeWidth="2"
               filter="url(#glow)"
             />
             <text x="0" y="-5" textAnchor="middle" fill="white" className="text-[10px] font-black uppercase tracking-[0.2em]">Core Engineering</text>
             <text x="0" y="15" textAnchor="middle" fill="#ff6a00" className="text-[10px] font-black uppercase tracking-[0.2em]">Principles</text>
             
             {/* Sub-nodes for Core */}
             {['Algorithms', 'Data Structures', 'System Design'].map((label, i) => (
                <g key={label} transform={`translate(0, ${60 + i * 40})`}>
                   <motion.path d={`M 0 -${30} L 0 -10`} stroke="#ff6a00" strokeOpacity="0.4" />
                   <motion.rect x="-50" y="-15" width="100" height="30" rx="4" fill="black" stroke="#ff6a00" strokeWidth="1" />
                   <text y="4" textAnchor="middle" fill="white" className="text-[8px] font-bold uppercase tracking-widest">{label}</text>
                </g>
             ))}
          </g>

          {/* 2. Web Dev Branch (Top) */}
          <g>
            <motion.path
              d="M 500 350 C 500 250, 500 200, 500 150"
              stroke="#ff6a00" strokeWidth="4" fill="none"
              initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }}
            />
            <foreignObject x="420" y="130" width="160" height="40">
               <div className="w-full h-full border-2 border-orange-500 bg-black/80 flex items-center justify-center text-[10px] font-black text-white uppercase tracking-widest rounded-lg shadow-[0_0_20px_rgba(249,115,22,0.4)]">
                  Web Development
               </div>
            </foreignObject>
            {/* Web Leaves */}
            {treeData.web.slice(0, 4).map((tech, i) => {
              const x = 500 + (Math.sin(i - 1.5) * 120);
              const y = 80 - (Math.abs(i - 1.5) * 20);
              return (
                <TechLeaf key={tech.name} x={x} y={y} tech={tech} parentX={500} parentY={130} onSelect={setSelectedTech} />
              );
            })}
          </g>

          {/* 3. Computer Vision (Left) */}
          <g>
            <motion.path
              d="M 500 375 C 400 375, 300 375, 250 375"
              stroke="#ff6a00" strokeWidth="4" fill="none"
              initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }}
            />
            <foreignObject x="170" y="355" width="160" height="40">
               <div className="w-full h-full border-2 border-orange-500 bg-black/80 flex items-center justify-center text-[10px] font-black text-white uppercase tracking-widest rounded-lg shadow-[0_0_20_px_rgba(249,115,22,0.4)]">
                  Computer Vision
               </div>
            </foreignObject>
            {/* CV Leaves */}
            {treeData.cv.map((tech, i) => {
              const x = 80 + (i * 40);
              const y = 250 + (i * 90);
              return (
                <TechLeaf key={tech.name} x={x} y={y} tech={tech} parentX={170} parentY={375} dir="left" onSelect={setSelectedTech} />
              );
            })}
          </g>

          {/* 4. Machine Learning (Right) */}
          <g>
            <motion.path
              d="M 500 375 C 600 375, 700 375, 750 375"
              stroke="#ff6a00" strokeWidth="4" fill="none"
              initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }}
            />
            <foreignObject x="670" y="355" width="160" height="40">
               <div className="w-full h-full border-2 border-orange-500 bg-black/80 flex items-center justify-center text-[10px] font-black text-white uppercase tracking-widest rounded-lg shadow-[0_0_20px_rgba(249,115,22,0.4)]">
                  Machine Learning
               </div>
            </foreignObject>
            {/* ML Leaves */}
            {treeData.ml.map((tech, i) => {
              const x = 880 - (i * 40);
              const y = 250 + (i * 90);
              return (
                <TechLeaf key={tech.name} x={x} y={y} tech={tech} parentX={830} parentY={375} dir="right" onSelect={setSelectedTech} />
              );
            })}
          </g>
        </svg>

        {/* Floating Animation Elements (Leaf nodes that hover) */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
           {/* Decorative floating pulses */}
           {[...Array(5)].map((_, i) => (
             <motion.div
               key={i}
               className="absolute w-2 h-2 rounded-full bg-orange-500/20 blur-sm"
               animate={{
                 y: [-20, -200],
                 x: [Math.random() * window.innerWidth, Math.random() * window.innerWidth],
                 opacity: [0, 0.4, 0],
               }}
               transition={{ duration: 15 + Math.random() * 5, repeat: Infinity, ease: "linear" }}
             />
           ))}
        </div>
      </div>

      {/* Footer from Image */}
      <div className="mt-32 text-center opacity-30 select-none">
         <p className="text-[10px] font-mono tracking-[0.4em] text-white">© 2024 Aswin. All rights reserved.</p>
      </div>

      {/* Tooltip */}
      <AnimatePresence>
        {selectedTech && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-20 z-[100] px-8 py-5 border border-orange-500/40 bg-black/90 backdrop-blur-xl rounded-xl max-w-sm shadow-[0_0_50px_rgba(249,115,22,0.2)]"
          >
            <div className="flex items-center gap-4 mb-3">
              <div className="w-10 h-10 p-2 border border-orange-500/20 rounded-lg bg-white/5">
                <img src={selectedTech.icon} alt={selectedTech.name} className="w-full h-full object-contain" />
              </div>
              <h4 className="text-xl font-black uppercase tracking-tighter text-white">{selectedTech.name}</h4>
              <button onClick={() => setSelectedTech(null)} className="ml-auto text-orange-500 hover:scale-110 transition-transform">✕</button>
            </div>
            <p className="text-[11px] text-white/70 leading-relaxed uppercase tracking-widest font-bold font-mono">
              Core stack implementation for distributed {selectedTech.category} systems. Built for performance and low-latency execution.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface TechLeafProps {
  x: number;
  y: number;
  tech: TechItem;
  parentX: number;
  parentY: number;
  dir?: 'left' | 'right' | 'top';
  onSelect: (tech: TechItem) => void;
}

const TechLeaf: FC<TechLeafProps> = ({ x, y, tech, parentX, parentY, onSelect }) => {
  return (
    <g onClick={() => onSelect(tech)} className="cursor-pointer group">
      {/* Organic Connection Line */}
      <motion.path
        d={`M ${parentX} ${parentY} C ${parentX + (x - parentX) * 0.5} ${parentY}, ${x} ${parentY + (y - parentY) * 0.5}, ${x} ${y}`}
        stroke="#ff6a00" strokeWidth="1" strokeOpacity="0.3" fill="none"
        initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }}
      />
      {/* Leaf Node (Badge) */}
      <g transform={`translate(${x}, ${y})`}>
        {/* Glow behind */}
        <circle r="20" fill="url(#nodeGlow)" opacity="0" className="group-hover:opacity-100 transition-opacity duration-500" />
        {/* Border Shape like the image (Organic Leaf) */}
        <motion.path
          d="M -30 0 C -30 -15, -15 -25, 0 -25 C 15 -25, 30 -15, 30 0 C 30 15, 15 25, 0 25 C -15 25, -30 15, -30 0"
          fill="rgba(0,0,0,0.9)" stroke="#ff6a00" strokeWidth="1.5"
          className="group-hover:stroke-white transition-colors duration-300"
          whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
        />
        <foreignObject x="-25" y="-15" width="50" height="30" className="pointer-events-none">
           <div className="w-full h-full flex flex-col items-center justify-center">
              <img src={tech.icon} alt="" className="w-4 h-4 object-contain brightness-125 group-hover:scale-110 transition-transform" />
              <span className="text-[6px] font-black text-white/60 group-hover:text-white uppercase tracking-tighter mt-1">{tech.name}</span>
           </div>
        </foreignObject>
      </g>
    </g>
  );
};

export default TechTree;
