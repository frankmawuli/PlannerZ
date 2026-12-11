import {
  Bell,
  CalendarHeart,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  Settings,
  Sparkles,
  Store,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { href: string; label: string; icon: LucideIcon }

export const MAIN_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-events", label: "My Events", icon: CalendarHeart },
  { href: "/ai-planner", label: "AI Planner", icon: Sparkles },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/explore-services", label: "Explore Services", icon: Store },
]

export const PREFERENCES_NAV: NavItem[] = [
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/help-support", label: "Help & Support", icon: LifeBuoy },
]
