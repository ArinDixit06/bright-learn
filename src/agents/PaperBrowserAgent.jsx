import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookCheck,
  CalendarRange,
  Check,
  ChevronDown,
  Filter,
  Landmark,
  MapPinned,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import BoardPill from "../components/BoardPill";
import { useAppStore } from "../store/useAppStore";
import { filterPapers, getCatalogMeta } from "../utils/paperHelpers";

const meta = getCatalogMeta();

function ThemedSelect({ value, onChange, options, label }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="relative" ref={rootRef}>
      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.18em] text-text-muted">{label}</label>
      <button
        type="button"
        className={[
          "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left shadow-soft transition",
          open ? "border-accent bg-white shadow-card" : "border-border bg-gradient-to-b from-white to-muted hover:border-border-strong",
        ].join(" ")}
        onClick={() => setOpen((state) => !state)}
      >
        <span className="font-medium text-text-primary">{value}</span>
        <ChevronDown className={`h-4 w-4 text-text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border bg-[#fffdf8] shadow-lift"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            <div className="max-h-72 overflow-y-auto p-2">
              {options.map((item) => {
                const active = item === value;
                return (
                  <button
                    key={item}
                    type="button"
                    className={[
                      "flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition",
                      active ? "bg-accent-light font-medium text-accent" : "text-text-secondary hover:bg-primary-light hover:text-text-primary",
                    ].join(" ")}
                    onClick={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                  >
                    <span>{item}</span>
                    {active ? <Check className="h-4 w-4" /> : null}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function PaperBrowserAgent() {
  const filters = useAppStore((state) => state.catalogFilters);
  const setCatalogFilter = useAppStore((state) => state.setCatalogFilter);
  const resetCatalogFilters = useAppStore((state) => state.resetCatalogFilters);
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(9);
  const sentinelRef = useRef(null);

  const papers = useMemo(() => {
    return filterPapers(filters).filter((paper) => {
      const haystack = `${paper.title} ${paper.subject} ${paper.board} ${paper.state || ""}`.toLowerCase();
      return haystack.includes(query.toLowerCase());
    });
  }, [filters, query]);

  useEffect(() => {
    setVisibleCount(9);
  }, [filters, query]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        setVisibleCount((count) => Math.min(count + 6, papers.length));
      }
    }, { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [papers.length]);

  const visiblePapers = papers.slice(0, visibleCount);

  return (
    <div className="container-shell py-10">
      <div className="mb-8">
        <BoardPill>PaperBrowserAgent</BoardPill>
        <h1 className="mt-4 font-display text-5xl">Previous papers, filtered the way students actually think.</h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-text-secondary">
          Sort by board, state, subject, and year, then jump straight into reading or a timed practice attempt.
        </p>
      </div>

      <div className="card-base p-5">
        <div className="grid gap-4 lg:grid-cols-[1.4fr_repeat(4,1fr)_auto]">
          <div className="relative">
            <label className="mb-2 block text-xs font-medium uppercase tracking-[0.18em] text-text-muted">Search</label>
            <Search className="pointer-events-none absolute left-4 top-[calc(50%+10px)] h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              className="input-base pl-10"
              value={query}
              placeholder="Search by paper, board, subject or state"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <ThemedSelect label="Board" value={filters.board} options={meta.boards} onChange={(value) => setCatalogFilter("board", value)} />
          <ThemedSelect label="State" value={filters.state} options={meta.states} onChange={(value) => setCatalogFilter("state", value)} />
          <ThemedSelect label="Subject" value={filters.subject} options={meta.subjects} onChange={(value) => setCatalogFilter("subject", value)} />
          <ThemedSelect label="Year" value={filters.year} options={meta.years} onChange={(value) => setCatalogFilter("year", value)} />

          <div className="flex items-end">
            <button className="btn-ghost w-full border" onClick={resetCatalogFilters}>
              <Filter className="mr-2 h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <div className="text-sm text-text-secondary">{papers.length} papers match the current filters.</div>
        <div className="rounded-full bg-white px-4 py-2 text-sm text-text-secondary shadow-soft">Lazy loading enabled</div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {visiblePapers.map((paper, index) => (
          <motion.div
            key={paper.id}
            className="card-base overflow-hidden"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
          >
            <div className="border-b bg-white p-6">
              <div className="flex flex-wrap gap-2">
                <BoardPill>{paper.board}</BoardPill>
                <BoardPill tone="accent">{paper.classLabel}</BoardPill>
                <BoardPill tone="success">{paper.subject}</BoardPill>
              </div>
              <h2 className="mt-5 font-display text-3xl leading-tight">{paper.title}</h2>
              <p className="mt-3 text-sm leading-7 text-text-secondary">
                {paper.state ? `${paper.state} state syllabus` : "National board syllabus"} with MCQ practice format and result review.
              </p>
            </div>
            <div className="grid gap-4 p-6 text-sm text-text-secondary sm:grid-cols-2">
              <div className="flex items-center gap-2"><Landmark className="h-4 w-4 text-primary" /> {paper.board}</div>
              <div className="flex items-center gap-2"><CalendarRange className="h-4 w-4 text-accent" /> {paper.year}</div>
              <div className="flex items-center gap-2"><BookCheck className="h-4 w-4 text-success" /> {paper.total_marks} marks</div>
              <div className="flex items-center gap-2"><MapPinned className="h-4 w-4 text-primary" /> {paper.state || "General"}</div>
            </div>
            <div className="border-t p-6">
              <Link to={`/papers/${paper.id}`} className="btn-primary w-full gap-2">
                Open Paper
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        ))}
      </div>

      {papers.length === 0 && (
        <div className="mt-10 rounded-[28px] border bg-white p-10 text-center shadow-card">
          <h2 className="font-display text-4xl">No papers match those filters.</h2>
          <p className="mt-4 text-text-secondary">Try broadening the board, state, subject, or year selection.</p>
        </div>
      )}

      <div ref={sentinelRef} className="h-10" />
    </div>
  );
}
