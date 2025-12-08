"use client";
import { useState, useRef, useEffect } from "react";
import { Terminal, X, Minus, Maximize2, Minimize2 } from "lucide-react";
import TerminalLine from "./TerminalLine";
import {
  commands,
  commandList,
  initFileSystem,
  type FileSystemContext,
  type FileSystem,
} from "@/libs/commands";

type CommandOutput = string | string[] | React.ReactNode;

export default function TerminalApp() {
  // File system state
  const [currentDir, setCurrentDir] = useState("/home/user");
  const [fileSystem, setFileSystem] = useState<FileSystem>(initFileSystem);
  const [isRoot, setIsRoot] = useState(false);

  const [lines, setLines] = useState<
    Array<{ content: React.ReactNode; isCommand: boolean }>
  >(() => {
    const context: FileSystemContext = {
      currentDir: "/home/user",
      setCurrentDir: () => {},
      fileSystem: initFileSystem,
      setFileSystem: () => {},
      isRoot: false,
      setIsRoot: () => {},
    };
    return [
      { content: commands.banner.execute([], context), isCommand: false },
    ];
  });
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isClosed, setIsClosed] = useState(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const getContext = (): FileSystemContext => ({
    currentDir,
    setCurrentDir,
    fileSystem,
    setFileSystem,
    isRoot,
    setIsRoot,
  });

  const handleCommand = () => {
    if (!input.trim()) return;

    const [cmd, ...args] = input.trim().split(" ");
    const command = commands[cmd.toLowerCase()];
    const context = getContext();

    let output: CommandOutput;
    if (!command) {
      output = (
        <div className="text-red-400">
          ❌ Commande non trouvée: <span className="font-bold">{cmd}</span>
          <div className="text-gray-500 text-sm mt-1">
            Tapez &apos;help&apos; pour voir les commandes disponibles
          </div>
        </div>
      );
    } else {
      output = command.execute(args, context);
    }

    if (output === "__CLEAR__") {
      setLines([
        { content: commands.banner.execute([], context), isCommand: false },
      ]);
    } else {
      const prompt = isRoot ? "#" : "$";
      const promptColor = isRoot ? "text-red-400" : "text-green-400";
      setLines([
        ...lines,
        {
          content: (
            <>
              <span className={promptColor}>{prompt}</span> {input}
            </>
          ),
          isCommand: true,
        },
        { content: output, isCommand: false },
      ]);
    }

    setHistory([input, ...history]);
    setHistoryIndex(-1);
    setInput("");
    setSuggestions([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleCommand();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length > 0 && historyIndex < history.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setInput(history[newIndex]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(history[newIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput("");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (suggestions.length === 1) {
        setInput(suggestions[0]);
        setSuggestions([]);
      } else if (suggestions.length > 1) {
        const commonPrefix = suggestions.reduce((acc, cmd) => {
          let i = 0;
          while (i < acc.length && i < cmd.length && acc[i] === cmd[i]) i++;
          return acc.slice(0, i);
        });
        setInput(commonPrefix);
      }
    } else if (e.ctrlKey && e.key === "c") {
      e.preventDefault();
      const prompt = isRoot ? "#" : "$";
      const promptColor = isRoot ? "text-red-400" : "text-green-400";
      setLines([
        ...lines,
        {
          content: (
            <>
              <span className={promptColor}>{prompt}</span> {input}^C
            </>
          ),
          isCommand: true,
        },
      ]);
      setInput("");
      setSuggestions([]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInput(value);

    if (value.trim()) {
      const matches = commandList.filter((cmd) =>
        cmd.startsWith(value.trim().toLowerCase())
      );
      setSuggestions(matches);
    } else {
      setSuggestions([]);
    }
  };

  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  const handleMaximize = () => {
    setIsMaximized(!isMaximized);
  };

  const handleClose = () => {
    setIsClosed(true);
  };

  const handleReopen = () => {
    setIsClosed(false);
    setIsMinimized(false);
  };

  // **NOUVEAU** useEffect pour le défilement automatique
  useEffect(() => {
    if (terminalEndRef.current && !isClosed && !isMinimized) {
      terminalEndRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [lines, isClosed, isMinimized]);

  // useEffect pour le focus sur l'input
  useEffect(() => {
    if (!isClosed && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isClosed, isMinimized, lines]);

  if (isClosed) {
    return (
      <div className="w-full max-w-4xl mx-auto p-8 text-center">
        <div className="bg-gray-800 p-8 rounded-lg shadow-xl">
          <Terminal className="w-16 h-16 mx-auto mb-4 text-gray-600" />
          <h3 className="text-white text-xl mb-4">Terminal fermé</h3>
          <button
            onClick={handleReopen}
            className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
          >
            Rouvrir le terminal
          </button>
        </div>
      </div>
    );
  }

  const containerClass = isMaximized
    ? "fixed inset-4 z-50"
    : "w-full max-w-4xl mx-auto";

  const terminalHeight = isMaximized ? "calc(100vh - 8rem)" : "600px";
  const prompt = isRoot ? "#" : "$";
  const promptColor = isRoot ? "text-red-400" : "text-green-400";

  return (
    <div className={containerClass}>
      {/* Barre de titre */}
      <div className="bg-gray-800 text-white px-4 py-2 rounded-t-lg flex items-center justify-between border-b border-gray-700 shadow-lg">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-green-400" />
          <span className="font-semibold">Terminal Interactif</span>
          <span className="text-xs text-gray-400 ml-2">v2.0</span>
          {isRoot && (
            <span className="text-red-400 text-xs font-bold ml-2">🔐 ROOT</span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleMinimize}
            className="hover:bg-gray-700 p-1 rounded transition-colors"
            title="Minimiser"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={handleMaximize}
            className="hover:bg-gray-700 p-1 rounded transition-colors"
            title={isMaximized ? "Restaurer" : "Agrandir"}
          >
            {isMaximized ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={handleClose}
            className="hover:bg-red-600 p-1 rounded transition-colors"
            title="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contenu du terminal */}
      {!isMinimized && (
        <div
          className="bg-gray-900 text-green-400 p-6 font-mono text-sm overflow-y-auto rounded-b-lg shadow-2xl border-x border-b border-gray-800"
          style={{ height: terminalHeight }}
        >
          <div className="space-y-1">
            {lines.map((line, i) => (
              <TerminalLine
                key={i}
                content={line.content}
                isCommand={line.isCommand}
              />
            ))}
          </div>

          {/* Suggestions d'autocomplétion */}
          {suggestions.length > 0 && (
            <div className="mt-2 mb-2 p-2 bg-gray-800 rounded text-gray-400 text-xs">
              <span className="text-yellow-400 mr-2">Suggestions:</span>
              {suggestions.map((suggestion, i) => (
                <span
                  key={i}
                  className="mr-4 hover:text-white cursor-pointer"
                  onClick={() => {
                    setInput(suggestion); // Remplit l'input avec la suggestion
                    setSuggestions([]); // Vide les suggestions
                    inputRef.current?.focus(); // Re-focus sur l'input pour continuer à taper
                  }}
                >
                  {suggestion}
                </span>
              ))}
            </div>
          )}

          {/* Ligne de commande active */}
          <div className="flex items-center mt-2 group">
            <span className={`${promptColor} mr-2 font-bold`}>{prompt}</span>
            <input
              ref={inputRef}
              className="bg-transparent outline-none flex-1 text-white caret-green-400"
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onBlur={(e) => !isClosed && e.target.focus()}
              spellCheck={false}
              autoComplete="off"
              placeholder="Tapez une commande..."
            />
            <span className="text-gray-600 text-xs ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
              {suggestions.length > 0 &&
                `${suggestions.length} suggestion${
                  suggestions.length > 1 ? "s" : ""
                }`}
            </span>
          </div>

          {/* Référence pour le défilement automatique */}
          <div ref={terminalEndRef} />
        </div>
      )}

      {/* Aide rapide */}
      {!isMinimized && (
        <div className="mt-4 text-gray-500 text-xs text-center space-y-1">
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <span>
              💡{" "}
              <kbd className="px-2 py-1 bg-gray-800 rounded text-gray-400">
                Tab
              </kbd>{" "}
              autocomplétion
            </span>
            <span>
              <kbd className="px-2 py-1 bg-gray-800 rounded text-gray-400">
                ↑↓
              </kbd>{" "}
              historique
            </span>
            <span>
              <kbd className="px-2 py-1 bg-gray-800 rounded text-gray-400">
                Ctrl+C
              </kbd>{" "}
              annuler
            </span>
          </div>
          <div>
            Tapez <span className="text-green-400 font-semibold">help</span>{" "}
            pour voir toutes les commandes
          </div>
        </div>
      )}
    </div>
  );
}