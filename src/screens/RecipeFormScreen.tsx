import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { showAlert } from '../alert';
import Chip from '../components/Chip';
import Stepper from '../components/Stepper';
import { Text, TextInput } from '../components/Typography';
import UnitPicker from '../components/UnitPicker';
import { hasHebrew, rowDir, textDir } from '../direction';
import { ImportedRecipe, importRecipeFromUrl } from '../importRecipe';
import { importRecipeFree } from '../recipePage';
import { suggestNames } from '../ingredientNames';
import { getApiKey } from '../storage';
import { colors, radius } from '../theme';
import { Ingredient, InstructionSection, Language, Product, Recipe, newId } from '../types';
import { parseQuantity, unitLabel } from '../units';

type Props = {
  initial: Recipe;
  isNew: boolean;
  categories: string[];
  products: Product[];
  // Ingredient names typed in earlier recipes, offered as suggestions
  customNames: string[];
  onCancel: () => void;
  onSave: (recipe: Recipe) => void;
};

type IngredientDraft = {
  id: string;
  name: string;
  qtyText: string;
  unit: string;
  productId: string | null;
};

const emptyDraft = (): IngredientDraft => ({
  id: newId(),
  name: '',
  qtyText: '',
  unit: 'g',
  productId: null,
});

const toDraft = (i: Ingredient): IngredientDraft => ({
  id: i.id,
  name: i.name,
  qtyText: i.quantity === null ? '' : String(Math.round(i.quantity * 1000) / 1000),
  unit: i.unit,
  productId: i.productId,
});

export default function RecipeFormScreen({
  initial,
  isNew,
  categories,
  products,
  customNames,
  onCancel,
  onSave,
}: Props) {
  const [title, setTitle] = useState(initial.title);
  const [language, setLanguage] = useState<Language>(initial.language);
  const [languageTouched, setLanguageTouched] = useState(!isNew);
  const [category, setCategory] = useState(initial.category);
  const [newCategory, setNewCategory] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [servings, setServings] = useState(initial.servings);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>(
    initial.ingredients.length ? initial.ingredients.map(toDraft) : [emptyDraft()],
  );
  const [sections, setSections] = useState<InstructionSection[]>(
    initial.sections.length ? initial.sections : [{ id: newId(), title: '', steps: [''] }],
  );
  const [sourceLink, setSourceLink] = useState(initial.sourceLink);
  const [notes, setNotes] = useState(initial.notes);
  const [unitPickerFor, setUnitPickerFor] = useState<string | null>(null);
  // The ingredient whose name is being typed, to show name suggestions under it
  const [typingName, setTypingName] = useState<string | null>(null);
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);

  const dir = textDir(language);
  const row = rowDir(language);

  const allCategories =
    categories.includes(category) || !category ? categories : [...categories, category];

  const changeTitle = (value: string) => {
    setTitle(value);
    // Switch new recipes to Hebrew layout automatically when typing in Hebrew
    if (!languageTouched) setLanguage(hasHebrew(value) ? 'he' : 'en');
  };

  const chooseLanguage = (value: Language) => {
    setLanguage(value);
    setLanguageTouched(true);
  };

  const updateIngredient = (id: string, changes: Partial<IngredientDraft>) =>
    setIngredients((list) => list.map((i) => (i.id === id ? { ...i, ...changes } : i)));

  const updateSection = (id: string, change: (s: InstructionSection) => InstructionSection) =>
    setSections((list) => list.map((s) => (s.id === id ? change(s) : s)));

  const addSection = () =>
    setSections((list) => [...list, { id: newId(), title: '', steps: [''] }]);

  const removeSection = (id: string) =>
    setSections((list) => (list.length > 1 ? list.filter((s) => s.id !== id) : list));

  const importFromLink = async () => {
    let url = importUrl.trim();
    if (!url.includes('.')) {
      showAlert('Paste a link', 'Copy the address of the recipe page and paste it here.');
      return;
    }
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    setImporting(true);
    try {
      let recipe: ImportedRecipe;
      try {
        // Free: reads the recipe data the site publishes for search engines
        recipe = await importRecipeFree(url, categories);
      } catch (freeError) {
        // Claude only as an optional backup, if a key was added in Settings
        const apiKey = await getApiKey();
        if (!apiKey) throw freeError;
        recipe = await importRecipeFromUrl(url, apiKey, categories, products);
      }
      setTitle(recipe.title);
      setLanguage(recipe.language);
      setLanguageTouched(true);
      setCategory(recipe.category);
      setServings(recipe.servings);
      setIngredients(
        recipe.ingredients.length ? recipe.ingredients.map(toDraft) : [emptyDraft()],
      );
      setSections(
        recipe.sections.length ? recipe.sections : [{ id: newId(), title: '', steps: [''] }],
      );
      setSourceLink(url);
      setNotes(recipe.notes);
      setImportUrl('');
      showAlert('Recipe imported ✓', 'Check it over, then tap Save.');
    } catch (error) {
      showAlert('Import failed', error instanceof Error ? error.message : String(error));
    } finally {
      setImporting(false);
    }
  };

  const confirmNewCategory = () => {
    const name = newCategory.trim();
    if (name) setCategory(name);
    setNewCategory('');
    setAddingCategory(false);
  };

  const save = () => {
    if (!title.trim()) {
      showAlert('Missing name', 'Please give the recipe a name.');
      return;
    }
    onSave({
      ...initial,
      title: title.trim(),
      language,
      category: category.trim() || 'Other',
      servings,
      ingredients: ingredients
        .filter((i) => i.name.trim())
        .map((i) => ({
          id: i.id,
          name: i.name.trim(),
          quantity: parseQuantity(i.qtyText),
          unit: i.unit,
          productId: i.productId,
        })),
      sections: sections
        .map((s) => ({ ...s, title: s.title.trim(), steps: s.steps.map((t) => t.trim()).filter(Boolean) }))
        .filter((s) => s.steps.length > 0 || s.title),
      sourceLink: sourceLink.trim(),
      notes: notes.trim(),
      updatedAt: Date.now(),
    });
  };

  const unitIngredient = ingredients.find((i) => i.id === unitPickerFor);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Pressable onPress={onCancel} hitSlop={12}>
          <Text style={styles.headerButton}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{isNew ? 'New Recipe' : 'Edit Recipe'}</Text>
        <Pressable onPress={save} hitSlop={12}>
          <Text style={[styles.headerButton, styles.bold]}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {isNew && (
          <View style={styles.importBox}>
            <Text style={styles.importTitle}>Import from a link</Text>
            <Text style={styles.importText}>
              Paste the address of a recipe page and everything below is filled in for you.
            </Text>
            {importing ? (
              <View style={styles.importing}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.importText}>  Reading the recipe… (up to a minute)</Text>
              </View>
            ) : (
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.flex]}
                  placeholder="https://…"
                  placeholderTextColor={colors.muted}
                  value={importUrl}
                  onChangeText={setImportUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  onSubmitEditing={importFromLink}
                />
                <Pressable style={styles.smallButton} onPress={importFromLink}>
                  <Text style={styles.smallButtonText}>Import</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        <Text style={styles.label}>Recipe language</Text>
        <View style={styles.chipWrap}>
          <Chip label="English" selected={language === 'en'} onPress={() => chooseLanguage('en')} />
          <Chip label="עברית" selected={language === 'he'} onPress={() => chooseLanguage('he')} />
        </View>

        <Text style={styles.label}>Recipe name</Text>
        <TextInput
          style={[styles.input, dir]}
          placeholder={language === 'he' ? 'למשל: שקשוקה של סבתא' : "e.g. Grandma's Shakshuka"}
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={changeTitle}
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.chipWrap}>
          {allCategories.map((c) => (
            <Chip
              key={c}
              label={c}
              selected={category === c}
              onPress={() => setCategory(category === c ? '' : c)}
            />
          ))}
          <Chip label="+ New" onPress={() => setAddingCategory(true)} />
        </View>
        {addingCategory && (
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.flex]}
              placeholder="New category name"
              placeholderTextColor={colors.muted}
              value={newCategory}
              onChangeText={setNewCategory}
              onSubmitEditing={confirmNewCategory}
              autoFocus
            />
            <Pressable style={styles.smallButton} onPress={confirmNewCategory}>
              <Text style={styles.smallButtonText}>Add</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.servingsRow}>
          <Text style={[styles.label, styles.noMargin]}>Servings</Text>
          <Stepper value={servings} onChange={setServings} />
        </View>

        <Text style={styles.label}>Ingredients</Text>
        <Text style={styles.hint}>
          Start typing a name to pick from the list. Choose the exact brand later, in cooking
          mode.
        </Text>
        {ingredients.map((ing) => {
          const suggestions = typingName === ing.id ? suggestNames(ing.name, products, customNames) : [];
          return (
            <View key={ing.id} style={styles.ingredientCard}>
              <View style={[styles.row, row]}>
                <TextInput
                  style={[styles.input, styles.qty]}
                  placeholder="Qty"
                  placeholderTextColor={colors.muted}
                  keyboardType="decimal-pad"
                  value={ing.qtyText}
                  onChangeText={(v) => updateIngredient(ing.id, { qtyText: v })}
                />
                <Pressable style={styles.unitButton} onPress={() => setUnitPickerFor(ing.id)}>
                  <Text style={styles.unitText}>{unitLabel(ing.unit, language) || '—'} ▾</Text>
                </Pressable>
                <TextInput
                  style={[styles.input, styles.flex, dir]}
                  placeholder={language === 'he' ? 'מרכיב' : 'Ingredient'}
                  placeholderTextColor={colors.muted}
                  value={ing.name}
                  onChangeText={(v) => updateIngredient(ing.id, { name: v })}
                  onFocus={() => setTypingName(ing.id)}
                  // Delay so a tap on a suggestion still registers
                  onBlur={() => setTimeout(() => setTypingName((id) => (id === ing.id ? null : id)), 250)}
                />
                <Pressable
                  hitSlop={8}
                  style={styles.remove}
                  onPress={() => setIngredients((list) => list.filter((i) => i.id !== ing.id))}
                >
                  <Text style={styles.removeText}>×</Text>
                </Pressable>
              </View>
              {suggestions.length > 0 && (
                <View style={[styles.suggestions, row]}>
                  {suggestions.map((n) => {
                    const label = language === 'he' && n.he ? n.he : n.en;
                    return (
                      <Pressable
                        key={n.en}
                        style={styles.suggestion}
                        onPress={() => {
                          updateIngredient(ing.id, { name: label });
                          setTypingName(null);
                        }}
                      >
                        <Text style={styles.suggestionText}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
        <Pressable
          style={styles.addRow}
          onPress={() =>
            setIngredients((list) => [
              ...list,
              { ...emptyDraft(), unit: list[list.length - 1]?.unit ?? 'g' },
            ])
          }
        >
          <Text style={styles.addRowText}>+ Add ingredient</Text>
        </Pressable>

        <Text style={styles.label}>Instructions</Text>
        {sections.map((section) => (
          <View key={section.id} style={sections.length > 1 && styles.sectionCard}>
            {sections.length > 1 && (
              <View style={[styles.row, row]}>
                <TextInput
                  style={[styles.input, styles.flex, styles.sectionTitle, dir]}
                  placeholder={language === 'he' ? 'שם החלק, למשל: בצק' : 'Part name, e.g. Dough'}
                  placeholderTextColor={colors.muted}
                  value={section.title}
                  onChangeText={(v) => updateSection(section.id, (s) => ({ ...s, title: v }))}
                />
                <Pressable hitSlop={8} style={styles.remove} onPress={() => removeSection(section.id)}>
                  <Text style={styles.removeText}>×</Text>
                </Pressable>
              </View>
            )}
            {section.steps.map((step, index) => (
              <View key={index} style={[styles.row, row, styles.alignTop]}>
                <Text style={[styles.stepNumber, dir]}>{index + 1}.</Text>
                <TextInput
                  style={[styles.input, styles.flex, styles.multiline, dir]}
                  placeholder={language === 'he' ? `שלב ${index + 1}` : `Step ${index + 1}`}
                  placeholderTextColor={colors.muted}
                  value={step}
                  onChangeText={(v) =>
                    updateSection(section.id, (s) => ({
                      ...s,
                      steps: s.steps.map((t, i) => (i === index ? v : t)),
                    }))
                  }
                  multiline
                />
                <Pressable
                  hitSlop={8}
                  style={styles.remove}
                  onPress={() =>
                    updateSection(section.id, (s) => ({
                      ...s,
                      steps: s.steps.filter((_, i) => i !== index),
                    }))
                  }
                >
                  <Text style={styles.removeText}>×</Text>
                </Pressable>
              </View>
            ))}
            <Pressable
              style={styles.addRow}
              onPress={() => updateSection(section.id, (s) => ({ ...s, steps: [...s.steps, ''] }))}
            >
              <Text style={styles.addRowText}>+ Add step</Text>
            </Pressable>
          </View>
        ))}
        <Pressable style={styles.addRow} onPress={addSection}>
          <Text style={styles.addRowText}>
            {sections.length > 1
              ? '+ Add another part'
              : '+ Split into parts (e.g. dough and filling)'}
          </Text>
        </Pressable>

        <Text style={styles.label}>Where is it from? (link)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://…"
          placeholderTextColor={colors.muted}
          value={sourceLink}
          onChangeText={setSourceLink}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />

        <Text style={styles.label}>Notes / comments</Text>
        <TextInput
          style={[styles.input, styles.notes, dir]}
          placeholder={
            language === 'he'
              ? 'למשל: מהמחברת של אמא, פחות סוכר בפעם הבאה…'
              : "e.g. From mom's notebook, use less sugar next time…"
          }
          placeholderTextColor={colors.muted}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Pressable style={styles.saveButton} onPress={save}>
          <Text style={styles.saveButtonText}>Save Recipe</Text>
        </Pressable>
      </ScrollView>

      <UnitPicker
        visible={!!unitIngredient}
        selected={unitIngredient?.unit ?? ''}
        language={language}
        onSelect={(unit) => {
          if (unitPickerFor) updateIngredient(unitPickerFor, { unit });
          setUnitPickerFor(null);
        }}
        onClose={() => setUnitPickerFor(null)}
      />

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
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
  bold: { fontWeight: '700' },
  content: { padding: 16, paddingBottom: 60 },
  importBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius,
    padding: 14,
    paddingBottom: 6,
  },
  importTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  importText: { color: colors.text, marginTop: 4, marginBottom: 10, lineHeight: 20 },
  importing: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: 18,
    marginBottom: 8,
  },
  noMargin: { marginTop: 0, marginBottom: 0 },
  hint: { color: colors.muted, marginTop: -4, marginBottom: 10, lineHeight: 19 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  servingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  alignTop: { alignItems: 'flex-start' },
  flex: { flex: 1 },
  ingredientCard: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 8,
  },
  qty: { width: 64, textAlign: 'center' },
  unitButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 11,
    backgroundColor: colors.background,
  },
  unitText: { color: colors.text, fontSize: 15 },
  suggestions: { flexWrap: 'wrap', gap: 6, paddingHorizontal: 2 },
  suggestion: {
    backgroundColor: colors.primaryLight,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  suggestionText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  sectionCard: {
    borderLeftWidth: 3,
    borderLeftColor: colors.primaryLight,
    paddingLeft: 10,
    marginBottom: 10,
  },
  sectionTitle: { fontWeight: '700' },
  multiline: { minHeight: 44, textAlignVertical: 'top' },
  notes: { minHeight: 90, textAlignVertical: 'top' },
  stepNumber: {
    width: 24,
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    paddingTop: 11,
  },
  remove: { paddingHorizontal: 4, paddingVertical: 6 },
  removeText: { fontSize: 24, color: colors.muted },
  addRow: { paddingVertical: 8 },
  addRowText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  smallButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  smallButtonText: { color: '#fff', fontWeight: '600' },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  saveButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
