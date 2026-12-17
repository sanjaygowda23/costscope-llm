"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page py-12 sm:py-24">
      <h1 className="text-4xl sm:text-6xl">Something went wrong</h1>
      <p className="mt-4">This is on our side. Your workloads are still saved in this browser.</p>
      <button type="button" className="btn mt-6" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
