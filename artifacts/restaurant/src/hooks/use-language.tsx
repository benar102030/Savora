import { useState, useEffect } from "react";

export type Language = "en" | "ku" | "ar";

export function useLanguage() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem("app-language");
    return (saved as Language) || "en";
  });

  useEffect(() => {
    localStorage.setItem("app-language", language);
    document.documentElement.dir = language === "en" ? "ltr" : "rtl";
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string, overrides?: Record<string, string>) => {
    return key; // Implement real i18n mapping if needed, simple fallback
  };

  const getLocalName = (item: any) => {
    if (!item) return "";
    switch (language) {
      case "ku":
        return item.nameKu || item.nameEn;
      case "ar":
        return item.nameAr || item.nameEn;
      default:
        return item.nameEn;
    }
  };
  
  const getLocalDescription = (item: any) => {
    if (!item) return "";
    switch (language) {
      case "ku":
        return item.descriptionKu || item.descriptionEn;
      case "ar":
        return item.descriptionAr || item.descriptionEn;
      default:
        return item.descriptionEn;
    }
  };

  return { language, setLanguage, t, getLocalName, getLocalDescription, isRtl: language !== "en" };
}
