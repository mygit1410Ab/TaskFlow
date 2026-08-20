import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '@/theme';
import { TaskListScreen } from '@/features/tasks/screens/TaskListScreen';
import { AddTaskScreen } from '@/features/tasks/screens/AddTaskScreen';
import { ProfileScreen } from '@/features/profile/screens/ProfileScreen';
import { AddIcon, ProfileIcon, TasksIcon } from './TabIcons';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

// Stable, module-level so react-navigation doesn't see a new tabBarIcon
// component identity (and remount the icon) on every MainTabs render.
function renderTasksIcon({ color }: { color: string }) {
  return <TasksIcon color={color} />;
}
function renderAddIcon({ color }: { color: string }) {
  return <AddIcon color={color} />;
}
function renderProfileIcon({ color }: { color: string }) {
  return <ProfileIcon color={color} />;
}

export function MainTabs() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.chrome, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="Tasks" component={TaskListScreen} options={{ tabBarIcon: renderTasksIcon }} />
      <Tab.Screen name="Add" component={AddTaskScreen} options={{ tabBarIcon: renderAddIcon }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: renderProfileIcon }} />
    </Tab.Navigator>
  );
}
