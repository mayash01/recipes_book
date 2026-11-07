import { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text, TextInput } from '../components/Typography';
import Chip from '../components/Chip';
import { textDir } from '../direction';
import { colors, radius } from '../theme';
import { Recipe } from '../types';

type Props = {
  recipes: Recipe[];
  categories: string[];
  onOpen: (id: string) => void;
  onAdd: () => void;
};

const ALL = 'All';

function matchesSearch(recipe: Recipe, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    recipe.title.toLowerCase().includes(q) ||
    recipe.category.toLowerCase().includes(q) ||
    recipe.notes.toLowerCase().includes(q) ||
    recipe.ingredients.some((i) => i.name.toLowerCase().includes(q))
  );
}

function hostname(link: string) {
  const match = link.match(/^(?:https?:\/\/)?(?:www\.)?([^/?#]+)/i);
  return match ? match[1] : link;
}

export default function RecipeListScreen({
  recipes,
  categories,
  onOpen,
  onAdd,
}: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL);

  const visible = useMemo(
    () =>
      recipes
        .filter((r) => category === ALL || r.category === category)
        .filter((r) => matchesSearch(r, query))
        .sort((a, b) => a.title.localeCompare(b.title)),
    [recipes, category, query],
  );

  // Only show categories that actually have recipes in the filter bar
  const usedCategories = categories.filter((c) => recipes.some((r) => r.category === c));

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} />
        <Text style={styles.title}>My Recipe Book</Text>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Search recipes or ingredients…"
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        clearButtonMode="while-editing"
        returnKeyType="search"
      />

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {[ALL, ...usedCategories].map((c) => (
            <Chip
              key={c}
              label={c}
              selected={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {recipes.length === 0 ? 'No recipes yet' : 'Nothing found'}
            </Text>
            <Text style={styles.emptyText}>
              {recipes.length === 0
                ? 'Tap + to add your first recipe.'
                : 'Try a different search or category.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => onOpen(item.id)}>
            <Text style={[styles.cardTitle, textDir(item.language)]}>{item.title}</Text>
            <View style={styles.cardMeta}>
              {!!item.category && (
                <Text style={styles.badge}>{item.category}</Text>
              )}
              <Text style={styles.metaText}>
                {item.ingredients.length} ingredients · {item.servings} servings
              </Text>
              {!!item.sourceLink && (
                <Text style={styles.metaText} numberOfLines={1}>
                  · {hostname(item.sourceLink)}
                </Text>
              )}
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
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.text,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 14, gap: 10 },
  logo: { width: 44, height: 44, borderRadius: 12 },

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
  list: { paddingBottom: 100, paddingTop: 4, flexGrow: 1 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  badge: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 8,
  },
  metaText: { color: colors.muted, fontSize: 13, marginRight: 4 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  emptyText: { color: colors.muted, marginTop: 6 },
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
