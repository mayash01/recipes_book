import { useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text, TextInput } from '../components/Typography';
import { confirmAction, showAlert } from '../alert';
import { Backup, exportBackup, pickBackupFile } from '../backup';
import { getApiKey, setApiKey } from '../storage';
import { colors, radius } from '../theme';
import { Product, Recipe } from '../types';

type Props = {
  recipes: Recipe[];
  products: Product[];
  onImport: (backup: Backup) => void;
};

export default function SettingsScreen({ recipes, products, onImport }: Props) {
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getApiKey().then((k) => {
      setKey(k ?? '');
      setSaved(!!k);
    });
  }, []);

  const save = async () => {
    await setApiKey(key.trim());
    setSaved(!!key.trim());
    showAlert(key.trim() ? 'API key saved' : 'API key removed');
  };

  const backup = async () => {
    try {
      await exportBackup(recipes, products);
    } catch (error) {
      showAlert('Backup failed', error instanceof Error ? error.message : String(error));
    }
  };

  const restore = async () => {
    try {
      const data = await pickBackupFile();
      if (!data) return;
      confirmAction(
        'Restore backup?',
        `Adds ${data.recipes.length} recipes and ${data.products.length} products from the file. ` +
          'Recipes that are already in the app will be updated to the version in the backup.',
        'Restore',
        () => {
          onImport(data);
          showAlert('Backup restored ✓');
        },
      );
    } catch (error) {
      showAlert('Restore failed', error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Settings</Text>

      {Platform.OS === 'web' && (
        <>
          <Text style={styles.section}>Backup</Text>
          <View style={styles.box}>
            <Text style={styles.text}>
              Your recipes are saved inside this app on your phone. Make a backup now and then
              (e.g. save it to Files or iCloud Drive) so you never lose them, or to move them to
              a new phone.
            </Text>
            <Pressable style={styles.button} onPress={backup}>
              <Text style={styles.buttonText}>⬇️ Save backup file</Text>
            </Pressable>
            <Pressable style={[styles.button, styles.secondaryButton]} onPress={restore}>
              <Text style={[styles.buttonText, styles.secondaryText]}>⬆️ Restore from backup</Text>
            </Pressable>
          </View>
        </>
      )}

      <Text style={styles.section}>Label scanning & link import</Text>
      <View style={styles.box}>
        <Text style={styles.text}>
          Both are free and need no account: labels are read on your phone with open-source
          text recognition (Tesseract), and links are read from the recipe data that most
          recipe sites publish.
        </Text>
        <Text style={[styles.text, { marginTop: 8 }]}>
          Optional: if you add an Anthropic API key, Claude is used only when the free way
          can't read a label or a site (about 1–5 cents each time). Leave it empty to keep
          everything free.
        </Text>
        <Pressable onPress={() => Linking.openURL('https://console.anthropic.com/settings/keys')}>
          <Text style={styles.link}>Get an API key at console.anthropic.com →</Text>
        </Pressable>

        <Text style={styles.label}>
          Anthropic API key (optional) {saved ? '✓ saved' : ''}
        </Text>
        <TextInput
          style={styles.input}
          placeholder="sk-ant-…"
          placeholderTextColor={colors.muted}
          value={key}
          onChangeText={setKey}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Text style={styles.hint}>
          Stored only on this phone. It is not included in backups.
        </Text>

        <Pressable style={styles.button} onPress={save}>
          <Text style={styles.buttonText}>Save key</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>About calories</Text>
      <View style={styles.box}>
        <Text style={styles.text}>
          Calories are calculated from the products you link to each ingredient. For the most
          accurate result, enter amounts in grams (g) or milliliters (ml). Cups and spoons are
          converted approximately (1 cup ≈ 240 ml, 1 tbsp ≈ 15 ml, 1 tsp ≈ 5 ml).
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingBottom: 40 },
  title: { fontSize: 30, fontWeight: '700', color: colors.text, marginTop: 12 },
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
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  link: { color: colors.primary, fontWeight: '600', marginTop: 10 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 16, marginBottom: 8 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  hint: { color: colors.muted, fontSize: 13, marginTop: 6 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondaryButton: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primary,
    marginTop: 10,
  },
  secondaryText: { color: colors.primary },
});
