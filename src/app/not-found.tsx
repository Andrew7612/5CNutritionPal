import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-bg relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.015]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />
      <div className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
      <div className="absolute bottom-1/4 left-1/4 w-96 h-96 rounded-full bg-accent/5 blur-3xl" />
      <div className="relative text-center">
        <div className="text-6xl mb-6">🍽️</div>
        <h1 className="text-4xl font-extrabold text-text tracking-tight mb-2">404</h1>
        <p className="text-text-muted mb-8 font-medium">This page doesn&apos;t exist.</p>
        <Link
          href="/dashboard"
          className="inline-flex bg-gradient-to-r from-primary to-primary-light text-white px-6 py-3 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-primary/25 transition-all"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
