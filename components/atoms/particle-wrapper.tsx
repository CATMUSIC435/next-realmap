export default function ParticleWrapper() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 22%, rgba(193,157,104,0.22) 0, transparent 42%), radial-gradient(circle at 82% 18%, rgba(56,189,248,0.14) 0, transparent 38%), radial-gradient(circle at 50% 85%, rgba(193,157,104,0.12) 0, transparent 45%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(226,194,141,0.9) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
    </div>
  );
}
