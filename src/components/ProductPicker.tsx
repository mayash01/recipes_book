import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Text, TextInput } from './Typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { autoDir } from '../direction';
import { formatNutrient } from '../nutrition';
import ProductFormScreen from '../screens/ProductFormScreen';
import { colors, radius } from '../theme';
import { Product, emptyProduct } from '../types';

type Props = {
  visible: boolean;
  products: Product[];
  ingredientName: string;
  onPick: (productId: string | null) => void;
  onCreate: (product: Product) => void;
  onClose: () => void;
};

export default function ProductPicker({
  visible,
  products,
  ingredientName,
  onPick,
  onCreate,
  onClose,
}: Props) {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (visible) {
      setQuery(ingredientName);
      setCreating(false);
    }
  }, [visible]);

  const visibleProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q),
    );
    // Fall back to the full list when the ingredient name matches nothing
    return [...(matches.length ? matches : products)].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [products, query]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        {creating ? (
          <ProductFormScreen
            initial={emptyProduct(ingredientName)}
            isNew
            onCancel={() => setCreating(false)}
            onSave={onCreate}
          />
        ) : (
          <View style={styles.container}>
            <View style={styles.header}>
              <Pressable onPress={onClose} hitSlop={12}>
                <Text style={styles.headerButton}>Cancel</Text>
              </Pressable>
              <Text style={styles.headerTitle}>Which product?</Text>
              <Pressable onPress={() => onPick(null)} hitSlop={12}>
                <Text style={styles.headerButton}>None</Text>
              </Pressable>
            </View>

            <View style={styles.body}>
              <Pressable style={styles.newButton} onPress={() => setCreating(true)}>
                <Text style={styles.newButtonText}>+ New product (scan label)</Text>
              </Pressable>

              <TextInput
                style={[styles.search, autoDir(query)]}
                placeholder="Search your products…"
                placeholderTextColor={colors.muted}
                value={query}
                onChangeText={setQuery}
                clearButtonMode="while-editing"
              />

              <FlatList
                data={visibleProducts}
                keyExtractor={(p) => p.id}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <Text style={styles.empty}>
                    No saved products yet. Add one with the button above.
                  </Text>
                }
                renderItem={({ item }) => (
                  <Pressable style={styles.card} onPress={() => onPick(item.id)}>
                    <View style={styles.flex}>
                      <Text style={[styles.cardTitle, autoDir(item.name)]}>{item.name}</Text>
                      {!!item.brand && (
                        <Text style={[styles.brand, autoDir(item.brand)]}>{item.brand}</Text>
                      )}
                    </View>
                    <Text style={styles.kcal}>
                      {formatNutrient(item.nutrition.calories)} kcal/100{item.basis}
                    </Text>
                  </Pressable>
                )}
              />
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  headerButton: { color: colors.primary, fontSize: 17 },
  body: { flex: 1, padding: 16 },
  newButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  newButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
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
  empty: { color: colors.muted, textAlign: 'center', marginTop: 30 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  flex: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  brand: { color: colors.muted, marginTop: 2 },
  kcal: { color: colors.primary, fontWeight: '600', marginLeft: 10 },
});
