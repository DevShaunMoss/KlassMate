import '@/global.css';
export const Colors = {
  light: {
    text: '#142D36', background: '#FFFFFF', textSecondary: '#52686F', border: '#D2DDDF',
    primary: '#087F8C', primaryPressed: '#066D78', primaryLight: '#EAF5F5',
    backgroundElement: '#F2F9F9', backgroundSelected: '#EAF5F5', onPrimary: '#FFFFFF',
    activeBorder: '#89B9BF', gold: '#F2AE3D', success: '#066D78', successBackground: '#F2F9F9',
    warning: '#855022', warningBackground: '#FFF5E8', danger: '#B42318', dangerBackground: '#FFF1F0',
  },
  dark: {
    text: '#F1F5F7', background: '#192B34', textSecondary: '#B8C8CE', border: '#3A5059',
    primary: '#45C4CE', primaryPressed: '#74D6DD', primaryLight: '#203F48',
    backgroundElement: '#1D3740', backgroundSelected: '#203F48', onPrimary: '#0D252B',
    activeBorder: '#407980', gold: '#F2AE3D', success: '#74D6DD', successBackground: '#1D3740',
    warning: '#F0BC83', warningBackground: '#3B3028', danger: '#FFB4AB', dangerBackground: '#422E33',
  },
} as const;
export type ThemeColor = keyof typeof Colors.light;
export const Fonts = { sans: 'PlusJakartaSans_400Regular', serif: 'serif', rounded: 'PlusJakartaSans_600SemiBold', mono: 'monospace' };
export const Spacing = { half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64 } as const;
export const BottomTabInset = 72;
export const MaxContentWidth = 600;
