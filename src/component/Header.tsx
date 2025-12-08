"use client";

import Link from "next/link";

export default function Header() {
  return (
    <header className="w-full border-b border-gray-800 bg-gray-900 text-white">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo à gauche (optionnel, mais tu peux le remplacer par ton nom) */}
        <div className="text-lg font-bold">
         Nemesis Terminal Web
        </div>

        {/* Navbar à droite */}
        <nav className="flex items-center gap-8 text-sm">
          <Link
            href="/"
            className="hover:text-green-400 transition-colors"
          >
            Home
          </Link>

          <Link
            href="/documentation"
            className="hover:text-green-400 transition-colors"
          >
            Documentation
          </Link>
        </nav>
      </div>
    </header>
  );
}
