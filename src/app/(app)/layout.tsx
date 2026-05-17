import Navbar from "@/components/layout/Navbar";
import AmbientBackground from "@/components/ui/AmbientBackground";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col relative">
      <AmbientBackground />
      <Navbar />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 pt-4 pb-24 sm:pb-6">
        {children}
      </main>
    </div>
  );
}
