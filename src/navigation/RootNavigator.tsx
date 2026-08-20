import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '@/theme';
import { useAppSelector } from '@/store/hooks';
import { AuthStack } from './AuthStack';
import { AppStack } from './AppStack';

export function RootNavigator() {
  const { colors } = useTheme();
  const status = useAppSelector(state => state.auth.status);

  if (status === 'unknown') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return status === 'authenticated' ? <AppStack /> : <AuthStack />;
}
