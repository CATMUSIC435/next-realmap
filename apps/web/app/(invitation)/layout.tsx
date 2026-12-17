import ParticleWrapper from "@/components/atoms/particle-wrapper";
import InvitationNav from "@/components/atoms/invitation-nav";

export default function InvitationGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] bg-[#0a1520] text-gray-100 relative antialiased selection:bg-[#c19d68]/30 selection:text-white overflow-x-hidden">
      <ParticleWrapper />
      <InvitationNav />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
