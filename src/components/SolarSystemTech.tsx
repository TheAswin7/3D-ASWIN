import { FC, useRef, useMemo, useState, useEffect, Suspense, forwardRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { 
  Float, 
  PerspectiveCamera, 
  Html, 
  OrbitControls, 
  Stars, 
  MeshDistortMaterial, 
  useTexture,
  Decal
} from '@react-three/drei';
import { Bloom, EffectComposer, Selection, Select, Noise, Vignette, DepthOfField } from '@react-three/postprocessing';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { cn } from '../lib/utils';
import { Terminal, Cpu, Layout, Database, Boxes, Code2, Disc, Eye, Zap, ChevronRight, X } from 'lucide-react';
import WarpIntro from './WarpIntro';

// Types
interface Tech {
  name: string;
  level: string;
  description: string;
  icon?: any;
}

interface PlanetData {
  id: string;
  name: string;
  category: string;
  orbitRadius: number;
  orbitSpeed: number;
  rotationSpeed: number;
  size: number;
  color: string;
  texture: string;
  techStack: Tech[];
  details: string;
  icon: any;
}

const TECH_DATA: PlanetData[] = [
  {
    id: 'frontend',
    name: 'Frontend',
    category: 'Interface Architecture',
    orbitRadius: 18,
    orbitSpeed: 0.15,
    rotationSpeed: 0.8,
    size: 2.2,
    color: '#ff6a00',
    texture: '/planets/planet_2.png',
    icon: Layout,
    techStack: [
      { name: 'React / Next.js', level: 'Expert', description: 'Building high-performance SSR and CSR applications.' },
      { name: 'TypeScript', level: 'Advanced', description: 'Type-safe scalable application development.' },
      { name: 'Tailwind CSS', level: 'Advanced', description: 'Rapid utility-first UI engineering.' },
      { name: 'Framer Motion', level: 'Advanced', description: 'Cinematic interactions and layout animations.' }
    ],
    details: 'Crafting responsive, high-fidelity user interfaces with a focus on motion design and performance.'
  },
  {
    id: 'backend',
    name: 'Backend',
    category: 'System Logic',
    orbitRadius: 26,
    orbitSpeed: 0.1,
    rotationSpeed: 0.5,
    size: 2.5,
    color: '#4cc9f0',
    texture: '/planets/planet_45.png',
    icon: Terminal,
    techStack: [
      { name: 'Node.js / Express', level: 'Advanced', description: 'Event-driven non-blocking microservices.' },
      { name: 'Python (FastAPI)', level: 'Advanced', description: 'Robust high-performance backend systems.' },
      { name: 'GraphQL / REST', level: 'Intermediate', description: 'Efficient API design and data orchestration.' }
    ],
    details: 'Engineering scalable server-side solutions and cloud-native microservices architecture.'
  },
  {
    id: 'database',
    name: 'Database',
    category: 'Data Persistence',
    orbitRadius: 34,
    orbitSpeed: 0.07,
    rotationSpeed: 0.3,
    size: 2.0,
    color: '#7209b7',
    texture: '/planets/planet_71.png',
    icon: Database,
    techStack: [
      { name: 'PostgreSQL', level: 'Advanced', description: 'Relational data modeling and optimization.' },
      { name: 'MongoDB', level: 'Intermediate', description: 'NoSQL document-based data management.' },
      { name: 'Redis', level: 'Intermediate', description: 'High-speed caching and real-time state.' }
    ],
    details: 'Managing complex data structures and ensuring high-availability data solutions.'
  },
  {
    id: 'visuals',
    name: '3D & WebGL',
    category: 'Creative Compute',
    orbitRadius: 42,
    orbitSpeed: 0.05,
    rotationSpeed: 1.2,
    size: 1.8,
    color: '#8e9aaf',
    texture: '/planets/planet_187.png',
    icon: Boxes,
    techStack: [
      { name: 'Three.js / R3F', level: 'Advanced', description: 'Declarative 3D scene management.' },
      { name: 'Shaders (GLSL)', level: 'Intermediate', description: 'Custom GPU-accelerated visual effects.' },
      { name: 'GSAP Animations', level: 'Advanced', description: 'Precise timeline-based motion control.' }
    ],
    details: 'Pushing the boundaries of the web with immersive 3D experiences and technical art.'
  },
  {
    id: 'devops',
    name: 'DevOps',
    category: 'Infrastructure',
    orbitRadius: 50,
    orbitSpeed: 0.03,
    rotationSpeed: 0.4,
    size: 2.0,
    color: '#1a75ff',
    texture: '/planets/planet_290.png',
    icon: Cpu,
    techStack: [
      { name: 'Docker', level: 'Intermediate', description: 'Containerization for consistent deployment.' },
      { name: 'Vercel / Netlify', level: 'Expert', description: 'Global edge network delivery.' },
      { name: 'CI/CD Pipelines', level: 'Advanced', description: 'Automated testing and deployment workflows.' }
    ],
    details: 'Automating deployment pipelines and managing global cloud infrastructure.'
  },
  {
    id: 'cv',
    name: 'Vision',
    category: 'Computer Vision',
    orbitRadius: 58,
    orbitSpeed: 0.02,
    rotationSpeed: 0.6,
    size: 2.3,
    color: '#f72585',
    texture: '/planets/planet_292.png',
    icon: Eye,
    techStack: [
      { name: 'OpenCV', level: 'Expert', description: 'Real-time image processing and feature extraction.' },
      { name: 'MediaPipe', level: 'Advanced', description: 'Hand and body pose tracking at scale.' },
      { name: 'YOLO Detection', level: 'Advanced', description: 'State-of-the-art object detection systems.' }
    ],
    details: 'Developing intelligent systems that see and interpret the physical world through code.'
  }
];

// Components
const Sun: FC<{ onSelect: () => void; isAnySelected: boolean }> = ({ onSelect, isAnySelected }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.005;
      meshRef.current.position.y = Math.sin(t) * 0.2;
    }
    if (glowRef.current) {
      glowRef.current.rotation.z -= 0.01;
      glowRef.current.scale.setScalar(1.1 + Math.sin(t * 2) * 0.05);
    }
  });

  return (
    <group onClick={() => onSelect()}>
      {/* Sun Core */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[12, 64, 64]} />
        <meshStandardMaterial 
          emissive="#ffbb00" 
          emissiveIntensity={isAnySelected ? 0.3 : 3.5} 
          color="#ff8800"
          roughness={0}
        />
      </mesh>
      
      {/* Outer Glow Ring */}
      <mesh ref={glowRef} rotation={[Math.PI / 2.5, 0, 0]}>
        <torusGeometry args={[15, 0.05, 16, 100]} />
        <meshBasicMaterial color="#ffaa00" transparent opacity={0.5} />
      </mesh>

      {/* Sun glow layer */}
      <mesh scale={1.2}>
        <sphereGeometry args={[12, 64, 64]} />
        <meshBasicMaterial color="#ffaa00" transparent opacity={0.12} />
      </mesh>

      {!isAnySelected && (
        <Html center position={[0, 0, 15]} style={{ pointerEvents: 'none' }}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center text-center whitespace-nowrap"
          >
            <div className="w-20 h-[2px] bg-orange-500/50 mb-4 animate-pulse" />
            <span className="text-3xl font-orbitron font-black text-white drop-shadow-[0_0_20px_rgba(255,187,0,1)] uppercase tracking-tight">
              CORE STACK
            </span>
            <span className="text-[11px] font-orbitron font-bold text-orange-500 tracking-[0.8em] uppercase mt-2">
              VISION ENGINEERING
            </span>
            <div className="w-20 h-[2px] bg-orange-500/50 mt-4 animate-pulse" />
          </motion.div>
        </Html>
      )}
    </group>
  );
};

const Planet3D: FC<{ 
  data: PlanetData; 
  isActive: boolean;
  onSelect: (data: PlanetData) => void;
}> = ({ data, isActive, onSelect }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  
  // Create a random starting angle
  const angleStart = useMemo(() => Math.random() * Math.PI * 2, []);
  
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current && !isActive) {
      // Planet Orbit
      const currentAngle = angleStart + t * data.orbitSpeed;
      groupRef.current.position.x = Math.cos(currentAngle) * data.orbitRadius;
      groupRef.current.position.z = Math.sin(currentAngle) * data.orbitRadius;
    }
    
    if (meshRef.current) {
      // Self Rotation
      meshRef.current.rotation.y += data.rotationSpeed * 0.01;
      
      // Floating effect
      if (hovered || isActive) {
        meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, Math.sin(t * 2) * 0.3, 0.1);
      } else {
        meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, 0, 0.1);
      }
    }
  });

  const texture = useTexture(data.texture);

  return (
    <group ref={groupRef}>
      {/* Selected/Hovered Highlight */}
      {(hovered || isActive) && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[data.size + 0.5, data.size + 0.6, 64]} />
          <meshBasicMaterial color={data.color} transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}

      <mesh 
        ref={meshRef} 
        onClick={(e) => {
          e.stopPropagation();
          onSelect(data);
        }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        castShadow
      >
        <sphereGeometry args={[data.size, 64, 64]} />
        <meshStandardMaterial 
          map={texture}
          metalness={0.4}
          roughness={0.6}
          emissive={data.color}
          emissiveIntensity={hovered || isActive ? 0.3 : 0.05}
        />
        
        {/* Label on top of planet */}
        <Html position={[0, data.size + 1.2, 0]} center style={{ pointerEvents: 'none' }}>
          <AnimatePresence>
            {(hovered || isActive) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="flex flex-col items-center gap-1"
              >
                <div className="px-3 py-1 bg-black/80 backdrop-blur-md border border-white/20 rounded-full whitespace-nowrap">
                  <span className="text-[10px] font-orbitron font-black uppercase tracking-[0.2em] text-white">
                    {data.name}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Html>
      </mesh>
    </group>
  );
};

const OrbitRing: FC<{ radius: number; color: string; active?: boolean }> = ({ radius, color, active }) => {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius - 0.05, radius + 0.05, 128]} />
      <meshBasicMaterial 
        color={color} 
        transparent 
        opacity={active ? 0.4 : 0.05} 
        side={THREE.DoubleSide} 
      />
    </mesh>
  );
};

const Asteroids: FC = () => {
  const count = 400;
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const radius = 20 + Math.random() * 80;
        pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        pos[i * 3 + 2] = radius * Math.cos(phi);
    }
    return pos;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial 
        size={0.15} 
        color="#ffffff" 
        transparent 
        opacity={0.4} 
        sizeAttenuation 
      />
    </points>
  );
};

const TechStackOverlay: FC<{ 
  activePlanet: PlanetData | null; 
  onClose: () => void; 
}> = ({ activePlanet, onClose }) => {
  if (!activePlanet) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 50 }}
      className="fixed inset-x-4 top-24 bottom-24 md:left-auto md:right-8 md:w-full max-w-md z-[100] preserve-3d"
    >
      <div className="h-full glass-surface border-white/10 rounded-3xl overflow-hidden flex flex-col shadow-2xl relative">
        {/* Glow corner */}
        <div 
          className="absolute top-0 right-0 w-32 h-32 blur-[80px] opacity-30" 
          style={{ backgroundColor: activePlanet.color }} 
        />

        <div className="p-8 flex flex-col gap-6 relative z-10 h-full overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center border border-white/20"
                style={{ backgroundColor: `${activePlanet.color}20` }}
              >
                <activePlanet.icon className="text-white" size={24} style={{ color: activePlanet.color }} />
              </div>
              <div>
                <h4 className="text-[10px] font-orbitron font-bold uppercase tracking-[0.4em] opacity-40">
                  {activePlanet.category}
                </h4>
                <h3 className="text-2xl font-orbitron font-black uppercase tracking-tight text-white">
                  {activePlanet.name}
                </h3>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors"
            >
              <X size={20} className="opacity-60" />
            </button>
          </div>

          <p className="text-xs font-orbitron text-white/50 uppercase tracking-widest leading-relaxed">
            {activePlanet.details}
          </p>

          <div className="space-y-4 pt-4">
            <h5 className="text-[10px] font-orbitron font-black uppercase tracking-[0.2em] text-white/30 border-b border-white/10 pb-2">
              Technology Stack
            </h5>
            
            <div className="grid gap-3">
              {activePlanet.techStack.map((tech, i) => (
                <motion.div
                  key={tech.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/20 transition-all group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-orbitron font-black uppercase tracking-tight text-white group-hover:text-orange-500 transition-colors">
                      {tech.name}
                    </span>
                    <span className="text-[9px] font-orbitron font-bold uppercase py-0.5 px-2 rounded-full border border-orange-500/30 text-orange-500">
                      {tech.level}
                    </span>
                  </div>
                  <p className="text-[10px] font-orbitron text-white/40 uppercase tracking-wider leading-relaxed">
                    {tech.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
          
          <div className="mt-auto pt-6">
            <div className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md">
              <div className="flex flex-col gap-1">
                <span className="text-[8px] font-orbitron font-black uppercase text-white/30 tracking-widest">Signal_Status</span>
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className={`w-1 h-3 rounded-full ${i <= 3 ? 'bg-orange-500' : 'bg-white/10'}`} />
                    ))}
                  </div>
                  <span className="text-[10px] font-orbitron font-bold text-orange-500 uppercase tracking-tighter">LINKED_STABLE</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[8px] font-orbitron font-black uppercase text-white/30 tracking-widest">Version</span>
                <p className="text-[10px] font-orbitron font-bold text-white tracking-widest">v2.0.4</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Camera Controller for Zoom & Pan
const CameraController: FC<{ activePlanet: PlanetData | null }> = ({ activePlanet }) => {
  const targetPos = useRef(new THREE.Vector3(0, 80, 140));
  const targetLook = useRef(new THREE.Vector3(0, 0, 0));
  const isResetting = useRef(false);

  useFrame((state) => {
    if (activePlanet) {
      isResetting.current = true;
      const angle = state.clock.getElapsedTime() * activePlanet.orbitSpeed;
      const x = Math.cos(angle) * activePlanet.orbitRadius;
      const z = Math.sin(angle) * activePlanet.orbitRadius;
      
      targetPos.current.set(x * 1.6, 25, z * 1.6);
      targetLook.current.set(x, 0, z);
      
      state.camera.position.lerp(targetPos.current, 0.08);
      state.camera.lookAt(targetLook.current);
    } else if (isResetting.current) {
      const defaultPos = new THREE.Vector3(0, 80, 140);
      state.camera.position.lerp(defaultPos, 0.05);
      state.camera.lookAt(0, 0, 0);
      
      if (state.camera.position.distanceTo(defaultPos) < 0.1) {
        isResetting.current = false;
      }
    }
  });

  return null;
};

const SolarSystemTech = forwardRef<HTMLElement>((_, ref) => {
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetData | null>(null);
  const internalRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: internalRef,
    offset: ["start start", "end end"]
  });

  // Simplified visibility for stability
  const canvasOpacity = 1;
  const canvasScale = 1;
  
  return (
    <section 
      ref={(node) => {
        if (node) {
          internalRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) (ref as any).current = node;
        }
      }}
      id="tech" 
      className="panel relative w-full h-[500vh] bg-[#030303] z-30 shadow-2xl"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Cinematic Backdrop Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black pointer-events-none z-0" />

        {/* Hyperspace warp intro (plays once when section enters) */}
        <WarpIntro />
        
        {/* Fixed Header Content */}
        <div className="absolute top-12 left-12 z-50 pointer-events-none">
          <motion.div
             initial={{ opacity: 0, x: -50 }}
             whileInView={{ opacity: 1, x: 0 }}
             transition={{ duration: 1 }}
          >
              <h2 className="text-4xl md:text-7xl font-orbitron font-black uppercase tracking-tighter text-white">
                  ENGINEERING <span className="text-orange-500">NEBULA</span>
              </h2>
              <div className="flex items-center gap-6 mt-6">
                  <div className="h-[1px] w-16 bg-orange-500 shadow-[0_0_10px_#f97316]" />
                  <div className="flex flex-col">
                    <span className="text-[11px] font-orbitron font-bold uppercase tracking-[0.5em] text-orange-500">
                        System // Core_Tech_Stack
                    </span>
                    <span className="text-[8px] font-mono text-white/40 uppercase tracking-[0.2em] mt-1">
                      Status: Fully_Operational // Sync: Stable
                    </span>
                  </div>
              </div>
          </motion.div>
        </div>

        <motion.div 
          style={{ opacity: canvasOpacity }}
          className="absolute inset-0 z-10"
        >
          <Canvas 
            shadows 
            dpr={[1, 1.5]}
            gl={{ antialias: false, powerPreference: "high-performance" }}
            className="w-full h-full"
            camera={{ position: [0, 80, 140], fov: 45 }}
          >
            <color attach="background" args={['#030303']} />
            <Suspense fallback={null}>
              <Stars radius={150} depth={60} count={3000} factor={4} saturation={0} fade speed={1} />
              <ambientLight intensity={0.5} />
              <pointLight position={[0, 0, 0]} intensity={5} color="#ffbb00" decay={0.5} />
              <spotLight 
                  position={[50, 100, 50]} 
                  angle={0.2} 
                  penumbra={1} 
                  intensity={2} 
                  castShadow 
              />

              <Sun onSelect={() => setSelectedPlanet(null)} isAnySelected={!!selectedPlanet} />
              
              <CameraController activePlanet={selectedPlanet} />
              
              {TECH_DATA.map((planet) => (
                <group key={planet.id}>
                  <OrbitRing 
                     radius={planet.orbitRadius} 
                     color={planet.color} 
                     active={selectedPlanet?.id === planet.id} 
                  />
                  <Suspense fallback={null}>
                    <Planet3D 
                      data={planet} 
                      isActive={selectedPlanet?.id === planet.id}
                      onSelect={(data) => setSelectedPlanet(data)}
                    />
                  </Suspense>
                </group>
              ))}

              <Asteroids />

              <OrbitControls
                  enabled={!selectedPlanet}
                  enablePan={false}
                  enableZoom={false}
                  maxPolarAngle={Math.PI / 1.8}
                  minPolarAngle={Math.PI / 6}
                  makeDefault
              />

              {/* CRASH FIX: EffectComposer was placed OUTSIDE <Suspense> with `multisampling={8}`
                  and an invalid `disableNormalPass` prop. Once the composer mounted before the
                  scene's render targets were ready, postprocessing called addPass() against a
                  null normal-pass and threw "Cannot read properties of null (reading 'alpha')".
                  Moving it inside Suspense, dropping the typo, and using multisampling={0}
                  (the original value) restores rendering. Visuals unchanged. */}
              <EffectComposer multisampling={0} enableNormalPass={false}>
                <Bloom
                  intensity={1.0}
                  luminanceThreshold={0.2}
                  luminanceSmoothing={0.9}
                  height={300}
                />
                <Noise opacity={0.02} />
                <Vignette eskil={false} offset={0.1} darkness={0.8} />
              </EffectComposer>
            </Suspense>
          </Canvas>
        </motion.div>

        {/* Legend / Key Overlay */}
        <div className="absolute bottom-16 left-12 z-50 hidden lg:flex items-center gap-10">
          {TECH_DATA.map((p) => (
             <div key={p.id} className="flex flex-col gap-2 group cursor-pointer" onClick={() => setSelectedPlanet(p)}>
                <div className="flex items-center gap-3">
                  <div 
                    className={cn(
                        "w-2 h-2 rounded-full transition-all duration-500",
                        selectedPlanet?.id === p.id ? "scale-150 shadow-[0_0_15px_rgba(255,255,255,1)]" : "scale-100 opacity-40 group-hover:opacity-100"
                    )}
                    style={{ backgroundColor: p.color }}
                  />
                  <span className={cn(
                      "text-[9px] font-orbitron font-black uppercase tracking-[0.3em] transition-all",
                      selectedPlanet?.id === p.id ? "text-white" : "text-white/20 group-hover:text-white/60"
                  )}>
                    {p.name}
                  </span>
                </div>
                {selectedPlanet?.id === p.id && (
                  <motion.div 
                    layoutId="active-indicator"
                    className="h-[1px] w-full bg-white/20"
                  />
                )}
             </div>
          ))}
        </div>

        {/* Interaction Hint */}
        <div className="absolute bottom-12 right-12 z-50 pointer-events-none">
          <motion.div 
              initial={{ y: 0 }}
              animate={{ y: -5 }}
              transition={{ duration: 1, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
              className="flex flex-col items-end gap-2"
          >
              <span className="text-[9px] font-orbitron font-black uppercase tracking-[0.3em] text-white/20">
                  Drag to explore • Click to select
              </span>
              <div className="w-16 h-[1px] bg-white/10" />
          </motion.div>
        </div>

        {/* Tech Details Overlay */}
        <AnimatePresence mode="wait">
          {selectedPlanet && (
            <TechStackOverlay 
              activePlanet={selectedPlanet} 
              onClose={() => setSelectedPlanet(null)} 
            />
          )}
        </AnimatePresence>

        <div className="lg:hidden absolute bottom-0 left-0 right-0 p-8 z-50 flex justify-center bg-gradient-to-t from-black to-transparent">
           <select 
              className="w-full max-w-xs bg-black/80 text-white border border-white/20 rounded-xl px-4 py-3 font-orbitron text-[10px] uppercase tracking-widest"
              onChange={(e) => {
                  const found = TECH_DATA.find(t => t.id === e.target.value);
                  if (found) setSelectedPlanet(found);
              }}
              value={selectedPlanet?.id || ''}
           >
              <option value="" disabled>Select Sector</option>
              {TECH_DATA.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
              ))}
           </select>
        </div>
      </div>
    </section>
  );
});

export default SolarSystemTech;
