import {
  Lato_400Regular,
  Lato_700Bold,
  Lato_900Black,
  useFonts,
} from '@expo-google-fonts/lato';
import { Rubik_400Regular, Rubik_700Bold, Rubik_900Black } from '@expo-google-fonts/rubik';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './src/components/Typography';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import CookScreen from './src/screens/CookScreen';
import ProductDetailScreen from './src/screens/ProductDetailScreen';
import ProductFormScreen from './src/screens/ProductFormScreen';
import ProductListScreen from './src/screens/ProductListScreen';
import RecipeDetailScreen from './src/screens/RecipeDetailScreen';
import RecipeFormScreen from './src/screens/RecipeFormScreen';
import RecipeListScreen from './src/screens/RecipeListScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { Backup, mergeById } from './src/backup';
import {
  clearSession,
  loadCustomNames,
  loadProducts,
  loadRecipes,
  normalizeRecipe,
  requestPersistentStorage,
  saveCustomNames,
  saveProducts,
  saveRecipes,
} from './src/storage';
import { newNames } from './src/ingredientNames';
import { colors } from './src/theme';
import {
  DEFAULT_CATEGORIES,
  Product,
  Recipe,
  emptyProduct,
  emptyRecipe,
  newId,
} from './src/types';

type Tab = 'recipes' | 'products' | 'settings';

type Screen =
  | { name: 'tab'; tab: Tab }
  | { name: 'detail'; id: string }
  | { name: 'cook'; id: string }
  | { name: 'form'; recipe: Recipe; isNew: boolean }
  | { name: 'product'; id: string }
  | { name: 'productForm'; product: Product; isNew: boolean };

const TABS: { tab: Tab; label: string }[] = [
  { tab: 'recipes', label: 'Recipes' },
  { tab: 'products', label: 'Ingredients' },
  { tab: 'settings', label: 'Settings' },
];

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Lato_400Regular,
    Lato_700Bold,
    Lato_900Black,
    Rubik_400Regular,
    Rubik_700Bold,
    Rubik_900Black,
  });
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customNames, setCustomNames] = useState<string[]>([]);
  const [screen, setScreen] = useState<Screen>({ name: 'tab', tab: 'recipes' });

  useEffect(() => {
    requestPersistentStorage();
    Promise.all([loadRecipes(), loadProducts(), loadCustomNames()]).then(([r, p, names]) => {
      setProducts(p);
      setRecipes(r);
      // Also offer names from recipes saved before this list existed
      const fromRecipes = r.flatMap((recipe) => recipe.ingredients.map((i) => i.name));
      setCustomNames([...names, ...newNames(fromRecipes, p, names)]);
    });
  }, []);

  const goBack = () => {
    if (screen.name === 'cook') {
      setScreen({ name: 'detail', id: screen.id });
    } else if (screen.name === 'form' && !screen.isNew) {
      setScreen({ name: 'detail', id: screen.recipe.id });
    } else if (screen.name === 'productForm' && !screen.isNew) {
      setScreen({ name: 'product', id: screen.product.id });
    } else if (screen.name === 'product' || screen.name === 'productForm') {
      setScreen({ name: 'tab', tab: 'products' });
    } else {
      setScreen({ name: 'tab', tab: 'recipes' });
    }
  };

  // Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen.name === 'tab') return false;
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [screen]);

  const categories = useMemo(() => {
    const used = (recipes ?? []).map((r) => r.category).filter(Boolean);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...used]));
  }, [recipes]);

  const updateRecipes = (next: Recipe[]) => {
    setRecipes(next);
    saveRecipes(next);
  };

  const upsertProduct = (product: Product) => {
    setProducts((list) => {
      const next = list.some((p) => p.id === product.id)
        ? list.map((p) => (p.id === product.id ? product : p))
        : [...list, product];
      saveProducts(next);
      return next;
    });
  };

  const handleSaveRecipe = (recipe: Recipe) => {
    // Remember ingredients that weren't in the list yet, so they're suggested next time
    const added = newNames(recipe.ingredients.map((i) => i.name), products, customNames);
    if (added.length) {
      const next = [...customNames, ...added];
      setCustomNames(next);
      saveCustomNames(next);
    }
    const list = recipes ?? [];
    const exists = list.some((r) => r.id === recipe.id);
    updateRecipes(
      exists ? list.map((r) => (r.id === recipe.id ? recipe : r)) : [...list, recipe],
    );
    setScreen({ name: 'detail', id: recipe.id });
  };

  // Saves this time's notes and remembers the products used, for next time's nutrition
  const handleFinishCooking = (
    recipe: Recipe,
    notes: string,
    servings: number,
    chosen: Record<string, string | null>,
  ) => {
    const updated: Recipe = {
      ...recipe,
      ingredients: recipe.ingredients.map((ing) =>
        ing.id in chosen ? { ...ing, productId: chosen[ing.id] } : ing,
      ),
      cookLog: notes
        ? [...recipe.cookLog, { id: newId(), date: Date.now(), servings, notes }]
        : recipe.cookLog,
      updatedAt: Date.now(),
    };
    updateRecipes((recipes ?? []).map((r) => (r.id === recipe.id ? updated : r)));
    clearSession(recipe.id);
    setScreen({ name: 'detail', id: recipe.id });
  };

  const handleDeleteRecipe = (id: string) => {
    updateRecipes((recipes ?? []).filter((r) => r.id !== id));
    setScreen({ name: 'tab', tab: 'recipes' });
  };

  const handleDeleteProduct = (id: string) => {
    const next = products.filter((p) => p.id !== id);
    setProducts(next);
    saveProducts(next);
    setScreen({ name: 'tab', tab: 'products' });
  };

  const handleImport = (backup: Backup) => {
    updateRecipes(mergeById(recipes ?? [], backup.recipes.map(normalizeRecipe)));
    const nextProducts = mergeById(products, backup.products);
    setProducts(nextProducts);
    saveProducts(nextProducts);
  };

  let content;
  // If the font can't load, carry on with the system font rather than a blank screen
  if (recipes === null || (!fontsLoaded && !fontError)) {
    content = (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  } else if (screen.name === 'form') {
    content = (
      <RecipeFormScreen
        initial={screen.recipe}
        isNew={screen.isNew}
        categories={categories}
        products={products}
        customNames={customNames}
        onCancel={goBack}
        onSave={handleSaveRecipe}
      />
    );
  } else if (screen.name === 'productForm') {
    content = (
      <ProductFormScreen
        initial={screen.product}
        isNew={screen.isNew}
        onCancel={goBack}
        onSave={(product) => {
          upsertProduct(product);
          setScreen({ name: 'product', id: product.id });
        }}
        onDelete={() => handleDeleteProduct(screen.product.id)}
      />
    );
  } else if (screen.name === 'product') {
    const product = products.find((p) => p.id === screen.id);
    content = product ? (
      <ProductDetailScreen
        product={product}
        onBack={goBack}
        onEdit={() => setScreen({ name: 'productForm', product, isNew: false })}
      />
    ) : null;
  } else if (screen.name === 'cook') {
    const recipe = recipes.find((r) => r.id === screen.id);
    content = recipe ? (
      <CookScreen
        recipe={recipe}
        products={products}
        onCreateProduct={upsertProduct}
        onExit={goBack}
        onFinish={(notes, servings, chosen) =>
          handleFinishCooking(recipe, notes, servings, chosen)
        }
      />
    ) : null;
  } else if (screen.name === 'detail') {
    const recipe = recipes.find((r) => r.id === screen.id);
    content = recipe ? (
      <RecipeDetailScreen
        key={`${recipe.id}-${recipe.updatedAt}`}
        recipe={recipe}
        products={products}
        onBack={goBack}
        onEdit={() => setScreen({ name: 'form', recipe, isNew: false })}
        onCook={() => setScreen({ name: 'cook', id: recipe.id })}
        onDelete={() => handleDeleteRecipe(recipe.id)}
      />
    ) : null;
  } else {
    content = (
      <View style={styles.flex}>
        <View style={styles.flex}>
          {screen.tab === 'recipes' && (
            <RecipeListScreen
              recipes={recipes}
              categories={categories}
              onOpen={(id) => setScreen({ name: 'detail', id })}
              onAdd={() => setScreen({ name: 'form', recipe: emptyRecipe(), isNew: true })}
            />
          )}
          {screen.tab === 'products' && (
            <ProductListScreen
              products={products}
              onOpen={(id) => setScreen({ name: 'product', id })}
              onAdd={() =>
                setScreen({ name: 'productForm', product: emptyProduct(), isNew: true })
              }
            />
          )}
          {screen.tab === 'settings' && (
            <SettingsScreen recipes={recipes} products={products} onImport={handleImport} />
          )}
        </View>

        <View style={styles.tabBar}>
          {TABS.map(({ tab, label }) => {
            const active = screen.tab === tab;
            return (
              <Pressable
                key={tab}
                style={styles.tabButton}
                onPress={() => setScreen({ name: 'tab', tab })}
              >
                <Text style={[styles.tabLabel, active && styles.activeLabel]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <StatusBar style="dark" />
        {content}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  tabButton: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  tabLabel: { fontSize: 15, color: colors.muted },
  activeLabel: { color: colors.primary, fontWeight: '700' },
});
