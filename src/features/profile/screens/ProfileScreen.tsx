import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { typeScale, useTheme } from '@/theme';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { signOutUser } from '@/api/firebase/auth';
import { tasksSelectors } from '@/features/tasks/tasksSlice';
import { remindersToggled } from '@/features/settings/settingsSlice';
import { ScreenContainer } from '@/shared/components/ScreenContainer';

// 'reminders' is wired to real notification scheduling (settingsSlice +
// src/notifications/reminders.ts). 'teamUpdates'/'biometric' are cosmetic -
// they track features out of this project's scope (FCM push, biometrics).
const TOGGLES = [
  { key: 'reminders', label: 'Due-date reminders', hint: 'Local notification at the scheduled time' },
  { key: 'teamUpdates', label: 'Team updates', hint: 'Push when a teammate edits a shared task' },
  { key: 'biometric', label: 'Face ID lock', hint: 'Require biometrics on cold start' },
] as const;

export function ProfileScreen() {
  const { colors, theme, setTheme } = useTheme();
  const dispatch = useAppDispatch();
  const user = useAppSelector(state => state.auth.user);
  const tasks = useAppSelector(tasksSelectors.selectAll);
  const remindersEnabled = useAppSelector(state => state.settings.remindersEnabled);
  const [toggles, setToggles] = useState({ teamUpdates: true, biometric: false });

  const toggleValues: Record<(typeof TOGGLES)[number]['key'], boolean> = {
    reminders: remindersEnabled,
    ...toggles,
  };
  const handleToggle = (key: (typeof TOGGLES)[number]['key']) => {
    if (key === 'reminders') {
      dispatch(remindersToggled());
      return;
    }
    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const done = tasks.filter(t => t.done).length;
  const open = tasks.length - done;
  const queued = tasks.filter(t => !t.isSynced).length;
  const initials = (user?.displayName || user?.email || 'A R')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

  return (
    <ScreenContainer>
      <View style={[styles.header, { backgroundColor: colors.chrome, borderBottomColor: colors.line2 }]}>
        <Text style={[typeScale.title, { color: colors.ink }]}>Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.identity}>
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.accentInk, fontSize: 21, fontWeight: '600' }}>{initials || 'AR'}</Text>
          </View>
          <View>
            <Text style={[typeScale.bodyMedium, { color: colors.ink, fontSize: 18 }]}>{user?.displayName || 'Signed-in user'}</Text>
            <Text style={[typeScale.mono, { color: colors.muted, marginTop: 3 }]}>{user?.email}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          {[
            ['Done', done],
            ['Open', open],
            ['Queued', queued],
          ].map(([label, value]) => (
            <View key={label as string} style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '600' }}>{value}</Text>
              <Text style={[typeScale.label, { color: colors.muted, marginTop: 3 }]}>{label}</Text>
            </View>
          ))}
        </View>

        <Text style={[typeScale.label, { color: colors.muted, marginTop: 22 }]}>Appearance</Text>
        <View style={styles.chipRow}>
          {(['light', 'dark'] as const).map(t => {
            const active = theme === t;
            return (
              <Pressable
                key={t}
                onPress={() => setTheme(t)}
                style={[styles.chip, { borderColor: active ? 'transparent' : colors.line, backgroundColor: active ? colors.ink : 'transparent' }]}
              >
                <Text style={{ color: active ? colors.bg : colors.muted, fontWeight: '600', fontSize: 14, textTransform: 'capitalize' }}>{t}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[typeScale.label, { color: colors.muted, marginTop: 22 }]}>Notifications & security</Text>
        <View style={[styles.togglesCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {TOGGLES.map((t, i) => (
            <Pressable
              key={t.key}
              onPress={() => handleToggle(t.key)}
              style={[styles.toggleRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line2 }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typeScale.bodyMedium, { color: colors.ink }]}>{t.label}</Text>
                <Text style={[typeScale.caption, { color: colors.muted, marginTop: 2 }]}>{t.hint}</Text>
              </View>
              <View style={[styles.track, { backgroundColor: toggleValues[t.key] ? colors.accent : colors.line }]}>
                <View style={[styles.knob, { left: toggleValues[t.key] ? 21 : 3 }]} />
              </View>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={() => signOutUser()} style={[styles.signOut, { borderColor: colors.line }]}>
          <Text style={{ color: colors.priorityHigh, fontSize: 15, fontWeight: '600' }}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 130,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    marginTop: 20,
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
  },
  chipRow: {
    marginTop: 9,
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  togglesCard: {
    marginTop: 9,
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  track: {
    width: 46,
    height: 28,
    borderRadius: 999,
    justifyContent: 'center',
  },
  knob: {
    position: 'absolute',
    top: 3,
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: '#fff',
  },
  signOut: {
    marginTop: 20,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
