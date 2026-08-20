import React, { useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { typeScale, useTheme } from '@/theme';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { filterChanged, queryChanged, taskDeleted, taskToggled, tasksSelectors, TasksState } from '@/features/tasks/tasksSlice';
import { runSync } from '@/features/tasks/syncEngine';
import { ROW_HEIGHT, TaskRow } from '@/features/tasks/components/TaskRow';
import { ScreenContainer } from '@/shared/components/ScreenContainer';
import type { AppStackParamList } from '@/navigation/types';

const FILTERS: TasksState['filter'][] = ['All', 'Active', 'Done'];

export function TaskListScreen() {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const uid = useAppSelector(state => state.auth.user?.uid);

  const tasks = useAppSelector(tasksSelectors.selectAll);
  const filter = useAppSelector(state => state.tasks.filter);
  const query = useAppSelector(state => state.tasks.query);
  const online = useAppSelector(state => state.tasks.online);
  const syncing = useAppSelector(state => state.tasks.syncing);

  const openCount = tasks.filter(t => !t.done).length;
  const queuedCount = tasks.filter(t => !t.isSynced).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter(t => {
      if (filter === 'Active' && t.done) return false;
      if (filter === 'Done' && !t.done) return false;
      return !q || t.title.toLowerCase().includes(q) || t.note.toLowerCase().includes(q);
    });
  }, [tasks, filter, query]);

  const handleToggle = useCallback((id: string) => dispatch(taskToggled(id)), [dispatch]);
  const handleDelete = useCallback((id: string) => dispatch(taskDeleted(id)), [dispatch]);
  const handleOpen = useCallback((id: string) => navigation.navigate('TaskDetail', { taskId: id }), [navigation]);
  const handleSyncNow = useCallback(() => {
    if (uid) dispatch(runSync(uid));
  }, [dispatch, uid]);

  return (
    <ScreenContainer edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.chrome, borderBottomColor: colors.line2 }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[typeScale.label, { color: colors.muted }]}>Wednesday · 19 Aug</Text>
            <Text style={[typeScale.title, { color: colors.ink, marginTop: 5 }]}>
              {openCount ? `${openCount} open, ${tasks.length - openCount} done` : 'Nothing left today'}
            </Text>
          </View>
          <Pressable
            onPress={handleSyncNow}
            disabled={!online || syncing}
            style={[styles.syncPill, { borderColor: colors.line, backgroundColor: colors.surface }]}
          >
            <View
              style={[
                styles.syncDot,
                { backgroundColor: online ? colors.priorityLow : colors.priorityHigh },
                syncing && { opacity: 0.6 },
              ]}
            />
            <Text style={[typeScale.mono, { color: online ? colors.muted : colors.priorityHigh }]}>
              {syncing ? 'Syncing' : online ? 'Online' : 'Offline'}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <TextInput
            value={query}
            onChangeText={text => dispatch(queryChanged(text))}
            placeholder="Search tasks"
            style={[typeScale.body, { flex: 1, color: colors.ink }]}
            placeholderTextColor={colors.muted}
          />
        </View>

        <View style={styles.filters}>
          {FILTERS.map(name => {
            const active = filter === name;
            const count = name === 'All' ? tasks.length : name === 'Active' ? openCount : tasks.length - openCount;
            return (
              <Pressable
                key={name}
                onPress={() => dispatch(filterChanged(name))}
                style={[
                  styles.chip,
                  { borderColor: active ? 'transparent' : colors.line, backgroundColor: active ? colors.ink : 'transparent' },
                ]}
              >
                <Text style={{ color: active ? colors.bg : colors.muted, fontWeight: '600', fontSize: 14 }}>
                  {name} {count}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {(!online || queuedCount > 0 || syncing) && (
        <View style={[styles.queueBanner, { backgroundColor: colors.surface2, borderBottomColor: colors.line2 }]}>
          <Text style={[typeScale.mono, { color: colors.muted, flex: 1 }]}>
            {syncing
              ? 'Flushing write-ahead log…'
              : queuedCount
                ? `${queuedCount} pending mutation${queuedCount === 1 ? '' : 's'}${online ? ' ready to push' : ' held locally'}`
                : 'Offline - local Realm only'}
          </Text>
          {syncing ? (
            <ActivityIndicator size="small" color={colors.muted} />
          ) : (
            online && (
              <Pressable onPress={handleSyncNow} style={[styles.syncNowButton, { borderColor: colors.line }]}>
                <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '600' }}>Sync now</Text>
              </Pressable>
            )
          )}
        </View>
      )}

      <FlatList
        data={visible}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => <TaskRow task={item} onToggle={handleToggle} onOpen={handleOpen} onDelete={handleDelete} />}
        getItemLayout={(_, index) => ({ length: ROW_HEIGHT + 10, offset: (ROW_HEIGHT + 10) * index, index })}
        initialNumToRender={8}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[typeScale.bodyMedium, { color: colors.ink }]}>
              {query ? 'No matches' : filter === 'Done' ? 'Nothing completed yet' : 'Inbox clear'}
            </Text>
            <Text style={[typeScale.caption, { color: colors.muted, marginTop: 7 }]}>
              {query ? 'Try a shorter search term.' : 'New tasks land here the moment they sync.'}
            </Text>
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  filters: {
    flexDirection: 'row',
    gap: 7,
  },
  chip: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  syncNowButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  listContent: {
    padding: 20,
    paddingBottom: 120,
  },
  empty: {
    marginTop: 64,
    alignItems: 'center',
  },
});
