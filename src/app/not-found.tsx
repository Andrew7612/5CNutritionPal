import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-bg">
      <div className="text-6xl mb-4">🍽️</div>
      <h1 className="text-3xl font-bold text-text mb-2">404</h1>
      <p className="text-text-muted mb-6">This page doesn&apos;t exist.</p>
      <Link
        href="/dashboard"
        className="bg-primary text-white px-6 py-2.5 rounded-xl font-semibold text-sm hover:bg-primary-dark transition-colors shadow-sm"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
