import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Typography';
import { autoDir } from '../direction';
import { formatNutrient } from '../nutrition';
import { colors, radius } from '../theme';
import { NUTRIENTS, Product } from '../types';

type Props = {
  product: Product;
  onBack: () => void;
  onEdit: () => void;
};

export default function ProductDetailScreen({ product, onBack, onEdit }: Props) {
  const extras = [
    product.gramsPerUnit ? `One piece ≈ ${product.gramsPerUnit} g` : null,
    product.gramsPerCup ? `1 cup ≈ ${product.gramsPerCup} g` : null,
  ].filter(Boolean);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={12}>
          <Text style={styles.headerButton}>‹ Back</Text>
        </Pressable>
        <Pressable onPress={onEdit} hitSlop={8} style={styles.editButton}>
          <Text style={styles.editText}>✎ Edit</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, autoDir(product.name)]}>{product.name}</Text>
        {!!product.brand && (
          <Text style={[styles.brand, autoDir(product.brand)]}>{product.brand}</Text>
        )}
        {!!product.group && <Text style={styles.badge}>{product.group}</Text>}

        <Text style={styles.section}>Nutrition per 100 {product.basis}</Text>
        <View style={styles.box}>
          <View style={styles.calories}>
            <Text style={styles.caloriesValue}>{formatNutrient(product.nutrition.calories)}</Text>
            <Text style={styles.caloriesUnit}>kcal</Text>
          </View>
          <View style={styles.grid}>
            {NUTRIENTS.filter((n) => n.key !== 'calories').map((n) => (
              <View key={n.key} style={styles.gridItem}>
                <Text style={styles.nutrientValue}>
                  {formatNutrient(product.nutrition[n.key])} {n.unit}
                </Text>
                <Text style={styles.nutrientLabel}>{n.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {extras.length > 0 && (
          <>
            <Text style={styles.section}>Measures</Text>
            <View style={styles.box}>
              {extras.map((line) => (
                <Text key={line} style={styles.text}>
                  {line}
                </Text>
              ))}
            </View>
          </>
        )}

        {!!product.notes && (
          <>
            <Text style={styles.section}>Notes</Text>
            <View style={styles.box}>
              <Text style={[styles.text, autoDir(product.notes)]}>{product.notes}</Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  headerButton: { color: colors.primary, fontSize: 17, fontWeight: '600' },
  editButton: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  editText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  brand: { fontSize: 16, color: colors.muted, marginTop: 4 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 10,
  },
  section: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: 24,
    marginBottom: 8,
  },
  box: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  text: { fontSize: 16, lineHeight: 24, color: colors.text },
  calories: { flexDirection: 'row', alignItems: 'baseline' },
  caloriesValue: { fontSize: 36, fontWeight: '800', color: colors.primary },
  caloriesUnit: { fontSize: 16, color: colors.muted, marginLeft: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  gridItem: { width: '33.33%', paddingVertical: 8 },
  nutrientValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  nutrientLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
