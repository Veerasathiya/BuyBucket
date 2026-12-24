import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Icon, IconButton, RemoteImage, Screen, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useCategories, useSearchSuggestions, useTrendingSearches } from '@/hooks/queries/catalog';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useSearchHistoryStore } from '@/store/historyStore';
import type { IconName, SearchSuggestion } from '@/types';
import { productHref, productListHref } from '@/utils/links';

const SUGGESTION_ICONS: Record<SearchSuggestion['type'], IconName> = {
  product: 'pricetag-outline',
  category: 'grid-outline',
  brand: 'ribbon-outline',
  query: 'search-outline',
};

/** Highlights the part of a suggestion that matches the typed text. */
function Highlighted({ text, term }: { text: string; term: string }) {
  const index = text.toLowerCase().indexOf(term.toLowerCase());
  if (!term || index < 0) return <Text variant="body">{text}</Text>;
  return (
    <Text variant="body" numberOfLines={1}>
      {text.slice(0, index)}
      <Text variant="bodySemibold">{text.slice(index, index + term.length)}</Text>
      {text.slice(index + term.length)}
    </Text>
  );
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const { colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(params.q ?? '');
  const term = useDebouncedValue(text.trim(), 250);
  const suggestions = useSearchSuggestions(term);
  const trending = useTrendingSearches();
  const { data: categories } = useCategories();
  const history = useSearchHistoryStore((state) => state.terms);
  const addHistory = useSearchHistoryStore((state) => state.add);
  const removeHistory = useSearchHistoryStore((state) => state.remove);
  const clearHistory = useSearchHistoryStore((state) => state.clear);

  const search = (value: string) => {
    const query = value.trim();
    if (!query) return;
    addHistory(query);
    router.push(productListHref({ q: query }));
  };

  const openSuggestion = (suggestion: SearchSuggestion) => {
    addHistory(suggestion.label);
    if (suggestion.type === 'product') router.push(productHref(suggestion.id));
    else if (suggestion.type === 'category') {
      const [categoryId, subcategoryId] = suggestion.id.split('/');
      router.push(productListHref({ categoryId, subcategoryId, title: suggestion.label }));
    } else router.push(productListHref({ q: suggestion.label }));
  };

  const typing = text.trim().length >= 2;

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top + 6, borderBottomColor: colors.border }]}>
        <IconButton name="arrow-back" accessibilityLabel="Go back" onPress={() => router.back()} />
        <View style={[styles.inputWrap, { backgroundColor: colors.inputBackground, borderRadius: radius.md }]}>
          <Icon name="search" size={18} color="textMuted" />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Search for products, brands and more"
            placeholderTextColor={colors.textMuted}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => search(text)}
            style={[styles.input, { color: colors.text }]}
            accessibilityLabel="Search products"
            selectionColor={colors.primary}
            maxFontSizeMultiplier={1.4}
          />
          {text ? (
            <Pressable onPress={() => setText('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
              <Icon name="close-circle" size={18} color="textMuted" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {typing ? (
        <FlatList
          data={suggestions.data ?? []}
          keyExtractor={(item) => `${item.type}-${item.id}`}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            <Pressable onPress={() => search(text)} style={[styles.row, { borderBottomColor: colors.divider }]} accessibilityRole="button">
              <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}>
                <Icon name="search" size={16} color="primary" />
              </View>
              <Text variant="body" style={styles.flex} numberOfLines={1}>
                Search for <Text variant="bodySemibold">“{text.trim()}”</Text>
              </Text>
              <Icon name="arrow-forward" size={16} color="textMuted" />
            </Pressable>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => openSuggestion(item)}
              style={({ pressed }) => [styles.row, { borderBottomColor: colors.divider, opacity: pressed ? 0.6 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}${item.sublabel ? `, ${item.sublabel}` : ''}`}>
              {item.image ? (
                <View style={[styles.thumb, { backgroundColor: colors.imageWell, borderRadius: radius.sm }]}>
                  <RemoteImage uri={item.image} style={styles.flex} />
                </View>
              ) : (
                <View style={[styles.rowIcon, { backgroundColor: colors.surfaceMuted }]}>
                  <Icon name={SUGGESTION_ICONS[item.type]} size={16} color="textSecondary" />
                </View>
              )}
              <View style={styles.flex}>
                <Highlighted text={item.label} term={text.trim()} />
                {item.sublabel ? (
                  <Text variant="small" color="textSecondary" numberOfLines={1}>
                    {item.sublabel}
                  </Text>
                ) : null}
              </View>
              <Icon name="arrow-up-outline" size={16} color="textMuted" style={styles.fill} />
            </Pressable>
          )}
        />
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
          {history.length ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text variant="title">Recent searches</Text>
                <Pressable onPress={clearHistory} hitSlop={8} accessibilityRole="button">
                  <Text variant="captionMedium" color="primary">
                    Clear all
                  </Text>
                </Pressable>
              </View>
              {history.map((item) => (
                <View key={item} style={styles.historyRow}>
                  <Pressable onPress={() => search(item)} style={styles.historyMain} accessibilityRole="button">
                    <Icon name="time-outline" size={18} color="textMuted" />
                    <Text variant="body" style={styles.flex} numberOfLines={1}>
                      {item}
                    </Text>
                  </Pressable>
                  <IconButton name="close" size={32} iconSize={16} accessibilityLabel={`Remove ${item} from history`} onPress={() => removeHistory(item)} />
                </View>
              ))}
            </View>
          ) : null}

          {trending.data?.length ? (
            <View style={styles.section}>
              <Text variant="title">Trending searches</Text>
              <View style={styles.chips}>
                {trending.data.map((item) => (
                  <Chip key={item} label={item} icon="trending-up" onPress={() => search(item)} />
                ))}
              </View>
            </View>
          ) : null}

          {categories?.length ? (
            <View style={styles.section}>
              <Text variant="title">Popular categories</Text>
              <View style={styles.chips}>
                {categories.map((category) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    icon={category.icon}
                    onPress={() => router.push(productListHref({ categoryId: category.id }))}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  flex: {
    flex: 1,
  },
  fill: {
    transform: [{ rotate: '-45deg' }],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: 36,
    height: 36,
    padding: 4,
  },
  content: {
    padding: 16,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
