import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius } from '../theme';
import { Ingredient, Language } from '../types';
import {
  amountRatio,
  compatibleUnits,
  displayAmount,
  formatQuantity,
  parseQuantity,
  unitLabel,
} from '../units';
import Chip from './Chip';
import { Text, TextInput } from './Typography';

type Props = {
  ingredient: Ingredient | null;
  language: Language;
  onApply: (factor: number) => void;
  onClose: () => void;
};

export default function ScaleByIngredient({ ingredient, language, onApply, onClose }: Props) {
  const [text, setText] = useState('');
  const [unit, setUnit] = useState('');

  useEffect(() => {
    if (ingredient) {
      setText('');
      setUnit(ingredient.unit);
    }
  }, [ingredient]);

  if (!ingredient || ingredient.quantity === null) return null;

  const have = parseQuantity(text);
  const factor =
    have !== null && have > 0
      ? amountRatio(have, unit, ingredient.quantity, ingredient.unit)
      : null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        {/* Inner Pressable stops taps on the card from closing it */}
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>Scale by ingredient</Text>
          <Text style={styles.text}>
            The recipe uses{' '}
            <Text style={styles.bold}>
              {displayAmount(ingredient.quantity, ingredient.unit, language)}
            </Text>{' '}
            of <Text style={styles.bold}>{ingredient.name}</Text>.
            {'\n'}How much do you have?
          </Text>

          <TextInput
            style={styles.input}
            placeholder={formatQuantity(ingredient.quantity)}
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            value={text}
            onChangeText={setText}
            autoFocus
          />

          {compatibleUnits(ingredient.unit).length > 1 && (
            <View style={styles.units}>
              {compatibleUnits(ingredient.unit).map((u) => (
                <Chip
                  key={u}
                  label={unitLabel(u, language)}
                  selected={unit === u}
                  onPress={() => setUnit(u)}
                />
              ))}
            </View>
          )}

          <Text style={styles.result}>
            {factor ? `All amounts × ${formatQuantity(factor)}` : ' '}
          </Text>

          <View style={styles.buttons}>
            <Pressable style={[styles.button, styles.cancel]} onPress={onClose}>
              <Text style={[styles.buttonText, styles.cancelText]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.button, !factor && styles.disabled]}
              disabled={!factor}
              onPress={() => factor && onApply(factor)}
            >
              <Text style={styles.buttonText}>Scale recipe</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: 24,
  },
  card: { backgroundColor: colors.card, borderRadius: radius, padding: 18 },
  title: { fontSize: 19, fontWeight: '700', color: colors.text, marginBottom: 8 },
  text: { fontSize: 16, lineHeight: 23, color: colors.text },
  bold: { fontWeight: '700' },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 20,
    color: colors.text,
    marginTop: 14,
    textAlign: 'center',
  },
  units: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  result: { color: colors.primary, fontWeight: '700', marginTop: 8, minHeight: 20 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  button: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancel: { backgroundColor: colors.primaryLight },
  disabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cancelText: { color: colors.primary },
});
