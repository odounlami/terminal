import Footer from "@/component/Footer";
import Header from "@/component/Header";
import Terminal from "@/component/terminal/Terminal";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="mb-8">
        <Header />
      </div>

      {/* Contenu principal */}
      <main className="flex-1 flex justify-center items-center">
        <Terminal />
      </main>

      {/* Footer collé en bas */}
      <Footer />
    </div>
  );
}
