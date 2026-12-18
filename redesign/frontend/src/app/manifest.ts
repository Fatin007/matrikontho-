import type { MetadataRoute } from "next";

// Lets a mother add the app to her phone's home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "মাতৃকণ্ঠ | Matrikontho",
    short_name: "মাতৃকণ্ঠ",
    description: "বাংলা ভয়েসে মাতৃস্বাস্থ্য ঝুঁকি স্ক্রিনিং ও রেফারেল সহায়ক",
    start_url: "/",
    display: "standalone",
    background_color: "#fff8f6",
    theme_color: "#9b3a6b",
    lang: "bn",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
