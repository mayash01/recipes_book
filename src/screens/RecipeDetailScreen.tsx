import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { confirmAction, showAlert } from '../alert';
import Chip from '../components/Chip';
import NutritionPanel from '../components/NutritionPanel';
import { Text } from '../components/Typography';
import { rowDir, textDir } from '../direction';
import { UNIT_SYSTEMS, UnitSystem, alternateAmount, amountInSystem, cupWeight } from '../convert';
import { resolveProductId } from '../ingredientNames';
import { computeNutrition } from '../nutrition';
import { loadSession, loadUnitSystem, saveUnitSystem } from '../storage';
import { colors, radius } from '../theme';
import { Ingredient, Product, Recipe } from '../types';
import { formatQuantity, unitLabel } from '../units';

type Props = {
  recipe: Recipe;
  products: Product[];
  onBack: () => void;
  onEdit: () => void;
  onCook: () => void;
  onDelete: () => void;
};

function toUrl(link: string) {
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

// The original recipe, read-only. Scaling, checking off and choosing products happen in cooking mode.
export default function RecipeDetailScreen({
  recipe,
  products,
  onBack,
  onEdit,
  onCook,
  onDelete,
}: Props) {
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('original');
  const [cooking, setCooking] = useState(false);
  const dir = textDir(recipe.language);
  const row = rowDir(recipe.language);

  useEffect(() => {
    loadSession(recipe.id).then((s) => setCooking(!!s));
    loadUnitSystem().then((s) => setUnitSystem(s as UnitSystem));
  }, [recipe.id]);

  const chooseUnitSystem = (system: UnitSystem) => {
    setUnitSystem(system);
    saveUnitSystem(system);
  };

  // Products from the last time it was cooked, otherwise ones matching the ingredient name
  const resolved = useMemo(
    () => ({
      ...recipe,
      ingredients: recipe.ingredients.map((ing) => ({
        ...ing,
        productId: resolveProductId(ing, products),
      })),
    }),
    [recipe, products],
  );
  const nutrition = useMemo(() => computeNutrition(resolved, products), [resolved, products]);
  const productOf = (ing: Ingredient) => products.find((p) => p.id === ing.productId);

  const amountText = (ing: Ingredient) =>
    ing.quantity === null
      ? unitLabel(ing.unit, recipe.language)
      : amountInSystem(
          ing.quantity,
          ing.unit,
          unitSystem,
          cupWeight(ing.name, productOf(ing)),
          recipe.language,
        );

  // Shown under the amount when viewing "as written": the same amount in grams / cups
  const secondAmount = (ing: Ingredient) =>
    ing.quantity === null || unitSystem !== 'original'
      ? null
      : alternateAmount(ing.quantity, ing.unit, cupWeight(ing.name, productOf(ing)), recipe.language);

  const openLink = async () => {
    const url = toUrl(recipe.sourceLink.trim());
    try {
      await Linking.openURL(url);
    } catch {
      showAlert('Could not open link', url);
    }
  };

  const confirmDelete = () =>
    confirmAction('Delete recipe?', `"${recipe.title}" will be removed.`, 'Delete', onDelete, true);

  const hasSource = !!recipe.sourceLink.trim() || !!recipe.notes.trim();
  const cookLog = [...recipe.cookLog].reverse();
  const hasSteps = recipe.sections.some((s) => s.steps.length > 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={12}>
          <Text style={styles.headerButton}>‹ Back</Text>
        </Pressable>
        <Pressable onPress={onEdit} hitSlop={8} style={styles.editButton}>
          <Text style={styles.editText}>✎ Edit recipe</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, dir]}>{recipe.title}</Text>
        <View style={[styles.metaRow, row]}>
          {!!recipe.category && <Text style={styles.badge}>{recipe.category}</Text>}
          <Text style={styles.meta}>Serves {formatQuantity(recipe.servings)}</Text>
        </View>

        <Pressable style={styles.cookButton} onPress={onCook}>
          <Text style={styles.cookText}>{cooking ? 'Continue cooking' : 'Start cooking'}</Text>
          <Text style={styles.cookHint}>
            Change servings, check things off, pick products and get a shopping list
          </Text>
        </Pressable>

        <Text style={styles.section}>Ingredients</Text>
        <View style={styles.unitRow}>
          {UNIT_SYSTEMS.map((u) => (
            <Chip
              key={u.key}
              label={u.label}
              selected={unitSystem === u.key}
              onPress={() => chooseUnitSystem(u.key)}
            />
          ))}
        </View>
        <View style={styles.box}>
          {recipe.ingredients.length === 0 && (
            <Text style={styles.muted}>No ingredients listed.</Text>
          )}
          {recipe.ingredients.map((ing, index) => (
            <View
              key={ing.id}
              style={[styles.ingredientRow, row, index < recipe.ingredients.length - 1 && styles.divider]}
            >
              <Text style={[styles.ingredientName, styles.flex, dir]}>{ing.name}</Text>
              <View style={styles.amountColumn}>
                <Text style={styles.ingredientAmount}>{amountText(ing)}</Text>
                {!!secondAmount(ing) && <Text style={styles.secondAmount}>{secondAmount(ing)}</Text>}
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.section}>Instructions</Text>
        <View style={styles.box}>
          {!hasSteps && <Text style={styles.muted}>No instructions yet.</Text>}
          {recipe.sections.map((section, si) => (
            <View key={section.id} style={si > 0 && styles.sectionGap}>
              {!!section.title && <Text style={[styles.partTitle, dir]}>{section.title}</Text>}
              {section.steps.map((step, index) => (
                <View key={index} style={[styles.stepRow, row]}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={[styles.stepText, dir]}>{step}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        {hasSource && (
          <>
            <Text style={styles.section}>Source & Notes</Text>
            <View style={styles.box}>
              {!!recipe.sourceLink.trim() && (
                <Pressable onPress={openLink}>
                  <Text style={styles.link} numberOfLines={2}>
                    🔗 {recipe.sourceLink}
                  </Text>
                </Pressable>
              )}
              {!!recipe.notes.trim() && (
                <Text style={[styles.notes, dir, !!recipe.sourceLink.trim() && { marginTop: 10 }]}>
                  {recipe.notes}
                </Text>
              )}
            </View>
          </>
        )}

        {cookLog.length > 0 && (
          <>
            <Text style={styles.section}>Cooking notes</Text>
            <View style={styles.box}>
              {cookLog.map((entry, index) => (
                <View
                  key={entry.id}
                  style={[styles.logEntry, index < cookLog.length - 1 && styles.divider]}
                >
                  <Text style={styles.logDate}>
                    {new Date(entry.date).toLocaleDateString()} · {formatQuantity(entry.servings)}{' '}
                    servings
                  </Text>
                  <Text style={[styles.notes, dir]}>{entry.notes}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={styles.section}>Nutrition</Text>
        <NutritionPanel
          nutrition={nutrition}
          baseServings={recipe.servings}
          emptyText='Tap "Start cooking" and choose a product for each ingredient to calculate calories and nutrition.'
          hint="Based on the products you chose the last time you cooked this."
        />

        <Pressable style={styles.deleteButton} onPress={confirmDelete}>
          <Text style={styles.deleteText}>Delete recipe</Text>
        </Pressable>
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
  unitRow: { flexDirection: 'row', flexWrap: 'wrap' },
  amountColumn: { alignItems: 'flex-end' },
  secondAmount: { fontSize: 12, color: colors.muted, marginTop: 3 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  metaRow: { alignItems: 'center', gap: 10, marginTop: 8 },
  meta: { color: colors.muted, fontSize: 15 },
  badge: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  cookButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 18,
  },
  cookText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  cookHint: { color: '#fff', opacity: 0.85, fontSize: 13, marginTop: 4, textAlign: 'center' },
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
  muted: { color: colors.muted, lineHeight: 20 },
  flex: { flex: 1 },
  ingredientRow: { alignItems: 'center', paddingVertical: 9, gap: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  ingredientName: { fontSize: 16, color: colors.text },
  ingredientAmount: { fontSize: 16, color: colors.primary, fontWeight: '600' },
  sectionGap: { marginTop: 10 },
  partTitle: { fontSize: 16, fontWeight: '700', color: colors.primary, marginBottom: 10 },
  stepRow: { marginBottom: 12, gap: 12 },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  stepText: { flex: 1, fontSize: 16, lineHeight: 23, color: colors.text },
  link: { color: colors.primary, fontSize: 16, textDecorationLine: 'underline' },
  notes: { fontSize: 16, lineHeight: 23, color: colors.text },
  logEntry: { paddingVertical: 8 },
  logDate: { fontSize: 13, color: colors.muted, marginBottom: 3 },
  deleteButton: { marginTop: 32, alignItems: 'center', padding: 12 },
  deleteText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
});
