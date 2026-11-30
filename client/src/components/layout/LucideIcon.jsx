import React from "react";
import {
  BookOpen,
  Building2,
  CloudSun,
  Compass,
  Flame,
  Landmark,
  Mountain,
  Palmtree,
  Plane,
  PlaneTakeoff,
  Ship,
  Star,
  Sun,
  Tag,
  Tags,
  Umbrella,
  Waves,
  Zap,
} from "lucide-react";

const DYNAMIC_ICON_MAP = {
  "fa-bolt": Zap,
  "fa-sun": Sun,
  "fa-torii-gate": Landmark,
  "fa-plane-departure": PlaneTakeoff,
  "fa-plane": Plane,
  "fa-passport": BookOpen,
  "fa-fire": Flame,
  "fa-star": Star,
  "fa-tag": Tag,
  "fa-tags": Tags,
  "fa-mountain-sun": Mountain,
  "fa-ship": Ship,
  "fa-umbrella-beach": Umbrella,
  "fa-city": Building2,
  "fa-building": Building2,
  "fa-archway": Landmark,
  "fa-landmark": Landmark,
  "fa-water": Waves,
  "fa-cloud-sun": CloudSun,
  "fa-island-tropical": Palmtree,
  "fa-compass": Compass,
  zap: Zap,
  sun: Sun,
  landmark: Landmark,
  planetakeoff: PlaneTakeoff,
  plane: Plane,
  bookopen: BookOpen,
  flame: Flame,
  star: Star,
  tag: Tag,
  tags: Tags,
  mountain: Mountain,
  ship: Ship,
  umbrella: Umbrella,
  building2: Building2,
  waves: Waves,
  cloudsun: CloudSun,
  palmtree: Palmtree,
  compass: Compass,
};

/** Renders a Lucide icon from either a legacy Font Awesome name or Lucide key. */
export function DynamicIcon({ name, className = "w-4 h-4", ...props }) {
  const key = String(name || "").trim().toLowerCase();
  const IconComp = DYNAMIC_ICON_MAP[key] || Compass;
  return <IconComp className={className} {...props} />;
}

/** Crisp inline SVG brand logos (Facebook, Instagram, YouTube, TikTok, Apple). */
export function BrandLogo({ brand, className = "w-4 h-4" }) {
  switch (brand) {
    case "facebook":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.7v3h2.6v8h3.2z" />
        </svg>
      );
    case "instagram":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case "youtube":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V9.02a6.35 6.35 0 0 0-.96-.08 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.24 8.24 0 0 0 4.77 1.52V6.88c-.36 0-.7-.06-1.01-.19z" />
        </svg>
      );
    case "apple":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
        </svg>
      );
    default:
      return null;
  }
}
