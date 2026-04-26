import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="container-shell py-20">
      <div className="mx-auto max-w-2xl rounded-[32px] border bg-white p-10 text-center shadow-card">
        <p className="text-sm uppercase tracking-[0.24em] text-text-muted">404</p>
        <h1 className="mt-4 font-display text-5xl">That page drifted out of the exam hall.</h1>
        <p className="mt-4 leading-8 text-text-secondary">
          Head back to the paper catalog and keep the prep session moving.
        </p>
        <Link to="/papers" className="btn-primary mt-8">Browse Papers</Link>
      </div>
    </div>
  );
}
