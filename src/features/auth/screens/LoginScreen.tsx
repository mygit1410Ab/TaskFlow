import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, typeScale } from '@/theme';
import { signInWithEmail, authErrorMessage } from '@/api/firebase/auth';
import { ScreenContainer } from '@/shared/components/ScreenContainer';
import type { AuthStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Enter an email and password to continue.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await signInWithEmail(email.trim(), password);
      // useAuthListener picks up the resulting session and flips
      // auth.status - no local navigation/dispatch needed here.
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer style={{ backgroundColor: colors.chrome }}>
      <View style={styles.content}>
        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
          <Text style={[styles.badgeText, { color: colors.accentInk }]}>T</Text>
        </View>

        <Text style={[typeScale.display, styles.headline, { color: colors.ink }]}>
          Everything you owe the day.
        </Text>
        <Text style={[typeScale.body, styles.subhead, { color: colors.muted }]}>
          Works offline. Syncs the moment you're back.
        </Text>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={[typeScale.label, { color: colors.muted }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }]}
            />
          </View>
          <View style={styles.field}>
            <Text style={[typeScale.label, { color: colors.muted }]}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }]}
            />
          </View>
        </View>

        {error && (
          <Text style={[typeScale.caption, { color: colors.priorityHigh, marginTop: 12 }]}>{error}</Text>
        )}

        <Pressable
          onPress={handleSignIn}
          disabled={submitting}
          style={[styles.primaryButton, { backgroundColor: colors.accent, opacity: submitting ? 0.7 : 1 }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.accentInk} />
          ) : (
            <Text style={[styles.primaryButtonText, { color: colors.accentInk }]}>Sign in</Text>
          )}
        </Pressable>

        <View style={styles.footer}>
          <Text style={[typeScale.caption, { color: colors.muted }]}>No account? </Text>
          <Pressable onPress={() => navigation.navigate('SignUp')}>
            <Text style={[typeScale.caption, { color: colors.accent, fontWeight: '600' }]}>Create one</Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 48,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 19,
    fontWeight: '700',
  },
  headline: {
    marginTop: 30,
    maxWidth: 280,
  },
  subhead: {
    marginTop: 14,
    maxWidth: 290,
  },
  form: {
    marginTop: 38,
    gap: 10,
  },
  field: {
    gap: 7,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 16,
  },
  primaryButton: {
    marginTop: 22,
    height: 54,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    marginTop: 24,
    flexDirection: 'row',
    justifyContent: 'center',
  },
});
