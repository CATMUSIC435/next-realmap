import Link from 'next/link';

interface TopBrandingProps {
  url?: string;
}

export default function TopBranding({ url = '/avatar' }: TopBrandingProps) {
  return (
    <div className="w-full flex flex-col items-center justify-center mb-2">
      <Link
        href={url}
        className="inline-flex items-center justify-center bg-white/95 hover:bg-white rounded-2xl px-4 py-2 shadow-md transition-all"
      >
        <img
          src="/logo-horizol.png"
          alt="DXMD Vietnam — DatXanh Services"
          width={190}
          height={36}
          className="h-8 md:h-9 w-auto object-contain"
        />
      </Link>
    </div>
  );
}
