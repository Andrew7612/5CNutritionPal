import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <h1 className="text-4xl font-bold mb-2">404</h1>
      <p className="text-text-muted mb-6">This page doesn&apos;t exist.</p>
      <Link
        href="/dashboard"
        className="bg-primary text-white px-5 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
