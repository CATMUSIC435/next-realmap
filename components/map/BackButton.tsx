import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
  url?: string;
  text?: string;
}

export default function BackButton({ url = "/", text = "Về bản đồ lớn" }: BackButtonProps) {
  return (
    <div className="absolute top-3.5 sm:top-4 left-3.5 sm:left-4 z-20 max-w-[165px] sm:max-w-[260px]">
      <Link href={url}>
        <Button
          variant="outline"
          className="bg-white/95 backdrop-blur-md shadow-lg rounded-xl flex items-center gap-1.5 sm:gap-2 font-semibold text-xs sm:text-sm h-9 sm:h-10 px-2.5 sm:px-4 max-w-full border-gray-200/80"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span className="truncate">{text}</span>
        </Button>
      </Link>
    </div>
  );
}
