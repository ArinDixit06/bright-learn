import { ArrowRight, BrainCircuit, Clock3, FileStack, GraduationCap, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import BoardPill from "../components/BoardPill";
import { useAppStore } from "../store/useAppStore";

const features = [
  { icon: FileStack, title: "5-Year Archives", body: "Every major board, every subject, ready to practise." },
  { icon: Clock3, title: "Real Exam Conditions", body: "Authentic timers and marks distribution that feel like the board hall." },
  { icon: BrainCircuit, title: "AI Doubt Solver", body: "Upload a written question and get a guided explanation instantly." }
];

const stats = [
  { value: "2,500+", label: "Papers" },
  { value: "15", label: "Boards" },
  { value: "50,000+", label: "Questions" },
  { value: "AI-Powered", label: "Support" }
];

const boardCards = [
  { label: "CBSE", subtitle: "National board, Classes 10 and 12", tone: "primary" },
  { label: "ICSE", subtitle: "Concept-heavy papers with depth", tone: "accent" },
  { label: "State Board", subtitle: "Maharashtra to Karnataka and beyond", tone: "success" }
];

function HeroArtwork() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute -left-6 top-10 rounded-full bg-accent-light px-4 py-2 text-sm font-medium text-accent shadow-card">02:47:33</div>
      <div className="absolute right-6 top-4 rounded-full bg-primary-light px-4 py-2 text-sm font-medium text-primary shadow-card">AI Doubt Solver</div>
      <svg viewBox="0 0 540 440" className="w-full drop-shadow-[0_18px_40px_rgba(30,20,10,0.15)]">
        <rect x="88" y="78" width="290" height="220" rx="24" fill="#fff" stroke="#E2D9CE" />
        <rect x="118" y="108" width="290" height="220" rx="24" fill="#FDF0E8" stroke="#E2D9CE" />
        <rect x="148" y="138" width="290" height="220" rx="24" fill="#fff" stroke="#E2D9CE" />
        <rect x="182" y="178" width="214" height="18" rx="9" fill="#F3EFE6" />
        <rect x="182" y="210" width="170" height="16" rx="8" fill="#F3EFE6" />
        <rect x="182" y="248" width="194" height="46" rx="16" fill="#E8F2FD" />
        <rect x="182" y="312" width="108" height="14" rx="7" fill="#F3EFE6" />
        <circle cx="430" cy="122" r="44" fill="#E8622A" />
        <path d="M430 96v26l19 12" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
        <path d="M444 306c12 0 18-7 18-18 0 11 6 18 18 18-12 0-18 6-18 18 0-12-6-18-18-18Z" fill="#2A7AE8" />
      </svg>
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const setCatalogFilter = useAppStore((state) => state.setCatalogFilter);

  const selectBoard = (board) => {
    setCatalogFilter("board", board);
    navigate("/papers");
  };

  return (
    <div className="pb-20">
      <section className="overflow-hidden bg-hero-wash">
        <div className="container-shell grid gap-10 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-24">
          <div>
            <BoardPill>Built for Indian board exams</BoardPill>
            <h1 className="mt-6 max-w-3xl font-display text-5xl font-semibold leading-[1.05] text-text-primary sm:text-6xl lg:text-7xl">
              <span className="text-primary">Ace</span> Your Boards. One Paper at a Time.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-text-secondary">
              Practice 5 years of CBSE, ICSE and State Board papers with timed exams and AI-powered doubt solving.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/papers" className="btn-primary gap-2">
                Start Practising
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#how-it-works" className="btn-ghost gap-2">
                How It Works
                <Sparkles className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {boardCards.map((card) => (
                <button key={card.label} onClick={() => selectBoard(card.label)} className="card-base p-5 text-left">
                  <BoardPill tone={card.tone}>{card.label}</BoardPill>
                  <div className="mt-4 text-lg font-medium">{card.label}</div>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{card.subtitle}</p>
                </button>
              ))}
            </div>
          </div>
          <HeroArtwork />
        </div>
      </section>

      <section id="how-it-works" className="container-shell py-16">
        <div className="mb-10 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-text-muted">How it works</p>
            <h2 className="section-title mt-3">A steady prep rhythm, not a chaotic cram session</h2>
          </div>
          <div className="hidden rounded-full bg-white px-4 py-2 text-sm text-text-secondary shadow-soft sm:block">
            Timed tests. Clear analysis. Instant doubt solving.
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="card-base p-6">
              <div className="inline-flex rounded-2xl bg-primary-light p-3 text-primary">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-2xl font-medium">{feature.title}</h3>
              <p className="mt-3 leading-7 text-text-secondary">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-shell">
        <div className="grid gap-4 rounded-[32px] border bg-white p-6 shadow-card sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-muted p-5">
              <div className="font-display text-3xl font-semibold">{stat.value}</div>
              <div className="mt-2 text-sm text-text-secondary">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-shell py-16">
        <div className="grid gap-8 rounded-[36px] border bg-[#fffdf8] p-8 shadow-card lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <BoardPill tone="accent">Built for consistency</BoardPill>
            <h2 className="section-title mt-4">From first attempt to final boards, BrightLearn keeps the pressure productive.</h2>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-text-secondary">
              Review mistakes, track your attempted papers, and use AI only when you actually need a clean explanation.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {["Timed mock environment", "Animated progress dashboard", "Board and state filters", "Direct Claude image reasoning"].map((item) => (
              <div key={item} className="rounded-2xl border bg-white p-5">
                <GraduationCap className="h-5 w-5 text-primary" />
                <p className="mt-4 text-sm font-medium text-text-primary">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
