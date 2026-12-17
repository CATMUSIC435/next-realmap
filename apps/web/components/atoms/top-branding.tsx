import { CrossZoneLink } from "@dxmd/ui/cross-zone-link";
import { DxmdLogo } from "@dxmd/ui/dxmd-logo";

interface TopBrandingProps {
  url?: string;
}

export default function TopBranding({ url = "/avatar" }: TopBrandingProps) {
  return (
    <div className="w-full flex flex-col items-center justify-center mb-3">
      <CrossZoneLink
        href={url}
        className="inline-flex items-center justify-center hover:opacity-90 transition-opacity"
      >
        <DxmdLogo
          variant="horizontal"
          onDark
          imgClassName="h-8 md:h-9"
        />
      </CrossZoneLink>
    </div>
  );
}
