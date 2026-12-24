export default function Footer() {
  return (
    <footer className="w-full py-6 border-t border-neutral-800 text-neutral-300 text-sm mt-20">
      <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-center sm:text-left">
          © {new Date().getFullYear()} — Tous droits réservés.
        </p>

        <div className="flex items-center gap-4">
          <a
            href="https://github.com/odounlami/terminal"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
          >
            GitHub
          </a>

          <a
            href="/documentation"
            className="hover:text-white transition-colors"
          >
            Documentation
          </a>
        </div>
      </div>
    </footer>
  )
}
