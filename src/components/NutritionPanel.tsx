import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NutritionResult, formatNutrient, scaleNutrition } from '../nutrition';
import { colors, radius } from '../theme';
import { NUTRIENTS } from '../types';
import { displayAmount, formatQuantity } from '../units';
import Chip from './Chip';
import { Text } from './Typography';

type Props = {
  // Nutrition of the recipe as written (factor 1)
  nutrition: NutritionResult;
  baseServings: number;
  // How much bigger or smaller than written the recipe is being made
  factor?: number;
  emptyText: string;
  hint?: string;
};

export default function NutritionPanel({
  nutrition,
  baseServings,
  factor = 1,
  emptyText,
  hint,
}: Props) {
  const [mode, setMode] = useState<'serving' | '100g' | 'all'>('serving');
  const servings = baseServings * factor;
  const modeFactor = {
    serving: 1 / baseServings,
    '100g': nutrition.totalGrams > 0 ? 100 / nutrition.totalGrams : 0,
    all: factor,
  }[mode];
  const shown = scaleNutrition(nutrition.total, modeFactor);

  return (
    <View style={styles.box}>
      {nutrition.counted === 0 ? (
        <Text style={styles.muted}>{emptyText}</Text>
      ) : (
        <>
          <View style={styles.chipRow}>
            <Chip label="Per serving" selected={mode === 'serving'} onPress={() => setMode('serving')} />
            <Chip label="Per 100 g" selected={mode === '100g'} onPress={() => setMode('100g')} />
            <Chip
              label={`All ${formatQuantity(servings)} servings`}
              selected={mode === 'all'}
              onPress={() => setMode('all')}
            />
          </View>
          <View style={styles.calories}>
            <Text style={styles.caloriesValue}>{formatNutrient(shown.calories)}</Text>
            <Text style={styles.caloriesUnit}>kcal</Text>
          </View>
          <View style={styles.grid}>
            {NUTRIENTS.filter((n) => n.key !== 'calories').map((n) => (
              <View key={n.key} style={styles.gridItem}>
                <Text style={styles.nutrientValue}>
                  {formatNutrient(shown[n.key])} {n.unit}
                </Text>
                <Text style={styles.nutrientLabel}>{n.label}</Text>
              </View>
            ))}
          </View>
          {mode === '100g' && (
            <Text style={styles.footnote}>
              Based on a total recipe weight of about{' '}
              {displayAmount(nutrition.totalGrams, 'g', 'en')} (raw ingredients, before cooking).
            </Text>
          )}
          {nutrition.uncounted.length > 0 && (
            <Text style={styles.footnote}>
              Not counted (no product chosen or unknown weight): {nutrition.uncounted.join(', ')}
            </Text>
          )}
          {!!hint && <Text style={styles.footnote}>{hint}</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  muted: { color: colors.muted, lineHeight: 20 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  calories: { flexDirection: 'row', alignItems: 'baseline', marginTop: 4 },
  caloriesValue: { fontSize: 36, fontWeight: '800', color: colors.primary },
  caloriesUnit: { fontSize: 16, color: colors.muted, marginLeft: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  gridItem: { width: '33.33%', paddingVertical: 8 },
  nutrientValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  nutrientLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  footnote: { fontSize: 12, color: colors.muted, marginTop: 8, lineHeight: 17 },
});
