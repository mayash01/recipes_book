import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Text } from './Typography';

export default function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.box, checked && styles.checked]}>
      {checked && <Text style={styles.tick}>✓</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  checked: { backgroundColor: colors.primary },
  tick: { color: '#fff', fontSize: 15, fontWeight: '700', lineHeight: 18 },
});
