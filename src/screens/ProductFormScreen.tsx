import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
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
import { Text, TextInput } from '../components/Typography';
import { confirmAction, showAlert } from '../alert';
import Chip from '../components/Chip';
import { autoDir } from '../direction';
import { scanLabelFree } from '../labelOcr';
import { ScannedLabel, scanNutritionLabel } from '../scan';
import { getApiKey } from '../storage';
import { colors, radius } from '../theme';
import { NUTRIENTS, NutrientKey, Nutrition, Product } from '../types';
import { parseQuantity } from '../units';

type Props = {
  initial: Product;
  isNew: boolean;
  onCancel: () => void;
  onSave: (product: Product) => void;
  onDelete?: () => void;
};

const toText = (n: number | null) => (n === null ? '' : String(n));

function nutritionToText(n: Nutrition) {
  return Object.fromEntries(
    NUTRIENTS.map(({ key }) => [key, toText(n[key])]),
  ) as Record<NutrientKey, string>;
}

export default function ProductFormScreen({
  initial,
  isNew,
  onCancel,
  onSave,
  onDelete,
}: Props) {
  const [name, setName] = useState(initial.name);
  const [brand, setBrand] = useState(initial.brand);
  const [notes, setNotes] = useState(initial.notes);
  const [basis, setBasis] = useState(initial.basis);
  const [gramsPerUnit, setGramsPerUnit] = useState(toText(initial.gramsPerUnit));
  const [gramsPerCup, setGramsPerCup] = useState(toText(initial.gramsPerCup ?? null));
  const [values, setValues] = useState(nutritionToText(initial.nutrition));
  const [scanning, setScanning] = useState(false);

  const scan = async (source: 'camera' | 'library') => {
    let result: ImagePicker.ImagePickerResult;
    if (source === 'camera' && Platform.OS !== 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        showAlert('Camera access needed', 'Allow camera access in your phone settings.');
        return;
      }
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true });
    } else {
      // In Safari this offers both "Take Photo" and "Photo Library"
      result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true });
    }
    if (result.canceled) return;

    setScanning(true);
    try {
      // Big enough for small print, small enough to read quickly
      const image = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1800 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true },
      );
      const base64 = image.base64 ?? image.uri.split(',')[1];
      let message = 'Please check the values before saving.';
      let label: ScannedLabel | null = null;
      let partial: ScannedLabel | null = null;

      // Free, on-phone reading first
      if (Platform.OS === 'web') {
        const free = await scanLabelFree(`data:image/jpeg;base64,${base64}`);
        if (free.found >= 4) label = free.label;
        else if (free.found > 0) partial = free.label;
      }
      // Claude only as an optional backup, if a key was added in Settings
      if (!label) {
        const apiKey = await getApiKey();
        if (apiKey) {
          label = await scanNutritionLabel(base64, apiKey);
        } else if (partial) {
          label = partial;
          message =
            'Only some values could be read — fill in the rest by hand. A sharp, straight-on photo of just the table works best.';
        } else {
          throw new Error(
            "The values couldn't be read. Try a sharp photo, straight on, with only the nutrition table in the frame.",
          );
        }
      }
      if (label.name && !name.trim()) setName(label.name);
      if (label.brand && !brand.trim()) setBrand(label.brand);
      setBasis(label.basis);
      setValues(nutritionToText(label.nutrition));
      showAlert('Label scanned ✓', message);
    } catch (error) {
      showAlert('Scan failed', error instanceof Error ? error.message : String(error));
    } finally {
      setScanning(false);
    }
  };

  const save = () => {
    if (!name.trim()) {
      showAlert('Missing name', 'Please give the product a name.');
      return;
    }
    const nutrition = Object.fromEntries(
      NUTRIENTS.map(({ key }) => [key, parseQuantity(values[key])]),
    ) as Nutrition;
    onSave({
      ...initial,
      name: name.trim(),
      brand: brand.trim(),
      notes: notes.trim(),
      basis,
      gramsPerUnit: parseQuantity(gramsPerUnit),
      gramsPerCup: parseQuantity(gramsPerCup),
      nutrition,
      updatedAt: Date.now(),
    });
  };

  const confirmDelete = () =>
    onDelete &&
    confirmAction(
      'Delete product?',
      'Recipes using it will no longer count its nutrition.',
      'Delete',
      onDelete,
      true,
    );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Pressable onPress={onCancel} hitSlop={12}>
          <Text style={styles.headerButton}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{isNew ? 'New Product' : 'Edit Product'}</Text>
        <Pressable onPress={save} hitSlop={12} disabled={scanning}>
          <Text style={[styles.headerButton, styles.bold]}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.scanBox}>
          <Text style={styles.scanTitle}>Fill in from the nutrition label</Text>
          <Text style={styles.scanText}>
            Take a photo of the nutrition table and the values will be filled in for you.
            Hebrew labels work too. Free — the photo is read on your phone.
          </Text>
          {scanning ? (
            <View style={styles.scanning}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.scanText}>  Reading the label…</Text>
            </View>
          ) : (
            <View style={styles.scanButtons}>
              <Pressable style={styles.scanButton} onPress={() => scan('camera')}>
                <Text style={styles.scanButtonText}>
                  {Platform.OS === 'web' ? '📷 Photo of the label' : '📷 Take photo'}
                </Text>
              </Pressable>
              {Platform.OS !== 'web' && (
                <Pressable
                  style={[styles.scanButton, styles.scanButtonSecondary]}
                  onPress={() => scan('library')}
                >
                  <Text style={[styles.scanButtonText, styles.secondaryText]}>🖼 From photos</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        <Text style={styles.label}>Product name</Text>
        <TextInput
          style={[styles.input, autoDir(name)]}
          placeholder="e.g. Sweet cream 32%"
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Brand</Text>
        <TextInput
          style={[styles.input, autoDir(brand)]}
          placeholder="e.g. Tnuva"
          placeholderTextColor={colors.muted}
          value={brand}
          onChangeText={setBrand}
        />

        <Text style={styles.label}>Nutrition values per</Text>
        <View style={styles.chipRow}>
          <Chip label="100 g" selected={basis === 'g'} onPress={() => setBasis('g')} />
          <Chip label="100 ml" selected={basis === 'ml'} onPress={() => setBasis('ml')} />
        </View>

        <View style={styles.grid}>
          {NUTRIENTS.map((n) => (
            <View key={n.key} style={styles.gridItem}>
              <Text style={styles.nutrientLabel}>
                {n.label} ({n.unit})
              </Text>
              <TextInput
                style={styles.input}
                placeholder="–"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                value={values[n.key]}
                onChangeText={(v) => setValues((old) => ({ ...old, [n.key]: v }))}
              />
            </View>
          ))}
        </View>

        <Text style={styles.label}>Weight of one piece (g) — optional</Text>
        <Text style={styles.hint}>
          For things counted in pieces, like eggs (≈55 g) or a pack of butter.
        </Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 55"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          value={gramsPerUnit}
          onChangeText={setGramsPerUnit}
        />

        <Text style={styles.label}>Weight of 1 cup (g) — optional</Text>
        <Text style={styles.hint}>
          Lets recipes show this ingredient in both grams and cups (e.g. flour ≈ 125 g, sugar ≈
          200 g).
        </Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 125"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          value={gramsPerCup}
          onChangeText={setGramsPerCup}
        />

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, styles.notes, autoDir(notes)]}
          placeholder="e.g. blue carton, bought at the supermarket"
          placeholderTextColor={colors.muted}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Pressable style={styles.saveButton} onPress={save} disabled={scanning}>
          <Text style={styles.saveButtonText}>Save Product</Text>
        </Pressable>

        {!isNew && onDelete && (
          <Pressable style={styles.deleteButton} onPress={confirmDelete}>
            <Text style={styles.deleteText}>Delete product</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
  scanBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius,
    padding: 14,
  },
  scanTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  scanText: { color: colors.text, marginTop: 4, lineHeight: 20 },
  scanning: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  scanButtons: { flexDirection: 'row', gap: 10, marginTop: 12 },
  scanButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  scanButtonSecondary: { backgroundColor: colors.card },
  scanButtonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  secondaryText: { color: colors.primary },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: 18,
    marginBottom: 8,
  },
  hint: { color: colors.muted, marginTop: -4, marginBottom: 8 },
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
  notes: { minHeight: 70, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '48%', marginTop: 10 },
  nutrientLabel: { color: colors.muted, fontSize: 13, marginBottom: 4 },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  saveButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  deleteButton: { marginTop: 20, alignItems: 'center', padding: 12 },
  deleteText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
});
