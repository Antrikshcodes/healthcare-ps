import {
  LayoutDashboard,
  FolderHeart,
  CalendarDays,
  Pill,
  Sparkles,
  Settings,
} from "lucide-react";
export const navigation = [
  { href: "/dashboard", title: "Overview", icon: LayoutDashboard },
  { href: "/records", title: "Health Records", icon: FolderHeart },
  { href: "/appointments", title: "Appointments", icon: CalendarDays },
  { href: "/medications", title: "Medications", icon: Pill },
  { href: "/assistant", title: "AI Health Assistant", icon: Sparkles },
  { href: "/settings", title: "Settings", icon: Settings },
] as const;
