import {
    Bookmark,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    Compass,
    Film,
    Filter,
    Home,
    Info,
    Minus,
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
  chevronDown: ChevronDown,
  star: Star,
  plus: Plus,
  minus: Minus,
  check: Check,
  clock: Clock,
  film: Film,
  filter: Filter,
  sliders: SlidersHorizontal,
  wifiOff: WifiOff,
  info: Info,
} as const;

// Erlaubte Icon-Namen automatisch ableiten
export type IconName = keyof typeof ICONS;

// Einheitlicher Icon-Typ
export type AppLucideIcon = LucideIcon;
