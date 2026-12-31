import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100svh-8rem)] flex-col items-center justify-center px-4 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-[var(--accent)]">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-4 max-w-md text-base text-[var(--text-muted)]">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="mt-8 btn-primary"
      >
        Back to home
      </Link>
    </div>
  );
}
