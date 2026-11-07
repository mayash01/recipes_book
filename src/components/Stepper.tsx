import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { colors } from '../theme';
import { formatQuantity } from '../units';

type Props = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
};

export default function Stepper({ value, onChange, min = 1 }: Props) {
  // From a fractional value (e.g. 2½ after scaling) step to the next whole number
  const down = Math.max(min, Number.isInteger(value) ? value - 1 : Math.floor(value));
  const up = Number.isInteger(value) ? value + 1 : Math.ceil(value);
  return (
    <View style={styles.row}>
      <Pressable
        style={[styles.button, value <= min && styles.disabled]}
        onPress={() => onChange(down)}
        disabled={value <= min}
        hitSlop={6}
      >
        <Text style={styles.buttonText}>−</Text>
      </Pressable>
      <Text style={styles.value}>{formatQuantity(value)}</Text>
      <Pressable style={styles.button} onPress={() => onChange(up)} hitSlop={6}>
        <Text style={styles.buttonText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
  buttonText: { color: colors.primary, fontSize: 22, fontWeight: '700', lineHeight: 24 },
  value: {
    minWidth: 40,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
});
