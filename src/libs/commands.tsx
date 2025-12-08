type CommandOutput = string | string[] | React.ReactNode;

export interface Command {
  description: string;
  usage?: string;
  execute: (args: string[], context: FileSystemContext) => CommandOutput;
}

export interface FileSystemContext {
  currentDir: string;
  setCurrentDir: (dir: string) => void;
  fileSystem: FileSystem;
  setFileSystem: (fs: FileSystem | ((prev: FileSystem) => FileSystem)) => void;
  isRoot: boolean;
  setIsRoot: (root: boolean) => void;
}

interface FileNode {
  type: 'file' | 'dir';
  content?: string;
}

export interface FileSystem {
  [path: string]: FileNode;
}

// Système de fichiers virtuel initial
export const initFileSystem: FileSystem = {
  '/': { type: 'dir' },
  '/home': { type: 'dir' },
  '/home/user': { type: 'dir' },
  '/home/user/documents': { type: 'dir' },
  '/home/user/documents/readme.txt': { type: 'file', content: 'Bienvenue dans le terminal !' },
  '/home/user/projects': { type: 'dir' },
  '/home/user/projects/web-app': { type: 'dir' },
  '/home/user/projects/web-app/package.json': { type: 'file', content: '{"name": "web-app", "version": "1.0.0"}' },
  '/etc': { type: 'dir' },
  '/etc/config.conf': { type: 'file', content: 'Configuration système' },
  '/root': { type: 'dir' },
  '/root/.secret': { type: 'file', content: 'Fichier protégé - accès root uniquement' }
};

// Utilitaires de gestion des chemins
const normalizePath = (path: string, currentDir: string): string => {
  if (path.startsWith('/')) return path;
  const parts = currentDir.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);
  
  for (const part of pathParts) {
    if (part === '..') parts.pop();
    else if (part !== '.') parts.push(part);
  }
  
  return '/' + parts.join('/');
};

const pathExists = (path: string, fs: FileSystem): boolean => path in fs;

const isDirectory = (path: string, fs: FileSystem): boolean => 
  fs[path]?.type === 'dir';

const isWritable = (path: string, isRoot: boolean): boolean => {
  if (isRoot) return true;
  return !path.startsWith('/etc') && !path.startsWith('/root');
};

const getParentDir = (path: string): string => {
  const parts = path.split('/').filter(Boolean);
  parts.pop();
  return '/' + parts.join('/');
};

const listDir = (path: string, fs: FileSystem): string[] => {
  const normalized = path.endsWith('/') ? path.slice(0, -1) : path;
  const prefix = normalized === '/' ? '/' : normalized + '/';
  
  return Object.keys(fs)
    .filter(p => p.startsWith(prefix) && p !== normalized)
    .map(p => p.slice(prefix.length))
    .filter(p => !p.includes('/'))
    .sort();
};

export const commands: Record<string, Command> = {
  help: {
    description: "Affiche la liste des commandes disponibles",
    execute: () => (
      <div className="space-y-2">
        <div className="text-cyan-400 font-bold mb-3">📚 Commandes disponibles :</div>
        {Object.entries(commands).map(([cmd, info]) => (
          <div key={cmd} className="ml-4 hover:bg-gray-800 p-1 rounded transition-colors">
            <span className="text-yellow-400 font-semibold">{cmd}</span>
            {info.usage && <span className="text-gray-500"> {info.usage}</span>}
            <div className="text-gray-400 text-sm ml-2">↳ {info.description}</div>
          </div>
        ))}
      </div>
    )
  },
  
  pwd: {
    description: "Affiche le répertoire courant",
    execute: (_, { currentDir }) => (
      <div className="text-cyan-400">📂 {currentDir}</div>
    )
  },
  
  mkdir: {
    description: "Crée un nouveau répertoire",
    usage: "<nom_dossier>",
    execute: (args, { currentDir, fileSystem, setFileSystem, isRoot }) => {
      if (args.length === 0) return "Usage: mkdir <nom_dossier>";
      
      const newPath = normalizePath(args[0], currentDir);
      
      if (pathExists(newPath, fileSystem)) {
        return `❌ mkdir: impossible de créer le répertoire '${args[0]}': Le fichier existe`;
      }
      
      const parentDir = getParentDir(newPath);
      if (!pathExists(parentDir, fileSystem)) {
        return `❌ mkdir: impossible de créer le répertoire '${args[0]}': Aucun fichier ou dossier de ce type`;
      }
      
      if (!isWritable(newPath, isRoot)) {
        return `❌ mkdir: impossible de créer le répertoire '${args[0]}': Permission non accordée`;
      }
      
      setFileSystem({ ...fileSystem, [newPath]: { type: 'dir' } });
      return `✓ Répertoire '${args[0]}' créé`;
    }
  },
  
  touch: {
    description: "Crée un nouveau fichier vide",
    usage: "<nom_fichier>",
    execute: (args, { currentDir, fileSystem, setFileSystem, isRoot }) => {
      if (args.length === 0) return "Usage: touch <nom_fichier>";
      
      const filePath = normalizePath(args[0], currentDir);
      
      if (pathExists(filePath, fileSystem)) {
        return `✓ Horodatage mis à jour pour '${args[0]}'`;
      }
      
      const parentDir = getParentDir(filePath);
      if (!pathExists(parentDir, fileSystem)) {
        return `❌ touch: impossible de créer '${args[0]}': Aucun fichier ou dossier de ce type`;
      }
      
      if (!isWritable(filePath, isRoot)) {
        return `❌ touch: impossible de créer '${args[0]}': Permission non accordée`;
      }
      
      setFileSystem({ ...fileSystem, [filePath]: { type: 'file', content: '' } });
      return `✓ Fichier '${args[0]}' créé`;
    }
  },
  
  rm: {
    description: "Supprime un fichier ou dossier",
    usage: "[-r] <fichier/dossier>",
    execute: (args, { currentDir, fileSystem, setFileSystem, isRoot }) => {
      if (args.length === 0) return "Usage: rm [-r] <fichier/dossier>";
      
      const isRecursive = args[0] === '-r';
      const target = isRecursive ? args[1] : args[0];
      
      if (!target) return "Usage: rm [-r] <fichier/dossier>";
      
      const targetPath = normalizePath(target, currentDir);
      
      if (!pathExists(targetPath, fileSystem)) {
        return `❌ rm: impossible de supprimer '${target}': Aucun fichier ou dossier de ce type`;
      }
      
      if (!isWritable(targetPath, isRoot)) {
        return `❌ rm: impossible de supprimer '${target}': Permission non accordée`;
      }
      
      if (isDirectory(targetPath, fileSystem) && !isRecursive) {
        return `❌ rm: impossible de supprimer '${target}': est un dossier (utilisez -r)`;
      }
      
      const newFs = { ...fileSystem };
      
      if (isRecursive) {
        Object.keys(newFs).forEach(path => {
          if (path === targetPath || path.startsWith(targetPath + '/')) {
            delete newFs[path];
          }
        });
      } else {
        delete newFs[targetPath];
      }
      
      setFileSystem(newFs);
      return `✓ '${target}' supprimé`;
    }
  },
  
  mv: {
    description: "Déplace ou renomme un fichier/dossier",
    usage: "<source> <destination>",
    execute: (args, { currentDir, fileSystem, setFileSystem, isRoot }) => {
      if (args.length < 2) return "Usage: mv <source> <destination>";
      
      const sourcePath = normalizePath(args[0], currentDir);
      const destPath = normalizePath(args[1], currentDir);
      
      if (!pathExists(sourcePath, fileSystem)) {
        return `❌ mv: impossible de déplacer '${args[0]}': Aucun fichier ou dossier de ce type`;
      }
      
      if (!isWritable(sourcePath, isRoot) || !isWritable(destPath, isRoot)) {
        return `❌ mv: Permission non accordée`;
      }
      
      const newFs = { ...fileSystem };
      
      // Déplacer le fichier/dossier et ses enfants
      Object.keys(newFs).forEach(path => {
        if (path === sourcePath || path.startsWith(sourcePath + '/')) {
          const newPath = path.replace(sourcePath, destPath);
          newFs[newPath] = newFs[path];
          delete newFs[path];
        }
      });
      
      setFileSystem(newFs);
      return `✓ '${args[0]}' → '${args[1]}'`;
    }
  },
  
  cp: {
    description: "Copie un fichier",
    usage: "<source> <destination>",
    execute: (args, { currentDir, fileSystem, setFileSystem, isRoot }) => {
      if (args.length < 2) return "Usage: cp <source> <destination>";
      
      const sourcePath = normalizePath(args[0], currentDir);
      const destPath = normalizePath(args[1], currentDir);
      
      if (!pathExists(sourcePath, fileSystem)) {
        return `❌ cp: impossible de copier '${args[0]}': Aucun fichier ou dossier de ce type`;
      }
      
      if (isDirectory(sourcePath, fileSystem)) {
        return `❌ cp: '${args[0]}' est un dossier (utilisez cp -r)`;
      }
      
      if (!isWritable(destPath, isRoot)) {
        return `❌ cp: Permission non accordée`;
      }
      
      setFileSystem({ 
        ...fileSystem, 
        [destPath]: { ...fileSystem[sourcePath] } 
      });
      return `✓ '${args[0]}' copié vers '${args[1]}'`;
    }
  },
  
  sudo: {
    description: "Exécute une commande en tant que root",
    usage: "<commande> [args...]",
    execute: (args, context) => {
      if (args.length === 0) return "Usage: sudo <commande> [args...]";
      
      const cmd = args[0];
      const cmdArgs = args.slice(1);
      
      if (!commands[cmd]) {
        return `❌ sudo: ${cmd}: commande introuvable`;
      }
      
      if (context.isRoot) {
        return "Vous êtes déjà root";
      }
      
      // Exécuter la commande en mode root
      const rootContext = { ...context, isRoot: true };
      const result = commands[cmd].execute(cmdArgs, rootContext);
      
      return (
        <div>
          <div className="text-yellow-400">🔐 [sudo] exécution avec privilèges root</div>
          {result}
        </div>
      );
    }
  },
  
  su: {
    description: "Bascule en mode root (mot de passe: root)",
    usage: "[utilisateur]",
    execute: (args, { isRoot, setIsRoot }) => {
      const user = args[0] || 'root';
      
      if (user === 'root') {
        if (isRoot) return "Vous êtes déjà root";
        
        // Simulation de saisie de mot de passe
        setIsRoot(true);
        return (
          <div className="space-y-1">
            <div className="text-yellow-400">🔐 Passage en mode root</div>
            <div className="text-green-400">✓ Authentification réussie</div>
            <div className="text-gray-400">Tapez &apos;exit&apos; pour revenir en mode utilisateur</div>
          </div>
        );
      }
      
      return `❌ su: utilisateur '${user}' inexistant`;
    }
  },
  
  exit: {
    description: "Quitte le mode root ou le terminal",
    execute: (_, { isRoot, setIsRoot }) => {
      if (isRoot) {
        setIsRoot(false);
        return (
          <div className="text-cyan-400">
            🔓 Retour en mode utilisateur normal
          </div>
        );
      }
      return <div className="text-gray-400">Utilisez Ctrl+W pour fermer l&apos;onglet</div>;
    }
  },
  
  cd: {
    description: "Change de répertoire",
    usage: "<chemin>",
    execute: (args, { currentDir, setCurrentDir, fileSystem }) => {
      if (args.length === 0) {
        setCurrentDir('/home/user');
        return "→ /home/user";
      }
      
      const targetPath = normalizePath(args[0], currentDir);
      
      if (!pathExists(targetPath, fileSystem)) {
        return `❌ cd: ${args[0]}: Aucun fichier ou dossier de ce type`;
      }
      
      if (!isDirectory(targetPath, fileSystem)) {
        return `❌ cd: ${args[0]}: N'est pas un répertoire`;
      }
      
      setCurrentDir(targetPath);
      return `→ ${targetPath}`;
    }
  },
  
  ls: {
    description: "Liste le contenu du répertoire",
    usage: "[chemin]",
    execute: (args, { currentDir, fileSystem }) => {
      const targetPath = args.length > 0 
        ? normalizePath(args[0], currentDir) 
        : currentDir;
      
      if (!pathExists(targetPath, fileSystem)) {
        return `❌ ls: impossible d'accéder à '${args[0]}': Aucun fichier ou dossier de ce type`;
      }
      
      if (!isDirectory(targetPath, fileSystem)) {
        return args[0] || targetPath;
      }
      
      const items = listDir(targetPath, fileSystem);
      
      if (items.length === 0) return <div className="text-gray-500">Dossier vide</div>;
      
      return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {items.map(item => {
            const fullPath = `${targetPath === '/' ? '' : targetPath}/${item}`;
            const isDir = isDirectory(fullPath, fileSystem);
            return (
              <div key={item} className={isDir ? "text-cyan-400" : "text-gray-300"}>
                {isDir ? '📁' : '📄'} {item}
              </div>
            );
          })}
        </div>
      );
    }
  },
  
  cat: {
    description: "Affiche le contenu d'un fichier",
    usage: "<fichier>",
    execute: (args, { currentDir, fileSystem }) => {
      if (args.length === 0) return "Usage: cat <fichier>";
      
      const filePath = normalizePath(args[0], currentDir);
      
      if (!pathExists(filePath, fileSystem)) {
        return `❌ cat: ${args[0]}: Aucun fichier ou dossier de ce type`;
      }
      
      if (isDirectory(filePath, fileSystem)) {
        return `❌ cat: ${args[0]}: Est un dossier`;
      }
      
      return (
        <div className="text-gray-300 whitespace-pre-wrap">
          {fileSystem[filePath].content || ''}
        </div>
      );
    }
  },
  
  tree: {
    description: "Affiche l'arborescence des fichiers",
    usage: "[chemin]",
    execute: (args, { currentDir, fileSystem }) => {
      const targetPath = args.length > 0 
        ? normalizePath(args[0], currentDir) 
        : currentDir;
      
      if (!pathExists(targetPath, fileSystem)) {
        return `❌ tree: ${args[0]}: Aucun fichier ou dossier de ce type`;
      }
      
      const buildTree = (path: string, prefix = ''): string[] => {
        const items = listDir(path, fileSystem);
        const lines: string[] = [];
        
        items.forEach((item, idx) => {
          const isLast = idx === items.length - 1;
          const fullPath = `${path === '/' ? '' : path}/${item}`;
          const isDir = isDirectory(fullPath, fileSystem);
          const connector = isLast ? '└── ' : '├── ';
          const icon = isDir ? '📁' : '📄';
          
          lines.push(`${prefix}${connector}${icon} ${item}`);
          
          if (isDir) {
            const newPrefix = prefix + (isLast ? '    ' : '│   ');
            lines.push(...buildTree(fullPath, newPrefix));
          }
        });
        
        return lines;
      };
      
      return (
        <div className="text-cyan-400 font-mono text-sm whitespace-pre">
          {`📂 ${targetPath}\n${buildTree(targetPath).join('\n')}`}
        </div>
      );
    }
  },
  
  about: {
    description: "Informations sur ce terminal",
    execute: () => (
      <div className="space-y-2 p-3 bg-gray-800 rounded border-l-4 border-cyan-400">
        <div className="text-cyan-400 text-lg">🖥️  Terminal Web Interactif</div>
        <div className="text-gray-300">Version 2.0.0</div>
        <div className="text-gray-400">Construit avec React + Next.js 15</div>
        <div className="mt-2 text-green-400">✨ Système de fichiers virtuel complet</div>
      </div>
    )
  },
  
  echo: {
    description: "Affiche le texte fourni",
    usage: "<texte>",
    execute: (args) => args.length > 0 ? args.join(" ") : "Usage: echo <texte>"
  },
  
  date: {
    description: "Affiche la date et l'heure actuelles",
    execute: () => {
      const now = new Date();
      return (
        <div className="space-y-1">
          <div className="text-cyan-400">
            📅 {now.toLocaleString('fr-FR', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </div>
          <div className="text-gray-400">
            🕐 {now.toLocaleTimeString('fr-FR')}
          </div>
        </div>
      );
    }
  },
  
  whoami: {
    description: "Affiche des informations utilisateur",
    execute: (_, { isRoot }) => (
      <div className="space-y-1 p-3 bg-gray-800 rounded">
        <div className="text-green-400">
          👤 Utilisateur : <span className={isRoot ? "text-red-400" : "text-white"}>
            {isRoot ? "root" : "Visiteur"}
          </span>
        </div>
        <div className="text-gray-400">💻 Système : Web Terminal v2.0</div>
        <div className="text-gray-400">🌐 Navigateur : {navigator.userAgent.split(' ').slice(-2).join(' ')}</div>
        <div className="text-gray-400">📍 Plateforme : {navigator.platform}</div>
        {isRoot && <div className="text-red-400 mt-2">⚠️  Mode root activé</div>}
      </div>
    )
  },
  
  projects: {
    description: "Liste mes projets",
    execute: () => (
      <div className="space-y-3">
        <div className="text-cyan-400 font-bold text-lg">🚀 Mes Projets :</div>
        <div className="ml-4 space-y-3">
          {[
            { name: "Portfolio Interactif", desc: "Site personnel avec animations 3D", tech: "React, Three.js" },
            { name: "Terminal Simulator", desc: "Terminal web avec commandes personnalisées", tech: "Next.js, TypeScript" },
            { name: "Dashboard Analytics", desc: "Tableau de bord temps réel", tech: "React, Chart.js" },
            { name: "API Manager", desc: "Gestionnaire d'API REST", tech: "Node.js, Express" }
          ].map((project, i) => (
            <div key={i} className="p-3 bg-gray-800 rounded hover:bg-gray-700 transition-colors">
              <div className="text-yellow-400 font-semibold">→ {project.name}</div>
              <div className="text-gray-400 text-sm ml-4 mt-1">{project.desc}</div>
              <div className="text-gray-500 text-xs ml-4 mt-1">
                <span className="text-purple-400">Tech:</span> {project.tech}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  },
  
  skills: {
    description: "Affiche mes compétences techniques",
    execute: () => (
      <div className="space-y-3">
        <div className="text-cyan-400 font-bold text-lg">💻 Compétences Techniques :</div>
        <div className="ml-4 space-y-2">
          {[
            { cat: "Frontend", skills: "React, Next.js, TypeScript, Tailwind CSS", color: "green" },
            { cat: "Backend", skills: "Node.js, Express, Python, Django", color: "blue" },
            { cat: "Outils", skills: "Git, Docker, VS Code, Figma", color: "purple" },
            { cat: "Bases de données", skills: "MongoDB, PostgreSQL, Redis", color: "yellow" }
          ].map((item, i) => (
            <div key={i} className="p-2 bg-gray-800 rounded">
              <span className={`text-${item.color}-400 font-semibold`}>{item.cat}:</span>
              <span className="text-gray-300 ml-2">{item.skills}</span>
            </div>
          ))}
        </div>
      </div>
    )
  },
  
  calc: {
    description: "Calculatrice simple",
    usage: "<expression>",
    execute: (args) => {
      if (args.length === 0) return "Usage: calc <expression> (ex: calc 2 + 2)";
      try {
        const expr = args.join(" ");
        const result = Function(`"use strict"; return (${expr})`)();
        return (
          <div className="text-green-400">
            <span className="text-gray-400">{expr}</span> = <span className="font-bold">{result}</span>
          </div>
        );
      } catch {
        return "❌ Expression invalide";
      }
    }
  },
  
  joke: {
    description: "Raconte une blague de développeur",
    execute: () => {
      const jokes = [
        "Pourquoi les développeurs préfèrent-ils le mode sombre ? Parce que la lumière attire les bugs ! 🐛",
        "Comment appelle-t-on un développeur qui ne code pas ? Un développeur en production ! 😄",
        "Pourquoi les programmeurs confondent-ils Halloween et Noël ? Parce que Oct 31 = Dec 25 ! 🎃🎄",
        "Un développeur va dans un bar... et ressort en boucle infinie ! 🔄",
        "Il y a 10 types de personnes : ceux qui comprennent le binaire et les autres ! 💻"
      ];
      return (
        <div className="text-yellow-300 italic">
          {jokes[Math.floor(Math.random() * jokes.length)]}
        </div>
      );
    }
  },
  
  clear: {
    description: "Efface l'écran du terminal",
    execute: () => "__CLEAR__"
  },
  
banner: {
  description: "Affiche la bannière d'accueil",
  execute: () => (
    <div className="whitespace-pre font-extrabold text-center text-[12px] sm:text-[14px] md:text-[16px] lg:text-[18px] text-cyan-400">
{`
╔═══════════════════════════════════════════════╗
      🚀 TERMINAL WEB INTERACTIF 🚀           
      Tapez 'help' pour voir les commandes     
╚═══════════════════════════════════════════════╝
`}
    </div>
  )
}

};

export const commandList = Object.keys(commands);