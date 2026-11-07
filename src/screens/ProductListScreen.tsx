import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { GROUPS } from '../catalog';
import Chip from '../components/Chip';
import { Text, TextInput } from '../components/Typography';
import { autoDir } from '../direction';
import { formatNutrient } from '../nutrition';
import { colors, radius } from '../theme';
import { Product } from '../types';

type Props = {
  products: Product[];
  onOpen: (id: string) => void;
  onAdd: () => void;
};

export default function ProductListScreen({ products, onOpen, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('All');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter(
        (p) =>
          group === 'All' ||
          (group === 'Mine' ? !p.group || p.updatedAt > p.createdAt : p.group === group),
      )
      .filter(
        (p) =>
          !q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, query, group]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ingredients</Text>
      <Text style={styles.subtitle}>
        The exact products you cook with, and their nutrition values
      </Text>

      <TextInput
        style={styles.search}
        placeholder="Search products…"
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        clearButtonMode="while-editing"
      />

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {['All', 'Mine', ...GROUPS].map((g) => (
            <Chip key={g} label={g} selected={group === g} onPress={() => setGroup(g)} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {products.length === 0 ? 'No products yet' : 'Nothing found'}
            </Text>
            <Text style={styles.emptyText}>
              Tap + and take a photo of a nutrition label to add a product.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => onOpen(item.id)}>
            <View style={styles.flex}>
              <Text style={[styles.cardTitle, autoDir(item.name)]}>{item.name}</Text>
              {!!item.brand && (
                <Text style={[styles.brand, autoDir(item.brand)]}>{item.brand}</Text>
              )}
            </View>
            <View style={styles.kcal}>
              <Text style={styles.kcalValue}>{formatNutrient(item.nutrition.calories)}</Text>
              <Text style={styles.kcalUnit}>kcal / 100{item.basis}</Text>
            </View>
          </Pressable>
        )}
      />

      <Pressable style={styles.fab} onPress={onAdd}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  title: { fontSize: 30, fontWeight: '700', color: colors.text, marginTop: 12 },
  subtitle: { color: colors.muted, marginBottom: 14 },
  search: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    marginBottom: 12,
  },
  chips: { paddingBottom: 4 },
  list: { paddingBottom: 100, flexGrow: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  flex: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  brand: { color: colors.muted, marginTop: 3 },
  kcal: { alignItems: 'flex-end', marginLeft: 12 },
  kcalValue: { fontSize: 18, fontWeight: '700', color: colors.primary },
  kcalUnit: { fontSize: 12, color: colors.muted },
  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  emptyText: { color: colors.muted, marginTop: 6, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: '#fff', fontSize: 32, lineHeight: 34 },
});
