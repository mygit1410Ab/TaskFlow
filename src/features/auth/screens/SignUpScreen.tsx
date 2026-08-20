import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, typeScale } from '@/theme';
import { signUpWithEmail, authErrorMessage } from '@/api/firebase/auth';
import { ScreenContainer } from '@/shared/components/ScreenContainer';
import type { AuthStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCreateAccount = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Fill in your name, email and password to continue.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await signUpWithEmail(email.trim(), password, name.trim());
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
        <Text style={[typeScale.title, { color: colors.ink }]}>Create your account</Text>
        <Text style={[typeScale.body, styles.subhead, { color: colors.muted }]}>
          One place for everything you owe the day, online or off.
        </Text>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={[typeScale.label, { color: colors.muted }]}>Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }]}
            />
          </View>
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
          onPress={handleCreateAccount}
          disabled={submitting}
          style={[styles.primaryButton, { backgroundColor: colors.accent, opacity: submitting ? 0.7 : 1 }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.accentInk} />
          ) : (
            <Text style={[styles.primaryButtonText, { color: colors.accentInk }]}>Create account</Text>
          )}
        </Pressable>

        <View style={styles.footer}>
          <Text style={[typeScale.caption, { color: colors.muted }]}>Already have an account? </Text>
          <Pressable onPress={() => navigation.navigate('Login')}>
            <Text style={[typeScale.caption, { color: colors.accent, fontWeight: '600' }]}>Sign in</Text>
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
    paddingTop: 64,
  },
  subhead: {
    marginTop: 10,
    maxWidth: 290,
  },
  form: {
    marginTop: 32,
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
