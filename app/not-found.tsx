import Link from "next/link";
import "./not-found.css";

export default function NotFound() {
  return (
    <div className="lost">
      <p className="lost-number">404</p>
      <h1>Page not found</h1>
      <p className="lost-words">The page you are looking for does not exist or has been moved.</p>
      <Link href="/" className="btn-primary">
        Back to home
      </Link>
    </div>
  );
}
