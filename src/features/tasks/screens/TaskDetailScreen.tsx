import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { priorityColor, typeScale, useTheme } from '@/theme';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { subtaskToggled, taskDeleted, taskToggled, tasksSelectors } from '@/features/tasks/tasksSlice';
import { ScreenContainer } from '@/shared/components/ScreenContainer';
import type { AppStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'TaskDetail'>;

export function TaskDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const task = useAppSelector(state => tasksSelectors.selectById(state, route.params.taskId));

  if (!task) {
    return (
      <ScreenContainer style={styles.missing}>
        <Text style={[typeScale.body, { color: colors.muted }]}>This task no longer exists.</Text>
      </ScreenContainer>
    );
  }

  const doneSubs = task.subs.filter(s => s.done).length;
  const badgeColor = priorityColor(colors, task.priority);

  return (
    <ScreenContainer>
      <View style={[styles.header, { backgroundColor: colors.chrome, borderBottomColor: colors.line2 }]}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={[typeScale.body, { color: colors.accent }]}>‹ Tasks</Text>
        </Pressable>
        <Text style={[styles.badge, { color: badgeColor, backgroundColor: badgeColor + '22' }]}>{task.priority}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[typeScale.headline, { color: colors.ink }]}>{task.title}</Text>
        <Text style={[typeScale.body, { color: colors.muted, marginTop: 12 }]}>{task.note}</Text>

        <View style={styles.infoRow}>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Text style={[typeScale.label, { color: colors.muted }]}>Due</Text>
            <Text style={[typeScale.bodyMedium, { color: colors.ink, marginTop: 5 }]}>{task.dueLabel}</Text>
          </View>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Text style={[typeScale.label, { color: colors.muted }]}>Sync</Text>
            <Text style={[typeScale.bodyMedium, { color: colors.ink, marginTop: 5 }]}>
              {task.isSynced ? 'Synced' : 'Queued'}
            </Text>
          </View>
        </View>

        {task.subs.length > 0 && (
          <>
            <View style={styles.subsHeader}>
              <Text style={[typeScale.label, { color: colors.muted }]}>Subtasks</Text>
              <Text style={[typeScale.mono, { color: colors.muted }]}>
                {doneSubs}/{task.subs.length}
              </Text>
            </View>
            <View style={[styles.subsCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              {task.subs.map((sub, index) => (
                <Pressable
                  key={sub.title + index}
                  onPress={() => dispatch(subtaskToggled({ taskId: task.id, index }))}
                  style={[styles.subRow, index > 0 && { borderTopWidth: 1, borderTopColor: colors.line2 }]}
                >
                  <View
                    style={[
                      styles.subBox,
                      { borderColor: sub.done ? 'transparent' : colors.line, backgroundColor: sub.done ? colors.accent : 'transparent' },
                    ]}
                  >
                    {sub.done && <Text style={{ color: colors.accentInk, fontSize: 11 }}>✓</Text>}
                  </View>
                  <Text
                    style={[
                      typeScale.body,
                      { color: colors.ink, textDecorationLine: sub.done ? 'line-through' : 'none', opacity: sub.done ? 0.55 : 1 },
                    ]}
                  >
                    {sub.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Pressable
          onPress={() => dispatch(taskToggled(task.id))}
          style={[styles.cta, { backgroundColor: task.done ? colors.surface2 : colors.accent }]}
        >
          <Text style={{ color: task.done ? colors.ink : colors.accentInk, fontSize: 16, fontWeight: '600' }}>
            {task.done ? 'Mark as not done' : 'Mark complete'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            dispatch(taskDeleted(task.id));
            navigation.goBack();
          }}
          style={[styles.deleteButton, { borderColor: colors.line }]}
        >
          <Text style={{ color: colors.priorityHigh, fontSize: 15, fontWeight: '600' }}>Delete task</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  missing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    fontSize: 9.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  content: {
    padding: 24,
    paddingBottom: 60,
  },
  infoRow: {
    marginTop: 22,
    flexDirection: 'row',
    gap: 10,
  },
  infoCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
  },
  subsHeader: {
    marginTop: 26,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  subsCard: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 14,
  },
  subBox: {
    width: 19,
    height: 19,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    marginTop: 24,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    marginTop: 10,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
