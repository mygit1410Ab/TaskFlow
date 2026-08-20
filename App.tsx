/**
 * @format
 */

import React from 'react';
import { StatusBar } from 'react-native';
import { Provider as StoreProvider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { store } from '@/store';
import { ThemeProvider, useTheme } from '@/theme';
import { RootNavigator } from '@/navigation/RootNavigator';
import { buildNavigationTheme } from '@/navigation/navigationTheme';
import { useAuthListener } from '@/features/auth/useAuthListener';
import { useTasksSession } from '@/features/tasks/useTasksSession';
import { useSyncEngine } from '@/features/tasks/useSyncEngine';

function Navigation() {
  const { colors, isDark } = useTheme();
  useAuthListener();
  useTasksSession();
  useSyncEngine();

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <NavigationContainer theme={buildNavigationTheme(colors, isDark)}>
        <RootNavigator />
      </NavigationContainer>
    </>
  );
}

function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider store={store}>
          <ThemeProvider>
            <Navigation />
          </ThemeProvider>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
