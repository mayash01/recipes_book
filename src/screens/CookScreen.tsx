import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Checkbox from '../components/Checkbox';
import Chip from '../components/Chip';
import NutritionPanel from '../components/NutritionPanel';
import ProductPicker from '../components/ProductPicker';
import ScaleByIngredient from '../components/ScaleByIngredient';
import ShoppingList, { ShoppingItem } from '../components/ShoppingList';
import Stepper from '../components/Stepper';
import { Text, TextInput } from '../components/Typography';
import { autoDir, rowDir, textDir } from '../direction';
import { UNIT_SYSTEMS, UnitSystem, alternateAmount, amountInSystem, cupWeight } from '../convert';
import { resolveProductId } from '../ingredientNames';
import { computeNutrition } from '../nutrition';
import { CookSession, loadSession, loadUnitSystem, saveSession, saveUnitSystem } from '../storage';
import { colors, radius } from '../theme';
import { Ingredient, Product, Recipe } from '../types';
import { displayAmount, formatQuantity, unitLabel } from '../units';

type Props = {
  recipe: Recipe;
  products: Product[];
  onCreateProduct: (product: Product) => void;
  // Leaves cooking mode but keeps progress for next time
  onExit: () => void;
  onFinish: (notes: string, servings: number, chosen: Record<string, string | null>) => void;
};

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export default function CookScreen({ recipe, products, onCreateProduct, onExit, onFinish }: Props) {
  const [session, setSession] = useState<CookSession | null>(null);
  const [view, setView] = useState<'cook' | 'shopping'>('cook');
  const [scaling, setScaling] = useState<Ingredient | null>(null);
  const [pickingFor, setPickingFor] = useState<Ingredient | null>(null);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('original');
  const [finishing, setFinishing] = useState(false);
  const [notes, setNotes] = useState('');
  const dir = textDir(recipe.language);
  const row = rowDir(recipe.language);

  useEffect(() => {
    loadSession(recipe.id).then((saved) =>
      setSession(
        saved ?? {
          factor: 1,
          scaledBy: null,
          ingredients: [],
          steps: [],
          have: [],
          // Start from the products used last time (or ones matching the name)
          products: Object.fromEntries(
            recipe.ingredients.map((ing) => [ing.id, resolveProductId(ing, products)]),
          ),
        },
      ),
    );
    loadUnitSystem().then((s) => setUnitSystem(s as UnitSystem));
  }, [recipe.id]);

  const update = (changes: Partial<CookSession>) => {
    if (!session) return;
    const next = { ...session, ...changes };
    setSession(next);
    saveSession(recipe.id, next);
  };

  const chooseUnitSystem = (system: UnitSystem) => {
    setUnitSystem(system);
    saveUnitSystem(system);
  };

  const factor = session?.factor ?? 1;
  const servings = recipe.servings * factor;
  const chosenId = (ing: Ingredient) =>
    session && ing.id in session.products ? session.products[ing.id] : resolveProductId(ing, products);
  const productOf = (ing: Ingredient) => products.find((p) => p.id === chosenId(ing));

  // The recipe with this time's products, for nutrition
  const cooked = useMemo(
    () => ({
      ...recipe,
      ingredients: recipe.ingredients.map((ing) => ({ ...ing, productId: chosenId(ing) })),
    }),
    [recipe, products, session?.products],
  );
  const nutrition = useMemo(() => computeNutrition(cooked, products), [cooked, products]);

  if (!session) return null;

  const scaleByIngredient = (newFactor: number) => {
    if (scaling?.quantity != null) {
      update({
        factor: newFactor,
        scaledBy: {
          name: scaling.name,
          amount: displayAmount(scaling.quantity * newFactor, scaling.unit, recipe.language),
        },
      });
    }
    setScaling(null);
  };

  const amountText = (ing: Ingredient) =>
    ing.quantity === null
      ? unitLabel(ing.unit, recipe.language)
      : amountInSystem(
          ing.quantity * factor,
          ing.unit,
          unitSystem,
          cupWeight(ing.name, productOf(ing)),
          recipe.language,
        );

  const secondAmount = (ing: Ingredient) =>
    ing.quantity === null || unitSystem !== 'original'
      ? null
      : alternateAmount(
          ing.quantity * factor,
          ing.unit,
          cupWeight(ing.name, productOf(ing)),
          recipe.language,
        );

  const productLabel = (ing: Ingredient) => {
    const product = productOf(ing);
    return product ? `${product.name}${product.brand ? ` · ${product.brand}` : ''}` : '';
  };

  const shoppingItems: ShoppingItem[] = recipe.ingredients.map((ing) => ({
    id: ing.id,
    name: ing.name,
    amount: amountText(ing),
    product: productLabel(ing),
  }));
  const toBuyCount = shoppingItems.filter((i) => !session.have.includes(i.id)).length;
  const started = session.ingredients.length > 0 || session.steps.length > 0;

  const finish = () => {
    const chosen = Object.fromEntries(recipe.ingredients.map((ing) => [ing.id, chosenId(ing)]));
    onFinish(notes.trim(), servings, chosen);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onExit} hitSlop={12}>
          <Text style={styles.headerButton}>‹ Recipe</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Cooking</Text>
        <Pressable onPress={() => setFinishing(true)} hitSlop={8} style={styles.finishPill}>
          <Text style={styles.finishPillText}>Finish</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, dir]}>{recipe.title}</Text>

        <View style={styles.servingsBox}>
          <View style={styles.flex}>
            <Text style={styles.servingsLabel}>Servings</Text>
            {factor !== 1 && (
              <Pressable onPress={() => update({ factor: 1, scaledBy: null })} hitSlop={8}>
                <Text style={styles.reset}>Reset to {recipe.servings}</Text>
              </Pressable>
            )}
          </View>
          <Stepper
            value={Math.round(servings * 100) / 100}
            onChange={(v) => update({ factor: v / recipe.servings, scaledBy: null })}
          />
        </View>

        {session.scaledBy && (
          <View style={styles.scaledBanner}>
            <Text style={styles.scaledText}>
              Scaled for {session.scaledBy.amount} {session.scaledBy.name} (× {formatQuantity(factor)})
            </Text>
          </View>
        )}

        <View style={styles.tabs}>
          <Pressable
            style={[styles.tab, view === 'cook' && styles.tabActive]}
            onPress={() => setView('cook')}
          >
            <Text style={[styles.tabText, view === 'cook' && styles.tabTextActive]}>Cook</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, view === 'shopping' && styles.tabActive]}
            onPress={() => setView('shopping')}
          >
            <Text style={[styles.tabText, view === 'shopping' && styles.tabTextActive]}>
              Shopping list{toBuyCount ? ` (${toBuyCount})` : ''}
            </Text>
          </Pressable>
        </View>

        {view === 'shopping' ? (
          <ShoppingList
            title={recipe.title}
            language={recipe.language}
            items={shoppingItems}
            have={session.have}
            onToggle={(id) => update({ have: toggle(session.have, id) })}
            onClear={() => update({ have: [] })}
          />
        ) : (
          <>
            <View style={styles.sectionRow}>
              <Text style={styles.section}>Ingredients</Text>
              {started && (
                <Pressable onPress={() => update({ ingredients: [], steps: [] })} hitSlop={8}>
                  <Text style={styles.clear}>Uncheck all</Text>
                </Pressable>
              )}
            </View>
            <Text style={styles.hint}>
              Check things off as you go. Tap an amount to scale by how much you have, and
              "Product" to choose the exact brand you're using.
            </Text>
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
              {recipe.ingredients.map((ing, index) => {
                const done = session.ingredients.includes(ing.id);
                const product = productLabel(ing);
                return (
                  <View
                    key={ing.id}
                    style={[
                      styles.ingredientRow,
                      row,
                      index < recipe.ingredients.length - 1 && styles.divider,
                    ]}
                  >
                    <Pressable
                      hitSlop={8}
                      onPress={() => update({ ingredients: toggle(session.ingredients, ing.id) })}
                    >
                      <Checkbox checked={done} />
                    </Pressable>
                    <View style={styles.flex}>
                      <Pressable
                        onPress={() => update({ ingredients: toggle(session.ingredients, ing.id) })}
                      >
                        <Text style={[styles.ingredientName, dir, done && styles.done]}>
                          {ing.name}
                        </Text>
                      </Pressable>
                      <Pressable onPress={() => setPickingFor(ing)} hitSlop={6}>
                        <Text
                          style={[styles.productLine, dir, !product && styles.productEmpty]}
                          numberOfLines={1}
                        >
                          Product: {product || 'choose'} ▾
                        </Text>
                      </Pressable>
                    </View>
                    <View style={styles.amountColumn}>
                      <Pressable
                        disabled={ing.quantity === null}
                        onPress={() => setScaling(ing)}
                        hitSlop={8}
                        style={ing.quantity !== null && styles.amountPill}
                      >
                        <Text style={[styles.ingredientAmount, done && styles.done]}>
                          {amountText(ing)}
                        </Text>
                      </Pressable>
                      {!!secondAmount(ing) && (
                        <Text style={styles.secondAmount}>{secondAmount(ing)}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>

            <Text style={styles.section}>Instructions</Text>
            <View style={styles.box}>
              {recipe.sections.every((s) => s.steps.length === 0) && (
                <Text style={styles.muted}>No instructions yet.</Text>
              )}
              {recipe.sections.map((section, si) => (
                <View key={section.id} style={si > 0 && styles.sectionGap}>
                  {!!section.title && <Text style={[styles.partTitle, dir]}>{section.title}</Text>}
                  {section.steps.map((step, index) => {
                    const key = `${si}-${index}`;
                    const done = session.steps.includes(key);
                    return (
                      <Pressable
                        key={key}
                        style={[styles.stepRow, row]}
                        onPress={() => update({ steps: toggle(session.steps, key) })}
                      >
                        <View style={[styles.stepNumber, done && styles.stepDone]}>
                          <Text style={styles.stepNumberText}>{done ? '✓' : index + 1}</Text>
                        </View>
                        <Text style={[styles.stepText, dir, done && styles.done]}>{step}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <Text style={styles.section}>Nutrition this time</Text>
            <NutritionPanel
              nutrition={nutrition}
              baseServings={recipe.servings}
              factor={factor}
              emptyText='Tap "Product" under an ingredient to choose what you are using — calories and nutrition are calculated from it.'
            />

            <Pressable style={styles.finishButton} onPress={() => setFinishing(true)}>
              <Text style={styles.finishText}>Finish cooking</Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      <ScaleByIngredient
        ingredient={scaling}
        language={recipe.language}
        onApply={scaleByIngredient}
        onClose={() => setScaling(null)}
      />

      <ProductPicker
        visible={!!pickingFor}
        products={products}
        ingredientName={pickingFor?.name ?? ''}
        onPick={(productId) => {
          if (pickingFor) update({ products: { ...session.products, [pickingFor.id]: productId } });
          setPickingFor(null);
        }}
        onCreate={(product) => {
          onCreateProduct(product);
          if (pickingFor) update({ products: { ...session.products, [pickingFor.id]: product.id } });
          setPickingFor(null);
        }}
        onClose={() => setPickingFor(null)}
      />

      <Modal visible={finishing} transparent animationType="fade" onRequestClose={() => setFinishing(false)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Finish cooking</Text>
            <Text style={styles.dialogText}>
              Anything you did differently this time? It's saved under "Cooking notes" on the
              recipe.
            </Text>
            <TextInput
              style={[styles.notesInput, notes ? autoDir(notes) : dir]}
              placeholder="e.g. Used half the sugar, baked 5 minutes longer"
              placeholderTextColor={colors.muted}
              value={notes}
              onChangeText={setNotes}
              multiline
              autoFocus
            />
            <Pressable style={styles.finishButton} onPress={finish}>
              <Text style={styles.finishText}>{notes.trim() ? 'Save & finish' : 'Finish without notes'}</Text>
            </Pressable>
            <Pressable style={styles.cancel} onPress={() => setFinishing(false)}>
              <Text style={styles.cancelText}>Keep cooking</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  finishPill: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  finishPillText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  servingsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 14,
  },
  servingsLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
  reset: { color: colors.primary, fontSize: 13, marginTop: 3 },
  scaledBanner: {
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  scaledText: { color: colors.primary, fontWeight: '700' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 4,
    marginTop: 18,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: colors.card },
  tabText: { color: colors.muted, fontSize: 15 },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  section: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 24, marginBottom: 8 },
  clear: { color: colors.primary, fontWeight: '600' },
  hint: { color: colors.muted, fontSize: 13, marginTop: -4, marginBottom: 8, lineHeight: 18 },
  unitRow: { flexDirection: 'row', flexWrap: 'wrap' },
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
  productLine: { fontSize: 13, color: colors.primary, marginTop: 3 },
  productEmpty: { color: colors.muted },
  amountColumn: { alignItems: 'flex-end' },
  amountPill: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ingredientAmount: { fontSize: 16, color: colors.primary, fontWeight: '600' },
  secondAmount: { fontSize: 12, color: colors.muted, marginTop: 3 },
  done: { color: colors.muted, textDecorationLine: 'line-through' },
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
  stepDone: { backgroundColor: colors.muted },
  stepNumberText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  stepText: { flex: 1, fontSize: 16, lineHeight: 23, color: colors.text },
  finishButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  finishText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 58, 64, 0.35)',
    justifyContent: 'center',
    padding: 20,
  },
  dialog: { backgroundColor: colors.background, borderRadius: radius, padding: 18 },
  dialogTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  dialogText: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6 },
  notesInput: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    fontSize: 16,
    color: colors.text,
    minHeight: 110,
    textAlignVertical: 'top',
    marginTop: 14,
  },
  cancel: { alignItems: 'center', padding: 12, marginTop: 4 },
  cancelText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
});
