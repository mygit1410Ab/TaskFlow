import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { priorityColor, typeScale, useTheme } from '@/theme';
import type { Task } from '@/features/tasks/tasksSlice';

export const ROW_HEIGHT = 74;

interface Props {
  task: Task;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
}

function TaskRowComponent({ task, onToggle, onOpen }: Props) {
  const { colors } = useTheme();
  const stripe = priorityColor(colors, task.priority);
  const soon = /Today|Yesterday/.test(task.dueLabel) && !task.done;
  const doneSubs = task.subs.filter(s => s.done).length;

  return (
    <Pressable
      onPress={() => onOpen(task.id)}
      style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.line, opacity: task.done ? 0.62 : 1 }]}
    >
      <View style={[styles.stripe, { backgroundColor: stripe, opacity: task.done ? 0.3 : 1 }]} />
      <Pressable
        onPress={() => onToggle(task.id)}
        style={[
          styles.check,
          {
            borderColor: task.done ? 'transparent' : colors.line,
            backgroundColor: task.done ? colors.accent : 'transparent',
          },
        ]}
      >
        {task.done && <Text style={{ color: colors.accentInk, fontSize: 12, fontWeight: '700' }}>✓</Text>}
      </Pressable>

      <View style={styles.body}>
        <Text
          numberOfLines={1}
          style={[typeScale.bodyMedium, { color: colors.ink, textDecorationLine: task.done ? 'line-through' : 'none' }]}
        >
          {task.title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[typeScale.mono, { color: soon ? colors.priorityHigh : colors.muted, fontWeight: soon ? '600' : '400' }]}>
            {task.dueLabel}
          </Text>
          {task.subs.length > 0 && (
            <Text style={[typeScale.mono, { color: colors.muted }]}>
              {' · '}
              {doneSubs}/{task.subs.length} steps
            </Text>
          )}
          {!task.isSynced && <Text style={[typeScale.mono, { color: colors.muted }]}> · queued</Text>}
        </View>
      </View>

      <Text style={[styles.badge, { color: stripe, backgroundColor: stripe + '22' }]}>{task.priority}</Text>
    </Pressable>
  );
}

export const TaskRow = memo(TaskRowComponent);

const styles = StyleSheet.create({
  row: {
    height: ROW_HEIGHT,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 12,
  },
  stripe: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3,
    borderRadius: 3,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  metaRow: {
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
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
});
