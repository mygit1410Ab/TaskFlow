import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme, typeScale } from '@/theme';
import { useAppDispatch } from '@/store/hooks';
import { signedIn } from '@/features/auth/authSlice';
import { ScreenContainer } from '@/shared/components/ScreenContainer';
import type { AuthStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showError, setShowError] = useState(false);

  const handleCreateAccount = () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setShowError(true);
      return;
    }
    setShowError(false);
    // Placeholder until Phase 2 wires this up to
    // @react-native-firebase/auth's createUserWithEmailAndPassword.
    dispatch(signedIn({ uid: 'local-dev-user', email: email.trim(), displayName: name.trim() }));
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

        {showError && (
          <Text style={[typeScale.caption, { color: colors.priorityHigh, marginTop: 12 }]}>
            Fill in your name, email and password to continue.
          </Text>
        )}

        <Pressable
          onPress={handleCreateAccount}
          style={[styles.primaryButton, { backgroundColor: colors.accent }]}
        >
          <Text style={[styles.primaryButtonText, { color: colors.accentInk }]}>Create account</Text>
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
