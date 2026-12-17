import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page py-12 sm:py-24">
      <h1 className="text-4xl sm:text-6xl">We can&apos;t find that page</h1>
      <p className="mt-4">If you followed a report link, check that it was copied in full.</p>
      <Link href="/" className="btn mt-6">
        Run your own audit
      </Link>
    </div>
  );
}
