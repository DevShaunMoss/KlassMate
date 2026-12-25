import {
  ArrowLeft, ArrowRight, AtSign, Atom, BadgeCheck, BookMarked, BookOpen, BookOpenCheck,
  CalendarDays, Calculator, ChartNoAxesColumn, Check, ChevronDown, ChevronRight, ChevronUp,
  CircleCheck, CircleHelp, CirclePlay, CircleX, ClipboardList, Eye, EyeOff, FlaskConical,
  GraduationCap, History, Info, Landmark, LayoutGrid, Lightbulb, List, ListChecks,
  LockKeyhole, LogOut, Mail, Moon, NotebookText, PencilLine, Rocket, RotateCcw,
  Smartphone, Sprout, Sun, SunMoon, Target, Type, UserRound, X,
} from 'lucide-react-native';
import { useTheme } from '@/hooks/use-theme';
const icons = { back: ArrowLeft, forward: ArrowRight, at: AtSign, atom: Atom, badge: BadgeCheck,
  bookmark: BookMarked, book: BookOpen, reading: BookOpenCheck, calendar: CalendarDays,
  calculator: Calculator, progress: ChartNoAxesColumn, check: Check, down: ChevronDown,
  chevron: ChevronRight, up: ChevronUp, correct: CircleCheck, help: CircleHelp, play: CirclePlay,
  wrong: CircleX, clipboard: ClipboardList, eye: Eye, eyeOff: EyeOff, flask: FlaskConical,
  graduation: GraduationCap, history: History, info: Info, civic: Landmark, grid: LayoutGrid,
  idea: Lightbulb, list: List, quiz: ListChecks, lock: LockKeyhole, logout: LogOut, mail: Mail,
  moon: Moon, notes: NotebookText, edit: PencilLine, rocket: Rocket, retry: RotateCcw,
  phone: Smartphone, sprout: Sprout, sun: Sun, appearance: SunMoon, target: Target, type: Type, user: UserRound, close: X };
export type IconName = keyof typeof icons;
export function Icon({ name, size = 21, color, strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const theme = useTheme(); const Component = icons[name];
  return <Component size={size} color={color ?? theme.primary} strokeWidth={strokeWidth} accessible={false} />;
}
export function subjectIcon(title: string): IconName {
  return ({ Physics: 'atom', Biology: 'sprout', Chemistry: 'flask', Mathematics: 'calculator', 'Civic Education': 'civic' } as Record<string, IconName>)[title] ?? 'book';
}
