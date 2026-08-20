import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { priorityColor, typeScale, useTheme } from '@/theme';
import { useAppDispatch } from '@/store/hooks';
import { taskAdded, type Priority, type Subtask } from '@/features/tasks/tasksSlice';
import { defaultDueDate, formatDueLabel } from '@/features/tasks/dueDates';
import { ScreenContainer } from '@/shared/components/ScreenContainer';
import type { MainTabParamList } from '@/navigation/types';

const PRIORITIES: Priority[] = ['High', 'Medium', 'Low'];

export function AddTaskScreen() {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();

  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [dueDate, setDueDate] = useState<Date>(defaultDueDate);
  const [showIOSPicker, setShowIOSPicker] = useState(false);
  const [subs, setSubs] = useState<Subtask[]>([]);
  const [subInput, setSubInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setTitle('');
    setNote('');
    setPriority('Medium');
    setDueDate(defaultDueDate());
    setSubs([]);
    setSubInput('');
    setError(null);
  };

  const handleAddSub = () => {
    if (!subInput.trim()) return;
    setSubs(prev => [...prev, { title: subInput.trim(), done: false }]);
    setSubInput('');
  };

  const openDuePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: dueDate,
        mode: 'date',
        onChange: (dateEvent: DateTimePickerEvent, pickedDate?: Date) => {
          if (dateEvent.type !== 'set' || !pickedDate) return;
          DateTimePickerAndroid.open({
            value: dueDate,
            mode: 'time',
            onChange: (timeEvent: DateTimePickerEvent, pickedTime?: Date) => {
              if (timeEvent.type !== 'set' || !pickedTime) return;
              const merged = new Date(pickedDate);
              merged.setHours(pickedTime.getHours(), pickedTime.getMinutes(), 0, 0);
              setDueDate(merged);
            },
          });
        },
      });
    } else {
      setShowIOSPicker(true);
    }
  };

  const handleSave = () => {
    if (!title.trim()) {
      setError('Give the task a title first.');
      return;
    }
    setError(null);
    dispatch(taskAdded({ title: title.trim(), note: note.trim(), priority, dueLabel: formatDueLabel(dueDate), dueAt: dueDate.getTime(), subs }));
    reset();
    navigation.navigate('Tasks');
  };

  return (
    <ScreenContainer>
      <View style={[styles.header, { backgroundColor: colors.chrome, borderBottomColor: colors.line2 }]}>
        <Text style={[typeScale.bodyMedium, { color: colors.ink }]}>New task</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={[typeScale.label, { color: colors.muted }]}>Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="What needs doing?"
            placeholderTextColor={colors.muted}
            style={[styles.titleInput, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }]}
          />
        </View>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Add notes, links, acceptance criteria…"
          placeholderTextColor={colors.muted}
          multiline
          numberOfLines={3}
          style={[styles.noteInput, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }]}
        />

        <View style={styles.section}>
          <Text style={[typeScale.label, { color: colors.muted }]}>Priority</Text>
          <View style={styles.chipRow}>
            {PRIORITIES.map(p => {
              const active = priority === p;
              const color = priorityColor(colors, p);
              return (
                <Pressable
                  key={p}
                  onPress={() => setPriority(p)}
                  style={[styles.chip, { borderColor: active ? 'transparent' : colors.line, backgroundColor: active ? color : 'transparent' }]}
                >
                  <Text style={{ color: active ? colors.accentInk : colors.muted, fontWeight: '600', fontSize: 14 }}>{p}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[typeScale.label, { color: colors.muted }]}>Due</Text>
          <Pressable onPress={openDuePicker} style={[styles.dueButton, { borderColor: colors.line, backgroundColor: colors.surface }]}>
            <Text style={[typeScale.body, { color: colors.ink }]}>{formatDueLabel(dueDate)}</Text>
          </Pressable>
          {Platform.OS === 'ios' && showIOSPicker && (
            <DateTimePicker
              value={dueDate}
              mode="datetime"
              display="spinner"
              onChange={(event: DateTimePickerEvent, pickedDate?: Date) => {
                setShowIOSPicker(false);
                if (event.type === 'set' && pickedDate) setDueDate(pickedDate);
              }}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={[typeScale.label, { color: colors.muted }]}>Subtasks</Text>
          <View style={{ gap: 7, marginTop: 9 }}>
            {subs.map((sub, i) => (
              <View key={i} style={[styles.subRow, { backgroundColor: colors.surface, borderColor: colors.line }]}>
                <View style={[styles.subBox, { borderColor: colors.line }]} />
                <Text style={[typeScale.body, { color: colors.ink }]}>{sub.title}</Text>
              </View>
            ))}
            <View style={styles.addSubRow}>
              <TextInput
                value={subInput}
                onChangeText={setSubInput}
                placeholder="Add a step"
                placeholderTextColor={colors.muted}
                style={[styles.subInput, { borderColor: colors.line, color: colors.ink }]}
              />
              <Pressable onPress={handleAddSub} style={[styles.addSubButton, { borderColor: colors.line, backgroundColor: colors.surface }]}>
                <Text style={{ fontSize: 20, color: colors.ink }}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {error && <Text style={[typeScale.caption, { color: colors.priorityHigh }]}>{error}</Text>}

        <Pressable onPress={handleSave} style={[styles.saveButton, { backgroundColor: colors.accent }]}>
          <Text style={{ color: colors.accentInk, fontSize: 16, fontWeight: '600' }}>Save task</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  content: {
    padding: 22,
    paddingBottom: 130,
    gap: 20,
  },
  titleInput: {
    marginTop: 9,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: '600',
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    lineHeight: 21,
    textAlignVertical: 'top',
  },
  section: {},
  chipRow: {
    marginTop: 9,
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueButton: {
    marginTop: 9,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    minWidth: 180,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 11,
    padding: 13,
  },
  subBox: {
    width: 15,
    height: 15,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  addSubRow: {
    flexDirection: 'row',
    gap: 8,
  },
  subInput: {
    flex: 1,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 15,
  },
  addSubButton: {
    width: 44,
    borderWidth: 1,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    height: 54,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
