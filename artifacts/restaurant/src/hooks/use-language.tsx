import { useState, useEffect } from "react";

export type Language = "en" | "ku" | "ar";

interface LocalizedItem {
  nameKu?: string | null;
  nameAr?: string | null;
  nameEn: string;
  descriptionKu?: string | null;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    "Add Item": "Add Item",
    "Edit Item": "Edit Item",
    "Save": "Save",
    "Cancel": "Cancel",
    "Delete": "Delete",
    "Name": "Name",
    "Price": "Price",
    "Available": "Available",
    "Actions": "Actions",
    "Dashboard": "Dashboard",
    "Menu Items": "Menu Items",
    "Categories": "Categories",
    "Tables": "Tables",
    "Employees": "Employees",
    "Discounts": "Discounts",
    "Reports": "Reports",
    "Kitchen Panel": "Kitchen Panel",
    "Search menu...": "Search menu...",
    "Checkout": "Checkout",
    "Your Order": "Your Order",
    "Place Order": "Place Order",
    "Cash": "Cash",
    "Online Payment": "Online Payment",
    "Total": "Total",
    "Subtotal": "Subtotal",
    "Discount": "Discount",
    "Order Confirmed!": "Order Confirmed!",
    "Back to Menu": "Back to Menu",
    "Table": "Table",
    "No items found": "No items found.",
    "min": "min",
    "Add": "Add",
    "Added to cart": "Added to cart",
    "Table Unavailable": "Table Unavailable",
    "Please contact staff": "Please contact staff for assistance.",
    "Items": "Items",
    "Discount code": "Discount code",
    "Apply": "Apply",
    "Optional": "Optional",
    "Phone Number": "Phone Number",
    "Special Notes": "Special Notes",
    "Notes placeholder": "e.g., No onions",
    "Payment Method": "Payment Method",
    "Order failed": "Order failed",
    "Please try again": "Please try again",
    "Processing...": "Processing...",
    "Invalid discount code": "Invalid discount code",
    "Failed to validate code": "Failed to validate code",
    "Discount applied!": "Discount applied!",
    "Saved": "Saved",
    "Order Number": "Order Number",
    "Estimated Time": "Estimated Time",
    "Your order has been sent to the kitchen.": "Your order has been sent to the kitchen.",
  },
  ku: {
    "Add Item": "زیادکردنی بەند",
    "Edit Item": "دەستکاریکردنی بەند",
    "Save": "پاشەکەوتکردن",
    "Cancel": "هەڵوەشاندنەوە",
    "Delete": "سڕینەوە",
    "Name": "ناو",
    "Price": "نرخ",
    "Available": "بەردەستە",
    "Actions": "کردارەکان",
    "Dashboard": "داشبۆرد",
    "Menu Items": "بەندەکانی مینیو",
    "Categories": "جۆرەکان",
    "Tables": "مێزەکان",
    "Employees": "کارمەندەکان",
    "Discounts": "داشکاندنەکان",
    "Reports": "ڕاپۆرتەکان",
    "Kitchen Panel": "پانێلی مەتبەخ",
    "Search menu...": "گەڕان لە مینیو...",
    "Checkout": "مەوادەکردن",
    "Your Order": "داواکارییەکەت",
    "Place Order": "داواکاری بکە",
    "Cash": "نەقد",
    "Online Payment": "پارەدانی ئەلیکترۆنی",
    "Total": "کۆی گشتی",
    "Subtotal": "کۆی کاڵاکان",
    "Discount": "داشکاندن",
    "Order Confirmed!": "داواکاری دڵنیاکرایەوە!",
    "Back to Menu": "گەڕانەوە بۆ مینیو",
    "Table": "مێز",
    "No items found": "هیچ بەندێک نەدۆزرایەوە.",
    "min": "خولەک",
    "Add": "زیاد بکە",
    "Added to cart": "زیادکرا بۆ سەبەتە",
    "Table Unavailable": "مێزەکە بەردەست نییە",
    "Please contact staff": "تکایە پەیوەندی بە کارمەندەکان بکە بۆ یارمەتی.",
    "Items": "بەندەکان",
    "Discount code": "کۆدی داشکاندن",
    "Apply": "جێبەجێ بکە",
    "Optional": "ئارەزووکارانە",
    "Phone Number": "ژمارەی تەلەفۆن",
    "Special Notes": "تێبینییە تایبەتەکان",
    "Notes placeholder": "بۆ نموونە: بێ پیاز",
    "Payment Method": "شێوازی پارەدان",
    "Order failed": "داواکاری سەرنەکەوت",
    "Please try again": "تکایە دووبارە هەوڵ بدەوە",
    "Processing...": "پرۆسەکردنی...",
    "Invalid discount code": "کۆدی داشکاندن هەڵەیە",
    "Failed to validate code": "سەرنەکەوت لە پشکنینی کۆد",
    "Discount applied!": "داشکاندن جێبەجێکرا!",
    "Saved": "تازەکرایەوە",
    "Order Number": "ژمارەی داواکاری",
    "Estimated Time": "کاتی پێشبینیکراو",
    "Your order has been sent to the kitchen.": "داواکارییەکەت نێردرا بۆ مەتبەخ.",
  },
  ar: {
    "Add Item": "إضافة عنصر",
    "Edit Item": "تعديل عنصر",
    "Save": "حفظ",
    "Cancel": "إلغاء",
    "Delete": "حذف",
    "Name": "الاسم",
    "Price": "السعر",
    "Available": "متوفر",
    "Actions": "الإجراءات",
    "Dashboard": "لوحة التحكم",
    "Menu Items": "عناصر القائمة",
    "Categories": "الفئات",
    "Tables": "الطاولات",
    "Employees": "الموظفون",
    "Discounts": "الخصومات",
    "Reports": "التقارير",
    "Kitchen Panel": "لوحة المطبخ",
    "Search menu...": "بحث في القائمة...",
    "Checkout": "الدفع",
    "Your Order": "طلبك",
    "Place Order": "تأكيد الطلب",
    "Cash": "نقداً",
    "Online Payment": "الدفع الإلكتروني",
    "Total": "المجموع الكلي",
    "Subtotal": "مجموع المنتجات",
    "Discount": "خصم",
    "Order Confirmed!": "تم تأكيد الطلب!",
    "Back to Menu": "العودة للقائمة",
    "Table": "الطاولة",
    "No items found": "لا توجد عناصر.",
    "min": "دقيقة",
    "Add": "أضف",
    "Added to cart": "أضيف إلى السلة",
    "Table Unavailable": "الطاولة غير متاحة",
    "Please contact staff": "يرجى التواصل مع الموظفين للمساعدة.",
    "Items": "العناصر",
    "Discount code": "رمز الخصم",
    "Apply": "تطبيق",
    "Optional": "اختياري",
    "Phone Number": "رقم الهاتف",
    "Special Notes": "ملاحظات خاصة",
    "Notes placeholder": "مثلاً: بدون بصل",
    "Payment Method": "طريقة الدفع",
    "Order failed": "فشل الطلب",
    "Please try again": "يرجى المحاولة مرة أخرى",
    "Processing...": "جاري المعالجة...",
    "Invalid discount code": "رمز الخصم غير صالح",
    "Failed to validate code": "فشل التحقق من الرمز",
    "Discount applied!": "تم تطبيق الخصم!",
    "Saved": "وُفِّر",
    "Order Number": "رقم الطلب",
    "Estimated Time": "الوقت المتوقع",
    "Your order has been sent to the kitchen.": "تم إرسال طلبك إلى المطبخ.",
  },
};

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

  const t = (key: string): string => {
    return translations[language]?.[key] ?? key;
  };

  const getLocalName = (item: LocalizedItem): string => {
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

  const getLocalDescription = (item: LocalizedItem): string => {
    if (!item) return "";
    switch (language) {
      case "ku":
        return item.descriptionKu || item.descriptionEn || "";
      case "ar":
        return item.descriptionAr || item.descriptionEn || "";
      default:
        return item.descriptionEn || "";
    }
  };

  return { language, setLanguage, t, getLocalName, getLocalDescription, isRtl: language !== "en" };
}
