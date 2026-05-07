import { useEffect, useMemo, useState } from "react";
import { Check, Palette } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const STORAGE_KEY = "savora-background-color";
const COLOR_CHANGE_EVENT = "savora:background-color";

const backgroundColors = [
  { name: "Slate", value: "#0f172a" },
  { name: "Emerald", value: "#14532d" },
  { name: "Blue", value: "#1d4ed8" },
  { name: "Rose", value: "#991b1b" },
  { name: "Violet", value: "#6d28d9" },
  { name: "Amber", value: "#b45309" },
];

function getStoredColor() {
  try {
    const storedColor = localStorage.getItem(STORAGE_KEY);
    return backgroundColors.some((color) => color.value === storedColor) ? storedColor : null;
  } catch {
    return null;
  }
}

function applyBackgroundColor(color: string | null) {
  const root = document.documentElement;

  if (!color) {
    root.removeAttribute("data-app-background");
    root.style.removeProperty("--app-custom-background");
    return;
  }

  root.dataset.appBackground = "custom";
  root.style.setProperty("--app-custom-background", color);
}

export function BackgroundColorPicker() {
  const [selectedColor, setSelectedColor] = useState<string | null>(() => getStoredColor());
  const [isOpen, setIsOpen] = useState(false);

  const activeColorName = useMemo(
    () => backgroundColors.find((color) => color.value === selectedColor)?.name,
    [selectedColor]
  );

  useEffect(() => {
    applyBackgroundColor(selectedColor);

    try {
      if (selectedColor) localStorage.setItem(STORAGE_KEY, selectedColor);
    } catch {
      // Storage can be unavailable in private browsing modes.
    }

    window.dispatchEvent(new CustomEvent(COLOR_CHANGE_EVENT, { detail: selectedColor }));
  }, [selectedColor]);

  useEffect(() => {
    const updateSelectedColor = (event: Event) => {
      const color = (event as CustomEvent<string | null>).detail;
      if (!color || backgroundColors.some((item) => item.value === color)) {
        setSelectedColor(color);
      }
    };
    const updateStoredColor = () => setSelectedColor(getStoredColor());

    window.addEventListener(COLOR_CHANGE_EVENT, updateSelectedColor);
    window.addEventListener("storage", updateStoredColor);

    return () => {
      window.removeEventListener(COLOR_CHANGE_EVENT, updateSelectedColor);
      window.removeEventListener("storage", updateStoredColor);
    };
  }, []);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Background colors"
              aria-pressed={isOpen}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[.055] text-white/60 shadow-lg shadow-black/15 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              title="Background colors"
            >
              <Palette className="h-4 w-4" />
              {selectedColor && (
                <span
                  className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full border border-white/70"
                  style={{ backgroundColor: selectedColor }}
                />
              )}
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{activeColorName || "Background colors"}</TooltipContent>
      </Tooltip>

      <PopoverContent
        align="end"
        side="bottom"
        className="w-auto rounded-xl border border-white/10 bg-black/70 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl"
      >
        <div className="grid grid-cols-6 gap-1.5">
          {backgroundColors.map((color) => {
            const isActive = selectedColor === color.value;

            return (
              <Tooltip key={color.value}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Set background ${color.name}`}
                    aria-pressed={isActive}
                    title={color.name}
                    onClick={() => {
                      setSelectedColor(color.value);
                      setIsOpen(false);
                    }}
                    className="relative h-8 w-8 rounded-lg border border-white/20 shadow-sm shadow-black/30 outline-none transition hover:scale-105 focus-visible:ring-2 focus-visible:ring-white/80"
                    style={{ backgroundColor: color.value }}
                  >
                    {isActive && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/20 text-white">
                        <Check className="h-4 w-4 drop-shadow" />
                      </span>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>{color.name}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
