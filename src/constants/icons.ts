import {
    Bookmark,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    Compass,
    Filter,
    Home,
    Plus,
    Search,
    Settings,
    SlidersHorizontal,
    Star,
    User,
    WifiOff,
    X,
    type LucideIcon,
} from "lucide-react-native";

// Zentrale Registrierung aller Icons
export const ICONS = {
  search: Search,
  bookmark: Bookmark,
  compass: Compass,
  close: X,
  home: Home,
  settings: Settings,
  user: User,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  star: Star,
  plus: Plus,
  check: Check,
  clock: Clock,
  filter: Filter,
  sliders: SlidersHorizontal,
  wifiOff: WifiOff,
} as const;

// Erlaubte Icon-Namen automatisch ableiten
export type IconName = keyof typeof ICONS;

// Einheitlicher Icon-Typ
export type AppLucideIcon = LucideIcon;
