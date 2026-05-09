import { motion } from "framer-motion";

interface Project {
  title: string;
  category: string;
  tech: string;
  id: string;
  image: string;
}

interface Props {
  projects: Project[];
}

export default function ProjectsMobile({ projects }: Props) {
  return (
    <div className="w-full max-w-md mx-auto px-6 flex flex-col gap-6 pb-20">
      {projects.map((project, i) => (
        <motion.div
          key={project.id}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.7, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="relative aspect-[4/3] glass-surface rounded-2xl border border-white/10 overflow-hidden shadow-xl"
        >
          <img
            src={project.image}
            alt={project.title}
            className="absolute inset-0 w-full h-full object-cover grayscale brightness-75"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent p-6 flex flex-col justify-end gap-2 z-10">
            <span className="text-[10px] font-mono text-orange-500 uppercase tracking-[0.4em] font-black">
              PROJ_{project.id}
            </span>
            <h3 className="text-xl font-bold uppercase tracking-widest">{project.title}</h3>
            <div className="flex items-center gap-3 text-white/50 text-[10px] uppercase tracking-widest font-medium">
              <span>{project.category}</span>
              <div className="w-1 h-1 rounded-full bg-white/20" />
              <span>{project.tech}</span>
            </div>
          </div>
          <div className="absolute inset-0 border border-white/10 rounded-2xl pointer-events-none" />
        </motion.div>
      ))}
    </div>
  );
}
