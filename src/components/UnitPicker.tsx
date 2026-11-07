import {
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './Typography';
import { colors, radius } from '../theme';
import { Language } from '../types';
import { UNITS } from '../units';

type Props = {
  visible: boolean;
  selected: string;
  language: Language;
  onSelect: (unit: string) => void;
  onClose: () => void;
};

export default function UnitPicker({ visible, selected, language, onSelect, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Unit</Text>
          <View style={styles.grid}>
            {UNITS.map((u) => (
              <Pressable
                key={u.key}
                style={[styles.option, selected === u.key && styles.selected]}
                onPress={() => onSelect(u.key)}
              >
                <Text style={[styles.optionText, selected === u.key && styles.selectedText]}>
                  {language === 'he' ? u.he : u.en}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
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
  sheet: { backgroundColor: colors.card, borderRadius: radius, padding: 16 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { fontSize: 15, color: colors.text },
  selectedText: { color: '#fff', fontWeight: '600' },
});
