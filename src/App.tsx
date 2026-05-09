import { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValueEvent } from "framer-motion";
import { Github, Linkedin, Mail, ExternalLink } from "lucide-react";
// VISIBILITY FIX: GSAP ScrollTrigger removed. Per CLAUDE.md, the previous ScrollTrigger pin
// stack duplicated each section's `position: sticky; top: 0; h-screen` inner pin and forced
// `position: fixed` on later panels — that's what caused the "duplicate / overlap" feeling
// and made Experience/Projects look invisible behind earlier panels. CSS sticky alone now
// owns pinning; Lenis owns smooth scroll; Framer Motion owns per-section animation.
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

import { BackgroundPaths } from "./components/ui/background-paths";
import { TextEffect } from "./components/ui/text-effect";

import SolarSystemTech from "./components/SolarSystemTech";
import ScrollProgress from "./components/ScrollProgress";
import Letterbox from "./components/Letterbox";
import CursorTrail from "./components/CursorTrail";



const navLinks = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'tech', label: 'Tech' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' }
];

// Rotating role subtitle for the Hero. Cycles through HERO_ROLES every 2 seconds with
// a soft fade/slide. Uses AnimatePresence with `mode="wait"` so the leaving role finishes
// fading before the new one slides in — no overlap, no layout jump.
const HERO_ROLES = ["AI Enthusiast", "Web Developer", "Software Engineer", "Vision Engineer"] as const;

function RotatingRole() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % HERO_ROLES.length), 2000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="relative inline-block min-w-[14ch] md:min-w-[18ch] align-middle">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={HERO_ROLES[i]}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="block"
        >
          {HERO_ROLES[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// PERF: Hero scrubber rewritten. The previous version mounted 144 <FrameDisplay/>
// components (= 144 <img> tags + 144 motion.divs + 144 useTransform subscriptions)
// even though only one was visible at a time. That's the "PC freezes" problem —
// 144 JPEGs loaded into RAM, 144 GPU compositing layers, 144 scroll subscribers.
// New version: ONE <img>, ref-driven src swap on motion-value change. Visual is
// identical (same frame shown for the same scroll position), but DOM goes from
// ~150 nodes → 1, and memory drops from "all frames decoded" → "browser cache only".
function HeroFrameScrubber({ activeIndex, framesCount }: { activeIndex: any; framesCount: number }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const lastIdx = useRef<number>(-1);
  const fallbackUsed = useRef<Set<number>>(new Set());

  const frameSrc = (i: number) => `/frames/ezgif-frame-${(i + 1).toString().padStart(3, '0')}.jpg`;

  useEffect(() => {
    // Idle-time background preload so subsequent scrubs are smooth. Sequential to avoid
    // a 144-request thundering herd on first paint.
    let cancelled = false;
    const ric: any =
      (typeof window !== 'undefined' && (window as any).requestIdleCallback) ||
      ((cb: () => void) => setTimeout(cb, 200));
    const cic: any =
      (typeof window !== 'undefined' && (window as any).cancelIdleCallback) ||
      ((id: any) => clearTimeout(id));

    let handle: any;
    const next = (i: number) => {
      if (cancelled || i >= framesCount) return;
      const img = new Image();
      const advance = () => { if (!cancelled) handle = ric(() => next(i + 1)); };
      img.onload = advance;
      img.onerror = advance;
      img.src = frameSrc(i);
    };
    handle = ric(() => next(0));
    return () => { cancelled = true; if (handle) cic(handle); };
  }, [framesCount]);

  useMotionValueEvent(activeIndex, "change", (v: number) => {
    const next = Math.max(0, Math.min(framesCount - 1, Math.round(v)));
    if (next === lastIdx.current) return;
    lastIdx.current = next;
    if (imgRef.current) {
      imgRef.current.src = fallbackUsed.current.has(next)
        ? `https://picsum.photos/id/${10 + (next % 50)}/800/1200`
        : frameSrc(next);
    }
  });

  return (
    <div className="absolute inset-0 w-full h-full">
      <img
        ref={imgRef}
        src={frameSrc(0)}
        alt="Hero frame"
        className="w-full h-full object-cover"
        onError={(e) => {
          fallbackUsed.current.add(lastIdx.current >= 0 ? lastIdx.current : 0);
          e.currentTarget.src = `https://picsum.photos/id/${10 + ((lastIdx.current >= 0 ? lastIdx.current : 0) % 50)}/800/1200`;
        }}
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [textTrigger, setTextTrigger] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // Parallax Values
  const mainTitleY = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const statsY = useTransform(scrollYProgress, [0, 1], [0, 50]);

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });

  // Hero Parallax Layering
  const backgroundTextY = useTransform(heroScrollProgress, [0, 1], ["0%", "50%"]);
  const codeStreamY = useTransform(heroScrollProgress, [0, 1], ["0%", "-30%"]);
  const frameParallax = useTransform(heroScrollProgress, [0, 1], ["0%", "10%"]);

  // Frame Scrubber Logic
  const framesCount = 144;
  const currentFrame = useTransform(heroScrollProgress, [0, 1], [framesCount - 1, 0]);
  const frameIndex = useSpring(currentFrame, { stiffness: 100, damping: 40 });
  
  // Scrubber Content Animations
  const heroTextOpacity = useTransform(heroScrollProgress, [0, 0.6, 0.9], [1, 1, 0]);
  const heroTextScale = useTransform(heroScrollProgress, [0, 0.9], [1, 0.8]);

  const aboutRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: aboutScrollProgress } = useScroll({
    target: aboutRef,
    offset: ["start end", "end start"]
  });

  const smoothAboutProgress = useSpring(aboutScrollProgress, { 
    stiffness: 80, 
    damping: 30,
    restDelta: 0.001 
  });

  const experienceRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: experienceScrollProgress } = useScroll({
    target: experienceRef,
    offset: ["start end", "end start"]
  });

  // Timeline content — Education → Projects → Research → Achievements → Certifications → Roles.
  // Each card carries a `type` so the UI can render a coloured category badge at the top.
  const experiences = [
    {
      type: "EDUCATION",
      year: "2023–27",
      role: "B.E. Computer Science Engineering",
      company: "University College of Engineering, Nagercoil",
      desc: "Maintaining a CGPA of 8.12/10 across core computer-science subjects while building real-time computer vision systems and gesture-driven applications outside the curriculum.",
      tags: ["CGPA 8.12", "CS Engineering", "Coursework"]
    },
    {
      type: "EDUCATION",
      year: "2021–23",
      role: "Higher Secondary Certificate",
      company: "Arunachala School, Vellichanthai",
      desc: "Completed Higher Secondary education with a 90% aggregate, with strong foundations in mathematics and physics.",
      tags: ["HSC", "90%", "Math / Physics"]
    },
    {
      type: "PROJECT",
      year: "2024",
      role: "AI Hand Drawing",
      company: "Computer Vision Build",
      desc: "Touchless drawing application using MediaPipe Hands and OpenCV — gesture-based draw, erase and colour controls sustaining 30+ FPS on consumer hardware.",
      tags: ["MediaPipe", "OpenCV", "Real-time"]
    },
    {
      type: "PROJECT",
      year: "2024",
      role: "TwinPe — Offline Payments Prototype",
      company: "36-Hour Hackathon",
      desc: "Designed an offline-first peer-to-peer payment workflow with queue-based synchronisation and local encryption — shipped a working prototype inside a 36-hour hackathon.",
      tags: ["P2P", "Encryption", "Hackathon"]
    },
    {
      type: "PROJECT",
      year: "2023",
      role: "Portfolio Website",
      company: "GitHub Pages Deploy",
      desc: "Developed and deployed a responsive personal portfolio in vanilla HTML, CSS and JavaScript on GitHub Pages with full cross-device compatibility.",
      tags: ["HTML", "CSS", "JS"]
    },
    {
      type: "RESEARCH",
      year: "2024",
      role: "ICRTAC 2024 — Research Presenter",
      company: "International Conference",
      desc: "Presented research on Machine Learning and Deep Learning techniques for cancer diagnosis — comparative analysis of CNN, SVM and ensemble models against standard evaluation metrics.",
      tags: ["ML / DL", "CNN · SVM", "Conference"]
    },
    {
      type: "ACHIEVEMENT",
      year: "2025",
      role: "Yukthi CTF 2.0",
      company: "Cybersecurity Competition",
      desc: "Solved 15+ cybersecurity challenges spanning cryptography, web exploitation and vulnerability analysis.",
      tags: ["Crypto", "CTF", "15+ flags"]
    },
    {
      type: "ACHIEVEMENT",
      year: "2025",
      role: "Mathletics — 2nd Place",
      company: "200+ Participants",
      desc: "Placed second among 200+ participants in the Mathletics competition, demonstrating analytical and problem-solving strength under time pressure.",
      tags: ["Mathletics", "2nd place", "Top 1%"]
    },
    {
      type: "ACHIEVEMENT",
      year: "2024",
      role: "Cyber Safety Innovation",
      company: "Kanniyakumari District Police × StartupTN",
      desc: "Recognised by the Kanniyakumari District Police and StartupTN for cyber-safety innovation work.",
      tags: ["Recognition", "Cyber Safety", "StartupTN"]
    },
    {
      type: "CERTIFICATION",
      year: "Ongoing",
      role: "Certifications",
      company: "NPTEL · IIT Bombay · ALO Info-Tech",
      desc: "Python for Data Science (NPTEL — Score 77/100); e-Yantra Robotics Workshop (IIT Bombay); Prompt Engineering (ALO Info-Tech).",
      tags: ["NPTEL 77/100", "IIT Bombay", "Prompt Eng"]
    },
    {
      type: "ROLE",
      year: "2024",
      role: "Graphic Designer",
      company: "UCEN E-Magazine",
      desc: "Produced 20+ layouts and publication graphics for the college's official digital magazine, owning visual identity and design system across issues.",
      tags: ["Design", "20+ layouts", "Visual ID"]
    }
  ];

  const techRef = useRef<HTMLDivElement>(null);

  const contactRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: contactScrollProgress } = useScroll({
    target: contactRef,
    offset: ["start end", "end start"]
  });

  const projects = [
    { title: "AI Hand Drawing", category: "Computer Vision", tech: "OpenCV / MediaPipe", id: "01", image: "https://images.unsplash.com/photo-1596495573453-1859ef633d38?auto=format&fit=crop&q=80&w=800" },
    { title: "TwinPe", category: "Offline Payments", tech: "Hackathon / P2P", id: "02", image: "https://images.unsplash.com/photo-1556742044-3c52d6e88c62?auto=format&fit=crop&q=80&w=800" },
    { title: "ICRTAC 2024", category: "Research Lab", tech: "CNN / SVM / ML", id: "03", image: "https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&q=80&w=800" },
    { title: "Yukthi CTF 2.0", category: "Cybersecurity", tech: "Crypto / Vuln", id: "04", image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800" },
    { title: "Portfolio V1", category: "Web Suite", tech: "HTML / CSS / JS", id: "05", image: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&q=80&w=800" },
  ];

  const projectsRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: projectsScrollProgress } = useScroll({
    target: projectsRef,
    offset: ["start end", "end start"]
  });

  // 3D carousel transforms — restored. Rotates 0→270° instead of 0→360° so the same
  // card never returns to centre stage twice (avoids the "duplicate" feel). Opacity
  // ramps stay narrow so empty pinned scroll at the edges is minimal.
  const rotationY = useTransform(projectsScrollProgress, [0, 1], [0, 270]);
  const projectsScale = useTransform(projectsScrollProgress, [0, 0.2, 0.8, 1], [0.85, 1, 1, 0.85]);
  const projectsOpacity = useTransform(projectsScrollProgress, [0.05, 0.15, 0.85, 0.95], [0, 1, 1, 0]);

  // VISIBILITY FIX: GSAP ScrollTrigger pin block removed. Each section's inner
  // `position: sticky; top: 0; h-screen` already pins content for the section's pinned window.
  // Stacking ScrollTrigger pins on top of that put later sections in `position: fixed` which
  // hid Experience and Projects behind earlier panels. Do not re-add ScrollTrigger pinning.

  useMotionValueEvent(aboutScrollProgress, "change", (progress) => {
    if (progress > 0.45 && !textTrigger) {
      setTextTrigger(true);
    }
  });

  useEffect(() => {
    const lenis = new Lenis();
    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    return () => lenis.destroy();
  }, []);

  useEffect(() => {
    // PERF: was running setState + 6 getBoundingClientRect() on every scroll event
    // (Lenis emits ~60/s → ~360 layout reads/s + React re-renders). Now throttled to
    // once per animation frame, and setActiveSection only fires when the value actually
    // changes — so the navbar isn't re-rendering during silent scrolls.
    const sectionIds = ['home', 'about', 'tech', 'experience', 'projects', 'contact'];
    let ticking = false;

    const compute = () => {
      ticking = false;
      setScrolled(window.scrollY > 50);
      let currentSection = sectionIds[0];
      for (const section of sectionIds) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 150 && rect.bottom >= 150) {
            currentSection = section;
          }
        }
      }
      setActiveSection((prev) => (prev === currentSection ? prev : currentSection));
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(compute);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    compute();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    // VISIBILITY FIX: explicit min-h-[1800vh] dropped — children stack to 1700vh
    // (150+200+500+400+300+150). The 100vh excess rendered as a black void after contact.
    <div ref={containerRef} className="relative bg-[#030303] text-white selection:bg-orange-500/30 noise-overlay">
      <ScrollProgress />
      <Letterbox />
      <CursorTrail />

      {/* Navigation */}
      <nav className={`fixed top-0 inset-x-0 z-[100] flex items-center justify-between px-6 md:px-12 py-3 transition-all duration-500 ${scrolled ? 'backdrop-blur-[16px] bg-white/[0.03] shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] h-14' : 'bg-transparent h-20'}`}>
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div className="w-11 h-11 rounded-full border-2 border-white/10 flex items-center justify-center font-black text-xs tracking-[-0.1em] hover:border-orange-500 transition-all duration-500 cursor-pointer group bg-white/5 backdrop-blur-md">
            <span className="group-hover:text-orange-500 transition-colors">AR</span>
          </div>
        </motion.div>

        <div className="hidden md:flex items-center gap-12 font-bold text-[10px] uppercase tracking-[0.4em]">
          {navLinks.map((link) => (
            <a 
              key={link.id}
              href={`#${link.id}`} 
              className={`relative py-2 transition-all duration-300 group ${activeSection === link.id ? 'text-orange-500' : 'text-white/60 hover:text-white'}`}
            >
              {link.label}
              <motion.div 
                className="absolute bottom-0 left-0 h-[2px] bg-orange-500"
                initial={{ width: 0 }}
                animate={{ width: activeSection === link.id ? '100%' : '0%' }}
                transition={{ duration: 0.3 }}
              />
            </a>
          ))}
        </div>

        <motion.a
          href="#contact"
          whileHover={{ 
            scale: 1.02,
            backgroundColor: "rgba(249, 115, 22, 1)",
            color: "#000"
          }}
          className="px-5 py-2 border-2 border-orange-500/30 rounded-lg text-[11px] font-black uppercase tracking-[0.3em] transition-all group flex items-center gap-3 bg-black/40 backdrop-blur-sm"
        >
          Connect <ExternalLink size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </motion.a>
      </nav>

      {/* Hero Section - Scrubber Enabled */}
      <section ref={heroRef} id="home" className="panel relative h-[150vh] bg-black z-10 border-b border-white/5">
        <motion.div 
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="sticky top-0 h-screen overflow-hidden"
        >
          {/* Parallax Layer 1: Ambient Background Text */}
          <motion.div 
            style={{ y: backgroundTextY, opacity: heroTextOpacity }}
            className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none"
          >
            <h2 className="text-[35vw] font-black text-white/[0.02] tracking-tighter uppercase select-none">
              ASWIN
            </h2>
          </motion.div>

          {/* Parallax Layer 2: Main Scrubber */}
          <motion.div 
            style={{ y: frameParallax }}
            className="absolute inset-0 z-[1]"
          >
            <div className="w-full h-full relative">
              {/* PERF: single-img scrubber replaces the 144-img map. */}
              <HeroFrameScrubber activeIndex={frameIndex} framesCount={framesCount} />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/20 opacity-90 z-10" />
              <div className="absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-black via-black/20 to-transparent opacity-80 z-10" />
              <div className="absolute inset-y-0 left-0 w-full max-w-4xl bg-gradient-to-r from-black via-black/60 to-transparent z-10" />
            </div>
          </motion.div>

          {/* Parallax Layer 3: Code Stream Overlay */}
          <motion.div 
            style={{ y: codeStreamY }}
            className="absolute top-0 right-10 bottom-0 w-64 z-[15] pointer-events-none opacity-20 hidden lg:block overflow-hidden"
          >
            <div className="flex flex-col gap-4 font-mono text-[8px] text-orange-500/50 uppercase leading-none whitespace-nowrap">
              {[...Array(100)].map((_, i) => (
                <div key={i} className="flex gap-4">
                  <span>0x{Math.random().toString(16).slice(2, 6)}</span>
                  <span>INIT_PROTOCOL_V{i}</span>
                  <span>STATUS: {Math.random() > 0.5 ? 'ACTIVE' : 'IDLE'}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Dynamic Lighting Overlays */}
          <div className="absolute inset-0 z-[5] pointer-events-none">
            <motion.div 
              animate={{ 
                opacity: [0.1, 0.2, 0.1],
                scale: [1, 1.1, 1]
              }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-[-10%] right-[-10%] w-[80%] h-[80%] bg-orange-500/10 blur-[150px] rounded-full" 
            />
          </div>

          {/* HUD Accents */}
          <div className="absolute inset-0 z-10 pointer-events-none">
            <motion.div 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 1.5, duration: 1 }}
              className="absolute top-[25%] left-[22%] w-4 h-4 rounded-full border border-orange-500/50 flex items-center justify-center"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse shadow-[0_0_10px_#f97316]" />
            </motion.div>
          </div>

          {/* Hero Content with Parallax */}
          <div className="relative z-20 h-full flex flex-col justify-center px-8 md:px-12 lg:px-20">
              <motion.div 
                style={{ opacity: heroTextOpacity, scale: heroTextScale, y: mainTitleY }}
                className="max-w-7xl w-full"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                    <div className="flex flex-col items-start gap-8">
                      <div className="overflow-hidden">
                        <motion.h1
                          initial={{ y: "100%", opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
                          className="text-[5rem] md:text-[7rem] lg:text-[10rem] font-display uppercase tracking-tighter leading-[0.8] text-glow"
                        >
                          <span className="text-white block">HI I'M</span>
                          <span className="text-orange-500 block">ASWIN</span>
                        </motion.h1>
                      </div>

                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 1, delay: 0.8 }}
                        className="flex items-center gap-4"
                      >
                        <p className="text-base md:text-lg font-orbitron tracking-[0.4em] text-white uppercase font-black text-glow">
                          <RotatingRole />
                        </p>
                      </motion.div>

                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1, delay: 1.8 }}
                        className="flex items-center gap-8"
                      >
                        <div className="flex gap-4">
                          <a href="https://github.com" target="_blank" rel="noreferrer" className="w-11 h-11 rounded-full border border-white/10 flex items-center justify-center hover:bg-orange-500 hover:text-black hover:border-orange-500 transition-all duration-300">
                            <Github size={18} />
                          </a>
                          <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="w-11 h-11 rounded-full border border-white/10 flex items-center justify-center hover:bg-orange-500 hover:text-black hover:border-orange-500 transition-all duration-300">
                            <Linkedin size={18} />
                          </a>
                          <a href="mailto:aswinr2k6@gmail.com" className="w-11 h-11 rounded-full border border-white/10 flex items-center justify-center hover:bg-orange-500 hover:text-black hover:border-orange-500 transition-all duration-300">
                            <Mail size={18} />
                          </a>
                        </div>
                      </motion.div>
                    </div>
                  <div className="hidden lg:block h-full" />
                </div>
              </motion.div>
          </div>



          <div className="absolute bottom-12 right-12 z-30 flex items-center gap-4">
            <div className="w-40 h-[2px] bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                style={{ scaleX: scrollYProgress }}
                className="h-full bg-orange-500 origin-left"
              />
            </div>
          </div>
        </motion.div>
      </section>

      {/* About Section - Cinematic Apple-style Reveal */}
      <section 
        ref={aboutRef}
        id="about" 
        className="panel relative min-h-[200vh] bg-black z-20 overflow-hidden"
      >
        <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
          
          <motion.div 
            style={{ 
              opacity: useTransform(smoothAboutProgress, [0.05, 0.25, 0.8, 0.95], [0, 0.15, 0.15, 0]),
              scale: useTransform(smoothAboutProgress, [0.05, 0.45], [0.85, 1.2]),
              filter: useTransform(smoothAboutProgress, [0.05, 0.45], ["blur(40px)", "blur(0px)"]),
              y: useTransform(smoothAboutProgress, [0, 1], [150, -150])
            }}
            className="absolute inset-0 flex items-center justify-center z-0 pointer-events-none select-none overflow-hidden"
          >
            <h2 className="text-[15rem] md:text-[25rem] font-display uppercase tracking-tighter leading-none text-orange-500/20 whitespace-nowrap">
              ABOUT ME
            </h2>
          </motion.div>

          <motion.div 
            style={{ 
              opacity: useTransform(smoothAboutProgress, [0.1, 0.3, 0.9], [0, 0.65, 0.65]),
              filter: "blur(2px)",
              scale: useTransform(smoothAboutProgress, [0.1, 0.9], [1, 1.15]),
              y: useTransform(smoothAboutProgress, [0.2, 0.8], [50, -50])
            }}
            className="absolute inset-0 z-0 pointer-events-none"
          >
            <BackgroundPaths />
          </motion.div>

          <div className="relative w-full h-full max-w-7xl mx-auto px-8 lg:px-20 grid grid-cols-1 lg:grid-cols-[1.1fr_1.4fr] items-center gap-12 lg:gap-24">
            
            <motion.div 
              style={{
                y: useTransform(smoothAboutProgress, [0.2, 0.8], [30, -30])
              }}
              className="relative flex justify-center items-center perspective-[3000px] z-10 pointer-events-none h-full"
            >
              <motion.div 
                style={{ 
                  scale: useTransform(smoothAboutProgress, [0.1, 0.4, 0.9], [1.2, 1, 1]),
                  opacity: useTransform(smoothAboutProgress, [0.1, 0.25, 0.95], [0, 1, 1]),
                  rotateY: useTransform(smoothAboutProgress, [0.15, 0.4, 0.7], [-25, 0, 5]),
                  rotateX: useTransform(smoothAboutProgress, [0.15, 0.4, 0.7], [15, 0, -3]),
                  z: useTransform(smoothAboutProgress, [0.1, 0.5], [-600, 30]),
                  filter: useTransform(smoothAboutProgress, [0.1, 0.4], ["blur(15px) contrast(110%)", "blur(0px) contrast(100%)"]),
                  clipPath: useTransform(smoothAboutProgress, [0.1, 0.45], ["inset(20% round 32px)", "inset(0% round 32px)"])
                }}
                className="relative w-full max-w-[400px] md:max-w-[480px] aspect-[4/5] preserve-3d pointer-events-auto cursor-none group"
              >
                <motion.div 
                  style={{ 
                    opacity: useTransform(smoothAboutProgress, [0.3, 0.4], [0, 1]),
                    scale: useTransform(smoothAboutProgress, [0.3, 0.4], [0.95, 1])
                  }}
                  className="absolute -inset-4 md:-inset-8 z-[-1] pointer-events-none"
                >
                  <div className="absolute inset-0 border-[3px] border-orange-500/30 rounded-[2.5rem] md:rounded-[3.5rem]" />
                  <div className="absolute inset-0 border border-orange-500/60 rounded-[2.5rem] md:rounded-[3.5rem] shadow-[0_0_15px_rgba(249,115,22,0.4)]" />
                </motion.div>
                
                <div className="relative w-full h-full overflow-hidden rounded-3xl border-2 border-white/5 bg-black transition-all duration-500 shadow-2xl">
                  <img 
                    src="/aswin_profile.jpg" 
                    alt="Aswin R."
                    className="w-full h-full object-cover brightness-100 contrast-100 saturate-100 group-hover:scale-110 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </motion.div>
            </motion.div>

            <motion.div 
              style={{
                y: useTransform(smoothAboutProgress, [0.2, 0.8], [-20, 20])
              }}
              className="relative flex flex-col justify-center pointer-events-auto"
            >
              <motion.div 
                style={{ 
                  opacity: useTransform(aboutScrollProgress, [0.3, 0.5, 0.95], [0, 1, 1]),
                  x: useTransform(aboutScrollProgress, [0.3, 0.5, 0.95], [40, 0, 0]), 
                }}
                className="space-y-10 lg:space-y-14"
              >
                <div className="space-y-8">
                  <div className="flex items-center gap-6">
                    <motion.div 
                      style={{ width: useTransform(aboutScrollProgress, [0.35, 0.45], [0, 48]) }}
                      className="h-[1px] bg-orange-500 shadow-[0_0_20px_#f97316]" 
                    />
                    <span className="text-[12px] uppercase tracking-[0.8em] text-orange-500 font-black opacity-60">Architect_Profile</span>
                  </div>

                  <div className="space-y-8">
                    <h3 className="text-3xl md:text-5xl font-display uppercase tracking-tight text-white leading-[1.1] max-w-xl">
                      Aspiring <span className="text-orange-500 italic">Software Engineer</span> <br />
                      & AI Enthusiast.
                    </h3>
                    
                    <div className="max-w-2xl text-lg md:text-2xl font-about uppercase tracking-tighter leading-[2.2] text-white/90">
                      <TextEffect per="word" preset="blur" delay={0.2} trigger={textTrigger}>
                        I am a Computer Science Engineering student (2023–2027) with a proven track record of shipping real-time computer vision systems using Python, OpenCV, and MediaPipe. Having engineered gesture-driven applications at 30+ FPS and presented research at ICRTAC 2024 on Deep Learning for cancer diagnosis, I bridge the gap between complex algorithms and raw digital performance.
                      </TextEffect>
                    </div>
                  </div>
                </div>

                <motion.div 
                  style={{ 
                    opacity: useTransform(aboutScrollProgress, [0.55, 0.65, 0.95], [0, 1, 1]),
                    y: useTransform(aboutScrollProgress, [0.55, 0.65], [20, 0])
                  }}
                  className="flex justify-start lg:justify-center pt-8"
                >
                  <motion.a 
                    href="/cv.pdf" 
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="group relative flex items-center gap-6 px-10 py-4 border-2 border-orange-500/50 rounded-xl overflow-hidden bg-black/40 backdrop-blur-md transition-all duration-500 shadow-[0_0_25px_rgba(249,115,22,0.1)] hover:border-orange-500 hover:shadow-[0_0_50px_rgba(249,115,22,0.4)]"
                  >
                    <motion.span 
                      initial={{ letterSpacing: "0.3em" }}
                      whileHover={{ letterSpacing: "0.5em" }}
                      className="relative z-10 text-[13px] md:text-[15px] uppercase font-black text-orange-500 group-hover:text-black transition-colors duration-500 flex items-center gap-4"
                    >
                      View CV
                    </motion.span>
                    <ExternalLink size={20} className="relative z-10 text-orange-500 group-hover:text-black transition-all duration-500" />
                  </motion.a>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      <SolarSystemTech ref={techRef} />

      {/* Experience Section - 3D Vertical Timeline.
          VISIBILITY FIX: cards now absolute-center inside the sticky frame and each card
          owns a slot within the SECTION'S PINNED WINDOW. With offset ["start end","end start"]
          on a 400vh section, the inner sticky pins between progress 0.2 and 0.8 — that's the
          only window where the user actually sees this section. Mapping animations to that
          window means every card now reveals on screen instead of bleeding past entry/exit. */}
      <section
        ref={experienceRef}
        id="experience"
        // Bumped from 400vh → 600vh: with 11 timeline cards each gets ~33vh of scroll
        // inside the pinned window — comfortable thumb-flick speed instead of a blur.
        className="panel relative min-h-[600vh] z-40 bg-[#050505] overflow-hidden"
      >
        {/* Architectural Grid Background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:100px_100px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

        {/* VISIBILITY FIX: removed `initial opacity 0 + whileInView` on the sticky parent.
            On fast scrolls / Lenis smooth-scroll the trigger could miss and the whole
            section stayed at opacity 0 — that's the "not visible" report. Always-on now. */}
        <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
          {/* Section Header — kept on screen for the entire pinned window [0.2, 0.8] */}
          <motion.div
            style={{
              opacity: useTransform(experienceScrollProgress, [0.18, 0.24, 0.78, 0.84], [0, 1, 1, 0]),
              y: useTransform(experienceScrollProgress, [0.18, 0.24], [40, 0])
            }}
            className="absolute top-20 md:top-28 inset-x-0 flex flex-col items-center gap-4 z-20 px-6"
          >
             <div className="flex items-center gap-6">
                <div className="h-[1px] w-12 bg-orange-500/50" />
                <span className="text-[10px] font-mono tracking-[0.6em] uppercase text-orange-500 font-bold">Protocol_02</span>
                <div className="h-[1px] w-12 bg-orange-500/50" />
             </div>
             <h2 className="text-4xl md:text-6xl lg:text-7xl font-display uppercase tracking-tighter text-center">
                Professional{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/20 italic">Timeline</span>
             </h2>
          </motion.div>

          {/* Background Ambient Text — bumped opacity from 0.03 to 0.07 so it actually reads. */}
          <motion.div
            style={{
              opacity: useTransform(experienceScrollProgress, [0.18, 0.4, 0.78], [0, 0.07, 0]),
              scale: useTransform(experienceScrollProgress, [0, 1], [1, 1.4])
            }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-0"
          >
            <h2 className="text-[35vw] font-black uppercase tracking-[0.2em] text-white whitespace-nowrap">EXPERIENCE</h2>
          </motion.div>

          {/* Timeline Core Line — now constrained to the central card area instead of full
              section height, and progresses with the pinned window. */}
          <div className="absolute left-1/2 -translate-x-1/2 top-[28%] h-[44%] w-[1px] bg-gradient-to-b from-transparent via-orange-500/20 to-transparent z-10">
             <motion.div
               style={{
                 height: useTransform(experienceScrollProgress, [0.2, 0.8], ["0%", "100%"]),
                 backgroundColor: "#f97316",
                 boxShadow: "0 0 20px #f97316"
               }}
               className="w-full"
             />
          </div>

          {/* Experience Cards — absolute, centered, slot-based.
              Pinned window = [0.2, 0.8]; carve into N equal slots so every card has equal
              screen time. Cards are stacked at the same vertical centre, alternating left/right. */}
          <div className="relative w-full max-w-5xl mx-auto px-6 md:px-8 z-20" style={{ height: '60vh' }}>
            {experiences.map((exp, index) => {
              const pinStart = 0.22;
              const pinEnd = 0.78;
              const slot = (pinEnd - pinStart) / experiences.length;
              const start = pinStart + index * slot;
              const end = start + slot;
              const peak = (start + end) / 2;
              const fade = slot * 0.18;

              const cardY = useTransform(experienceScrollProgress, [start, peak, end], [80, 0, -80]);
              const cardOpacity = useTransform(
                experienceScrollProgress,
                [start, start + fade, end - fade, end],
                [0, 1, 1, 0]
              );
              const cardScale = useTransform(experienceScrollProgress, [start, peak, end], [0.92, 1, 0.92]);
              const nodeScale = useTransform(experienceScrollProgress, [start, peak, end], [0.6, 1.4, 0.6]);

              const isEven = index % 2 === 0;

              return (
                // VISIBILITY FIX: framer-motion's `style={{ y }}` sets `transform: translateY(...)`
                // inline — that overrode Tailwind's `-translate-y-1/2` centering, leaving every
                // card pinned to top:50% with no upward offset → bottom half of every card ended
                // up below the viewport, clipped by the parent's `overflow-hidden`. Split the two:
                // outer wrapper does the Tailwind centering; inner motion.div owns the animation.
                <div
                  key={index}
                  className={`absolute inset-x-6 md:inset-x-8 top-1/2 -translate-y-1/2 flex ${isEven ? 'justify-start' : 'justify-end'}`}
                >
                <motion.div
                  style={{
                    y: cardY,
                    opacity: cardOpacity,
                    scale: cardScale
                  }}
                  className={`flex w-full ${isEven ? 'justify-start' : 'justify-end'}`}
                >
                  {/* Pulsing Timeline Node */}
                  <motion.div
                    style={{
                      scale: nodeScale,
                      opacity: cardOpacity
                    }}
                    className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-orange-500 shadow-[0_0_18px_#f97316] z-30 hidden md:block"
                  />

                  <div className="w-full max-w-md p-8 glass-surface rounded-2xl border border-white/5 relative group transition-colors duration-500 hover:border-orange-500/30 overflow-hidden">
                    {/* Category badge — swaps the old static "Sector_Active" for the
                        actual type (EDUCATION / PROJECT / RESEARCH / ACHIEVEMENT / etc.)
                        so the timeline reads as a CV at a glance. */}
                    <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-orange-500/20">
                        <div className="w-1 h-1 rounded-full bg-orange-500 animate-pulse" />
                        <span className="text-[8px] font-mono uppercase tracking-[0.18em] text-orange-400 font-bold">{exp.type}</span>
                    </div>

                    <div className={`absolute top-1/2 -translate-y-1/2 ${isEven ? '-right-4' : '-left-4'} w-8 h-[1px] bg-orange-500 hidden md:block`} />

                    <div className="space-y-4">
                      <div className="flex justify-between items-start gap-4">
                        <div className="min-w-0">
                          <span className="text-[10px] font-mono text-orange-500 uppercase tracking-widest font-bold">{exp.year}</span>
                          <h3 className="text-xl md:text-2xl font-bold uppercase tracking-tight mt-1 group-hover:text-orange-400 transition-colors leading-tight">{exp.role}</h3>
                        </div>
                        <span className="text-[10px] font-mono opacity-30 mt-2 shrink-0">v.{(experiences.length - index).toString().padStart(2, '0')}</span>
                      </div>

                      <p className="text-xs md:text-sm font-bold tracking-widest text-white/40 uppercase">{exp.company}</p>
                      <p className="text-sm text-white/60 leading-relaxed italic">
                        "{exp.desc}"
                      </p>

                      <div className="flex gap-2 pt-2 flex-wrap">
                        {exp.tags.map(tag => (
                          <span key={tag} className="px-3 py-1 bg-white/5 border border-white/5 rounded-full text-[8px] uppercase tracking-widest font-black text-white/40 group-hover:border-orange-500/20 transition-colors">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b border-r border-orange-500/20 group-hover:border-orange-500/50 transition-colors" />
                    <div className="absolute inset-0 bg-scanline pointer-events-none opacity-10" />
                  </div>
                </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Projects Section — 3D ROTATABLE CAROUSEL (restored, perf-tuned).
          PERF NOTES vs the original carousel:
            • backdrop-blur dropped from cards (was the single biggest GPU cost — every
              rotating card was a full-screen blur pass). Replaced with solid bg.
            • Carousel radius reduced 600 → 420 so cards fit the viewport without scaling
              too far in/out as they rotate (less overdraw on offscreen cards).
            • `loading="lazy"` + `decoding="async"` on images so the browser doesn't decode
              all 5 at once on first paint.
            • `will-change: transform` on the rotating wrapper hints the compositor to
              promote it to its own layer instead of repainting the whole sticky frame.
            • Section dropped from 300vh → 250vh (tighter pinned window — 150vh of
              meaningful scroll instead of 200vh, less time spent in dead space). */}
      <section
        ref={projectsRef}
        id="projects"
        className="panel relative min-h-[250vh] z-50 bg-black overflow-hidden"
      >
        <div className="sticky top-0 h-screen w-full flex flex-col items-center justify-center overflow-hidden">
          <motion.div
            style={{ opacity: projectsOpacity }}
            className="absolute top-20 md:top-24 left-1/2 -translate-x-1/2 text-center z-10 px-6"
          >
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="h-[1px] w-8 bg-orange-500" />
              <span className="text-[10px] font-mono tracking-[0.4em] uppercase text-orange-400">Vault_03</span>
              <div className="h-[1px] w-8 bg-orange-500" />
            </div>
            <h2 className="text-4xl md:text-6xl font-display uppercase tracking-tighter">
              Engineered{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-white/20">Solutions</span>
            </h2>
            <p className="mt-3 text-[10px] md:text-xs font-mono uppercase tracking-[0.3em] text-white/40">
              Scroll to rotate · Hover to focus
            </p>
          </motion.div>

          <div className="relative w-full h-[520px] flex items-center justify-center [perspective:1800px]">
            <motion.div
              style={{
                rotateY: rotationY,
                scale: projectsScale,
                opacity: projectsOpacity,
                transformStyle: "preserve-3d",
                willChange: "transform"
              }}
              className="relative w-full h-full flex items-center justify-center"
            >
              {projects.map((project, index) => {
                const angle = (index / projects.length) * 360;
                const radius = 420; // PERF: was 600 — keeps front cards in viewport
                return (
                  <div
                    key={project.id}
                    style={{
                      position: 'absolute',
                      transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
                      transformStyle: "preserve-3d",
                      backfaceVisibility: "hidden"
                    }}
                    className="w-[260px] md:w-[380px] aspect-[4/3] group"
                  >
                    {/* PERF: bg-black/60 + border replaces glass-surface (backdrop-blur is
                        ~3× the cost of solid bg on rotating elements). */}
                    <div className="relative w-full h-full bg-black/60 rounded-3xl border border-white/10 overflow-hidden shadow-2xl transition-colors duration-500 group-hover:border-orange-500/50">
                      <img
                        src={project.image}
                        alt={project.title}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover grayscale brightness-75 group-hover:grayscale-0 transition-[filter] duration-700"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent p-8 flex flex-col justify-end gap-3 z-20">
                        <span className="text-[10px] font-mono text-orange-500 uppercase tracking-[0.4em] font-black">PROJ_{project.id}</span>
                        <h3 className="text-xl md:text-2xl font-bold uppercase tracking-widest">{project.title}</h3>
                        <div className="flex items-center gap-3 text-white/55 text-[10px] uppercase tracking-[0.18em] font-medium">
                          <span>{project.category}</span>
                          <span className="w-1 h-1 rounded-full bg-white/30" />
                          <span>{project.tech}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Contact Section.
          VISIBILITY FIX: same pattern as Projects — outer flex centring removed (it added
          25vh of dead space top + bottom on this 150vh section). Sticky parent kept on the
          inner; whileInView gating dropped so the form is always-rendered. */}
      <section
        ref={contactRef}
        id="contact"
        className="panel relative min-h-[150vh] z-60 bg-[#030303] overflow-hidden"
      >
        <div
          className="sticky top-0 h-screen w-full flex flex-col items-center justify-center overflow-hidden"
        >
          {/* PERF: blur-[150px] on an 800px orb is one of the heaviest single elements on
              the page. Reduced to blur-[80px] and shrunk slightly — still reads as a soft
              ambient glow, GPU cost roughly 1/3. */}
          <motion.div
            style={{
              opacity: useTransform(contactScrollProgress, [0, 0.5, 1], [0, 0.2, 0]),
              scale: useTransform(contactScrollProgress, [0, 1], [0.8, 1.2])
            }}
            className="absolute w-[640px] h-[640px] bg-orange-500/10 rounded-full blur-[80px] pointer-events-none"
          />

          <div className="relative z-10 w-full max-w-7xl mx-auto px-8 grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
            <motion.div
              style={{
                opacity: useTransform(contactScrollProgress, [0, 0.3], [0, 1]),
                x: useTransform(contactScrollProgress, [0, 0.3], [-50, 0])
              }}
            >
              <h2 className="text-6xl md:text-8xl font-display uppercase tracking-tighter leading-none mb-8">
                Initiate <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/20">Protocol</span>
              </h2>
              <div className="space-y-6">
                {[
                  { icon: Mail, label: 'Secure_Mail', value: 'aswinr2k6@gmail.com', href: 'mailto:aswinr2k6@gmail.com' },
                  { icon: Github, label: 'Source_Control', value: 'GitHub / Aswin R', href: 'https://github.com' },
                  { icon: Linkedin, label: 'Professional_Net', value: 'LinkedIn / Aswin R', href: 'https://linkedin.com' }
                ].map((item, i) => (
                  <motion.a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-6 group"
                  >
                    <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center group-hover:border-orange-500 group-hover:bg-orange-500 group-hover:text-black transition-all duration-500">
                      <item.icon size={18} />
                    </div>
                    <div>
                      <p className="text-[9px] font-mono uppercase tracking-widest text-white/30 group-hover:text-orange-500 transition-colors">{item.label}</p>
                      <p className="text-sm font-bold uppercase tracking-widest">{item.value}</p>
                    </div>
                  </motion.a>
                ))}
              </div>
            </motion.div>

            <motion.div
              style={{
                opacity: useTransform(contactScrollProgress, [0.2, 0.5], [0, 1]),
                x: useTransform(contactScrollProgress, [0.2, 0.5], [50, 0])
              }}
              className="glass-surface p-12 rounded-3xl border border-white/10 relative overflow-hidden"
            >
              <div className="space-y-8">
                <div className="grid grid-cols-2 gap-8">
                   <div className="space-y-2">
                     <label className="text-[10px] uppercase tracking-widest text-white/30 block">Name</label>
                     <input type="text" placeholder="John Doe" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-orange-500 outline-none transition-colors" />
                   </div>
                   <div className="space-y-2">
                     <label className="text-[10px] uppercase tracking-widest text-white/30 block">Email</label>
                     <input type="email" placeholder="john@example.com" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-orange-500 outline-none transition-colors" />
                   </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/30 block">Message</label>
                  <textarea placeholder="How can I help you?" rows={4} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-orange-500 outline-none transition-colors" />
                </div>
                <button className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-[0.3em] text-[10px] rounded-lg hover:bg-white transition-all duration-500 shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:shadow-white/20">
                  Send Message
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

    </div>
  );
}
