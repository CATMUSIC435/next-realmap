"use client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, X, AlertCircle, Plane, Building2, Landmark } from "lucide-react";

interface LocationInputProps {
  show: boolean;
  onClose?: () => void;
  onLocationSelected: (lng: number, lat: number) => void;
  isRouting: boolean;
  error: string;
}

const QUICK_LANDMARKS = [
  { label: "Sân bay TSN", lat: 10.818463, lng: 106.658825, icon: Plane },
  { label: "Quận 1 (Bến Thành)", lat: 10.772461, lng: 106.698055, icon: Landmark },
  { label: "Landmark 81", lat: 10.794993, lng: 106.721821, icon: Building2 },
] as const;

export default function LocationInput({
  show,
  onClose,
  onLocationSelected,
  isRouting,
  error: parentError,
}: LocationInputProps) {
  const [address, setAddress] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [localError, setLocalError] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!address.trim() || address.length < 3) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const query = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN}&autocomplete=true&limit=5&country=VN`,
          { signal: controller.signal }
        );
        const json = await query.json();
        if (json.features) setSuggestions(json.features);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.error("Autocomplete failed:", err);
        }
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [address]);

  const handleSearchClick = async () => {
    if (!address.trim()) return;
    setLocalError("");
    setShowSuggestions(false);
    setIsSearching(true);
    try {
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN}&limit=1&country=VN`
      );
      const data = await res.json();
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        onLocationSelected(lng, lat);
      } else {
        setLocalError("Không tìm thấy địa điểm phù hợp.");
      }
    } catch {
      setLocalError("Lỗi tìm kiếm, xin thử lại.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSuggestion = (place: any) => {
    setAddress(place.place_name);
    setShowSuggestions(false);
    setSuggestions([]);
    setLocalError("");
    const [lng, lat] = place.center;
    onLocationSelected(lng, lat);
  };

  if (!show) return null;

  const displayError = localError || parentError;
  const isBusy = isRouting || isSearching;

  return (
    <div className="absolute bottom-[158px] sm:bottom-28 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-[520px] bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-xl flex flex-col gap-2 border border-gray-100 animate-in slide-in-from-bottom-4 duration-200">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-xs font-semibold text-gray-600">
          Chọn điểm mốc nhanh hoặc nhập điểm xuất phát
        </span>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-0.5 rounded-full"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Landmark Shortcuts */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_LANDMARKS.map((lm) => {
          const Icon = lm.icon;
          return (
            <button
              key={lm.label}
              disabled={isBusy}
              onClick={() => {
                setAddress(lm.label);
                setShowSuggestions(false);
                onLocationSelected(lm.lng, lm.lat);
              }}
              className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-100 transition-colors"
            >
              <Icon className="w-3 h-3" />
              {lm.label}
            </button>
          );
        })}
      </div>

      {displayError && (
        <p className="text-xs sm:text-sm text-rose-600 font-medium px-1 flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{displayError}</span>
        </p>
      )}

      <div className="relative">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Nhập địa chỉ bất kỳ (VD: Ngã tư Hàng Xanh)..."
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={(e) => e.key === "Enter" && handleSearchClick()}
            className="flex-1 bg-white border-gray-200 focus-visible:ring-blue-500 rounded-xl text-sm"
            autoFocus
          />
          <Button
            onClick={handleSearchClick}
            disabled={isBusy || !address.trim()}
            className="rounded-xl px-4 bg-gray-900 hover:bg-gray-800 text-white shrink-0"
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
          </Button>
        </div>

        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden max-h-[240px] overflow-y-auto z-50">
            {suggestions.map((place) => (
              <div
                key={place.id}
                onClick={() => handleSelectSuggestion(place)}
                className="p-3 border-b border-gray-50 last:border-0 hover:bg-gray-50 cursor-pointer flex flex-col justify-center"
              >
                <p className="text-sm font-semibold text-gray-900 truncate">{place.text}</p>
                <p className="text-xs text-gray-500 truncate mt-0.5">{place.place_name}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
