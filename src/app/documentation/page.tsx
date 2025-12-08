import Footer from "@/component/Footer";
import Header from "@/component/Header";

export default function Documentation() {
  const commands = [
    {
      name: "cd <path>",
      description:
        "Se déplace dans un dossier. Utilise '..' pour remonter d’un niveau.",
    },
    {
      name: "ls",
      description: "Liste les fichiers et dossiers du répertoire courant.",
    },
    {
      name: "mkdir <nom>",
      description: "Crée un nouveau dossier dans le répertoire courant.",
    },
    {
      name: "touch <nom>",
      description: "Crée un nouveau fichier vide.",
    },
    {
      name: "rm <path>",
      description:
        "Supprime un fichier ou un dossier. En root uniquement pour les dossiers.",
    },
    {
      name: "tree",
      description: "Affiche la structure complète des fichiers et dossiers.",
    },
    {
      name: "cat <file>",
      description: "Affiche le contenu d’un fichier.",
    },
    {
      name: "clear",
      description: "Efface l’affichage du terminal.",
    },
    {
      name: "whoami",
      description: "Indique si l'utilisateur est root ou user.",
    },
    {
      name: "sudo <command>",
      description:
        "Exécute une commande avec les privilèges root. Si la commande échoue, root n'est pas obtenu.",
    },
    {
      name: "su",
      description: "Passe en mode root (manière plus simple que sudo).",
    },
    {
      name: "exit",
      description: "Quitte le mode root et retourne en mode user.",
    },
    {
      name: "help",
      description: "Affiche la liste des commandes disponibles.",
    },
  ];

  return (
    <div className="bg-gray-900">
      <Header />

      <div className="max-w-3xl mx-auto py-10 px-6 text-gray-200">
        <h1 className="text-4xl font-bold mb-6 text-white">
          Documentation des commandes
        </h1>
        <p className="text-gray-400 mb-8">
          Voici toutes les commandes disponibles dans le terminal .
        </p>

        <div className="space-y-6">
          {commands.map((cmd, index) => (
            <div
              key={index}
              className="p-4 bg-gray-900 border border-gray-700 rounded-md"
            >
              <h2 className="text-xl text-green-400 font-semibold">
                {cmd.name}
              </h2>
              <p className="mt-2 text-gray-400">{cmd.description}</p>
            </div>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
}
