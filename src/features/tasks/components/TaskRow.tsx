import React, { memo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { PanGestureHandler, State, type PanGestureHandlerGestureEvent, type PanGestureHandlerStateChangeEvent } from 'react-native-gesture-handler';
import { priorityColor, typeScale, useTheme } from '@/theme';
import type { Task } from '@/features/tasks/tasksSlice';

export const ROW_HEIGHT = 74;
const ROW_SPACING = 10;
const OPEN_OFFSET = -88;
const SOON_WINDOW_MS = 24 * 60 * 60 * 1000;

interface Props {
  task: Task;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

function TaskRowComponent({ task, onToggle, onOpen, onDelete }: Props) {
  const { colors } = useTheme();
  const stripe = priorityColor(colors, task.priority);
  // Overdue or due within a day - driven by the real dueAt timestamp
  // rather than matching against dueLabel text, which is free-form now
  // that it comes from a date/time picker instead of fixed presets.
  const soon = !task.done && task.dueAt <= Date.now() + SOON_WINDOW_MS;
  const doneSubs = task.subs.filter(s => s.done).length;

  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);
  const startX = useRef(0);

  const snapTo = (toValue: number) => {
    isOpen.current = toValue !== 0;
    Animated.spring(translateX, { toValue, useNativeDriver: true, bounciness: 0 }).start();
  };

  const onGestureEvent = (event: PanGestureHandlerGestureEvent) => {
    const next = startX.current + event.nativeEvent.translationX;
    translateX.setValue(Math.max(OPEN_OFFSET, Math.min(0, next)));
  };

  const onHandlerStateChange = (event: PanGestureHandlerStateChangeEvent) => {
    const { state, oldState, translationX, velocityX } = event.nativeEvent;
    if (state === State.BEGAN) {
      startX.current = isOpen.current ? OPEN_OFFSET : 0;
    }
    if (oldState === State.ACTIVE) {
      const projected = startX.current + translationX;
      const shouldOpen = projected < OPEN_OFFSET / 2 || velocityX < -600;
      snapTo(shouldOpen ? OPEN_OFFSET : 0);
    }
  };

  const handleRowPress = () => {
    if (isOpen.current) {
      snapTo(0);
      return;
    }
    onOpen(task.id);
  };

  return (
    <View style={styles.wrapper}>
      <View style={[styles.deleteBackdrop, { backgroundColor: colors.priorityHigh }]}>
        <Pressable onPress={() => onDelete(task.id)} style={styles.deleteButton} hitSlop={8}>
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>

      <PanGestureHandler
        activeOffsetX={[-10, 10]}
        failOffsetY={[-8, 8]}
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
      >
        <Animated.View style={{ transform: [{ translateX }] }}>
          <Pressable
            onPress={handleRowPress}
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
        </Animated.View>
      </PanGestureHandler>
    </View>
  );
}

export const TaskRow = memo(TaskRowComponent);

const styles = StyleSheet.create({
  wrapper: {
    height: ROW_HEIGHT,
    marginBottom: ROW_SPACING,
    borderRadius: 16,
    overflow: 'hidden',
  },
  deleteBackdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  deleteButton: {
    paddingHorizontal: 22,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  row: {
    height: ROW_HEIGHT,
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
