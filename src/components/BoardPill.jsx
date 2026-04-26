export default function BoardPill({ children, tone = "primary" }) {
  const tones = {
    primary: "bg-primary-light text-primary",
    accent: "bg-accent-light text-accent",
    success: "bg-success-light text-success",
  };

  return <span className={`pill-badge ${tones[tone]}`}>{children}</span>;
}
