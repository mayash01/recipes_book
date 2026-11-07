import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { showAlert } from '../alert';
import { rowDir, textDir } from '../direction';
import { colors, radius } from '../theme';
import { Language } from '../types';
import Checkbox from './Checkbox';
import { Text } from './Typography';

export type ShoppingItem = {
  id: string;
  name: string;
  amount: string;
  product: string;
};

type Props = {
  title: string;
  language: Language;
  items: ShoppingItem[];
  have: string[];
  onToggle: (id: string) => void;
  onClear: () => void;
};

async function shareText(title: string, text: string) {
  try {
    if (Platform.OS !== 'web') {
      await Share.share({ message: text });
    } else if (navigator.share) {
      // iPhone share sheet: WhatsApp, Notes, Messages…
      await navigator.share({ title, text });
    } else {
      await navigator.clipboard.writeText(text);
      showAlert('Copied', 'The shopping list was copied. Paste it anywhere.');
    }
  } catch (error) {
    if ((error as Error).name !== 'AbortError') {
      showAlert('Could not share', 'Please try again.');
    }
  }
}

export default function ShoppingList({ title, language, items, have, onToggle, onClear }: Props) {
  const toBuy = items.filter((i) => !have.includes(i.id));
  const inStock = items.filter((i) => have.includes(i.id));
  const dir = textDir(language);
  const row = rowDir(language);

  const share = () => {
    const lines = toBuy.map(
      (i) => `• ${[i.amount, i.name].filter(Boolean).join(' ')}${i.product ? ` (${i.product})` : ''}`,
    );
    shareText(title, `🛒 ${title}\n\n${lines.join('\n')}`);
  };

  const renderItem = (item: ShoppingItem, checked: boolean) => (
    <Pressable key={item.id} style={[styles.item, row]} onPress={() => onToggle(item.id)}>
      <Checkbox checked={checked} />
      <View style={styles.flex}>
        <Text style={[styles.name, dir, checked && styles.done]}>{item.name}</Text>
        {!!item.product && (
          <Text style={[styles.product, dir]} numberOfLines={1}>
            {item.product}
          </Text>
        )}
      </View>
      <Text style={[styles.amount, checked && styles.done]}>{item.amount}</Text>
    </Pressable>
  );

  if (items.length === 0) {
    return <Text style={styles.muted}>This recipe has no ingredients yet.</Text>;
  }

  return (
    <View>
      <Text style={styles.hint}>Check off what you already have at home.</Text>

      <Text style={styles.section}>To buy ({toBuy.length})</Text>
      <View style={styles.box}>
        {toBuy.length === 0 ? (
          <Text style={styles.muted}>You have everything! 🎉</Text>
        ) : (
          toBuy.map((i) => renderItem(i, false))
        )}
      </View>

      {toBuy.length > 0 && (
        <Pressable style={styles.shareButton} onPress={share}>
          <Text style={styles.shareText}>Share shopping list</Text>
        </Pressable>
      )}

      {inStock.length > 0 && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.section}>Already have ({inStock.length})</Text>
            <Pressable onPress={onClear} hitSlop={8}>
              <Text style={styles.clear}>Uncheck all</Text>
            </Pressable>
          </View>
          <View style={styles.box}>{inStock.map((i) => renderItem(i, true))}</View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hint: { color: colors.muted, marginTop: 4 },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  section: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: 20,
    marginBottom: 8,
  },
  clear: { color: colors.primary, fontWeight: '600' },
  box: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  item: { alignItems: 'center', paddingVertical: 11, gap: 12 },
  name: { fontSize: 16, color: colors.text },
  product: { fontSize: 13, color: colors.muted, marginTop: 2 },
  amount: { fontSize: 16, color: colors.primary, fontWeight: '700' },
  done: { color: colors.muted, textDecorationLine: 'line-through' },
  muted: { color: colors.muted, paddingVertical: 10 },
  shareButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  shareText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
