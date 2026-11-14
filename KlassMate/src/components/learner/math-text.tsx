import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type MathTextProps = {
  children: string;
};

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Text key={index} style={styles.bold}>
          {part.slice(2, -2)}
        </Text>
      );
    }

    return part;
  });
}

function lineContent(line: string) {
  if (line.startsWith('### ')) {
    return { text: line.slice(4), heading: true, bullet: false };
  }
  if (line.startsWith('## ')) {
    return { text: line.slice(3), heading: true, bullet: false };
  }
  if (line.startsWith('# ')) {
    return { text: line.slice(2), heading: true, bullet: false };
  }
  if (line.startsWith('- ')) {
    return { text: line.slice(2), heading: false, bullet: true };
  }
  return { text: line, heading: false, bullet: false };
}

export function MathText({ children }: MathTextProps) {
  const lines = children.split('\n');

  return (
    <View style={styles.container}>
      {lines.map((line, index) => {
        const content = lineContent(line);

        return (
          <ThemedText
            key={index}
            type={content.heading ? 'smallBold' : 'default'}
            style={content.heading ? styles.heading : styles.paragraph}>
            {content.bullet ? '• ' : ''}
            {renderInline(content.text)}
          </ThemedText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  heading: {
    marginTop: Spacing.two,
  },
  paragraph: {},
  bold: {
    fontWeight: '700',
  },
});