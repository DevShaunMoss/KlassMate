import { ScrollView, StyleSheet } from 'react-native';
import { Button } from '@/components/learner/button';
import { Spacing } from '@/constants/theme';

export function SubjectPicker({ subjects, selected, onSelect }: {
  subjects: { id: string; title: string }[]; selected: string | null; onSelect: (id: string) => void;
}) {
  return <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.list}>
    {subjects.map((subject) => <Button key={subject.id} variant={selected === subject.id ? 'primary' : 'secondary'}
      accessibilityLabel={'Show ' + subject.title + (selected === subject.id ? ', currently selected' : '')}
      onPress={() => onSelect(subject.id)}>{subject.title}</Button>)}
  </ScrollView>;
}
const styles = StyleSheet.create({ list: { gap: Spacing.two, paddingBottom: Spacing.one } });
