import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useLearner } from '@/hooks/learner-provider';
import { Icon, type IconName } from './icon';
export function Field({ label, icon, password = false, ...props }: TextInputProps & { label: string; icon?: IconName; password?: boolean }) {
  const t = useTheme(); const { fontsLoaded } = useLearner(); const [visible, setVisible] = useState(false); const [focused, setFocused] = useState(false);
  return <View style={{ gap: 6 }}><ThemedText style={{ fontSize: 13, lineHeight: 19, fontWeight: '600' }}>{label}</ThemedText>
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: focused ? t.primary : t.border, borderRadius: 12, minHeight: 50, paddingLeft: 14, gap: 11 }}>
      {icon && <Icon name={icon} size={19} />}<TextInput {...props} accessibilityLabel={label} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} secureTextEntry={password && !visible} placeholderTextColor={t.textSecondary}
        style={{ color: t.text, flex: 1, minWidth: 0, paddingVertical: 11, paddingRight: 8, fontSize: 16, fontFamily: fontsLoaded ? 'PlusJakartaSans_400Regular' : undefined }} />
      {password && <Pressable accessibilityRole="button" accessibilityLabel={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} accessibilityState={{ selected: visible }} onPress={() => setVisible(v => !v)} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}><Icon name={visible ? 'eyeOff' : 'eye'} size={19} /></Pressable>}
    </View>
  </View>;
}
