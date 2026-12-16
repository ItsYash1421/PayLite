import React, { useRef, useState } from 'react';
import { TextInput } from 'react-native';
import { AuthScreenProps } from '../../../app/navigation/types';
import { Button, Input } from '../../../components/ui';
import { AuthLayout } from '../components/AuthLayout';
import { FormError } from '../components/FormError';
import { useSession } from '../SessionProvider';
import { useSubmit } from '../use-submit';

const MIN_PASSWORD = 8;

export function SignUpScreen({ navigation }: AuthScreenProps<'SignUp'>) {
  const { signUp } = useSession();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const { submit, pending, error, fieldErrors } = useSubmit(signUp);
  const shortPassword = password.length > 0 && password.length < MIN_PASSWORD;
  const ready = fullName.trim().length > 0 && email.trim().length > 0 && password.length >= MIN_PASSWORD;
  const send = () => ready && submit({ fullName: fullName.trim(), email: email.trim(), password });
  return (
    <AuthLayout
      title="Create your wallet"
      message="It takes a minute. You'll set a 4-digit payment PIN next."
      switchPrompt="Already have an account?"
      switchLabel="Sign in"
      onSwitch={() => navigation.navigate('SignIn')}
      footer={<Button testID="sign-up" label="Create account" onPress={send} loading={pending} disabled={!ready} />}>
      <FormError message={error} />
      <Input
        label="Full name"
        value={fullName}
        onChangeText={setFullName}
        placeholder="As on your bank account"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        error={fieldErrors.fullName}
      />
      <Input
        ref={emailRef}
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={fieldErrors.email}
      />
      <Input
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={send}
        error={fieldErrors.password ?? (shortPassword ? 'Use at least 8 characters' : null)}
      />
    </AuthLayout>
  );
}
