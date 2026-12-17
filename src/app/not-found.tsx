import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="eyebrow text-coral-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-wine-900">Page not found</h1>
        <p className="mt-2 text-sm text-muted">The page you&apos;re looking for doesn&apos;t exist.</p>
        <Link href="/" className="mt-6 inline-flex h-10 items-center rounded-xl bg-coral-500 px-4 text-sm font-medium text-white hover:bg-coral-600">
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
