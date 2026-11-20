import { ICONS, type IconName } from "@/constants/icons";

interface AppIconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export default function AppIcon({
  name,
  size = 22,
  color = "#FFFFFF",
  strokeWidth = 2,
}: AppIconProps) {
  const Icon = ICONS[name];

  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}
