import { I18nManager, type StyleProp, type ViewStyle } from 'react-native';
import * as Lucide from 'lucide-react-native';
import { colors } from '@/theme/tokens';
import { useAppRtl } from '@/theme/rtl-context';

export type IconName =
  | 'Home' | 'Search' | 'Calendar' | 'Clock' | 'MapPin' | 'Stethoscope'
  | 'Building2' | 'PawPrint' | 'Dog' | 'Cat' | 'Bird' | 'Rabbit' | 'Heart'
  | 'Star' | 'Bell' | 'User' | 'SlidersHorizontal' | 'Settings' | 'FileText'
  | 'ShieldCheck' | 'CheckCircle2' | 'AlertTriangle' | 'XCircle'
  | 'ChevronLeft' | 'ChevronRight' | 'ChevronDown' | 'Plus' | 'X'
  | 'Camera' | 'QrCode' | 'Share2' | 'Sparkles' | 'Paperclip' | 'Send'
  | 'Globe' | 'Phone' | 'Mail' | 'Lock' | 'Eye' | 'EyeOff' | 'Trash2' | 'Edit3'
  | 'Check' | 'HelpCircle' | 'LogOut' | 'RotateCcw' | 'ArrowUpDown'
  | 'Map' | 'List' | 'Download' | 'Copy' | 'Users' | 'Activity' | 'Scale'
  | 'Syringe' | 'Pill' | 'Utensils' | 'ShieldAlert' | 'ExternalLink'
  | 'FlaskConical' | 'BriefcaseMedical';

const iconMap: Record<IconName, Lucide.LucideIcon> = {
  Home: Lucide.Home,
  Search: Lucide.Search,
  Calendar: Lucide.Calendar,
  Clock: Lucide.Clock,
  MapPin: Lucide.MapPin,
  Stethoscope: Lucide.Stethoscope,
  Building2: Lucide.Building2,
  PawPrint: Lucide.PawPrint,
  Dog: Lucide.Dog,
  Cat: Lucide.Cat,
  Bird: Lucide.Bird,
  Rabbit: Lucide.Rabbit,
  Heart: Lucide.Heart,
  Star: Lucide.Star,
  Bell: Lucide.Bell,
  User: Lucide.User,
  SlidersHorizontal: Lucide.SlidersHorizontal,
  Settings: Lucide.Settings,
  FileText: Lucide.FileText,
  ShieldCheck: Lucide.ShieldCheck,
  CheckCircle2: Lucide.CheckCircle2,
  AlertTriangle: Lucide.AlertTriangle,
  XCircle: Lucide.XCircle,
  ChevronLeft: Lucide.ChevronLeft,
  ChevronRight: Lucide.ChevronRight,
  ChevronDown: Lucide.ChevronDown,
  Plus: Lucide.Plus,
  X: Lucide.X,
  Camera: Lucide.Camera,
  QrCode: Lucide.QrCode,
  Share2: Lucide.Share2,
  Sparkles: Lucide.Sparkles,
  Paperclip: Lucide.Paperclip,
  Send: Lucide.Send,
  Globe: Lucide.Globe,
  Phone: Lucide.Phone,
  Mail: Lucide.Mail,
  Lock: Lucide.Lock,
  Eye: Lucide.Eye,
  EyeOff: Lucide.EyeOff,
  Trash2: Lucide.Trash2,
  Edit3: Lucide.Edit3,
  Check: Lucide.Check,
  HelpCircle: Lucide.HelpCircle,
  LogOut: Lucide.LogOut,
  RotateCcw: Lucide.RotateCcw,
  ArrowUpDown: Lucide.ArrowUpDown,
  Map: Lucide.Map,
  List: Lucide.List,
  Download: Lucide.Download,
  Copy: Lucide.Copy,
  Users: Lucide.Users,
  Activity: Lucide.Activity,
  Scale: Lucide.Scale,
  Syringe: Lucide.Syringe,
  Pill: Lucide.Pill,
  Utensils: Lucide.Utensils,
  ShieldAlert: Lucide.ShieldAlert,
  ExternalLink: Lucide.ExternalLink,
  FlaskConical: Lucide.FlaskConical,
  BriefcaseMedical: Lucide.BriefcaseMedical,
};

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  filled?: boolean;
  flipInRTL?: boolean;
  rtl?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Icon({
  name,
  size = 20,
  color = colors.text.primary,
  strokeWidth = 1.75,
  filled = false,
  flipInRTL = false,
  rtl,
  style,
}: IconProps) {
  const appRtl = useAppRtl();
  const effectiveRtl = rtl ?? (appRtl.isRTL || I18nManager.isRTL);
  const Component = iconMap[name];
  return (
    <Component
      size={size}
      color={color}
      fill={filled ? color : 'none'}
      strokeWidth={strokeWidth}
      style={[
        style,
        flipInRTL && effectiveRtl ? { transform: [{ scaleX: -1 }] } : undefined,
      ]}
    />
  );
}
