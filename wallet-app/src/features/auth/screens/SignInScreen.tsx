import React, { useRef, useState } from 'react';
import { TextInput } from 'react-native';
import { AuthScreenProps } from '../../../app/navigation/types';
import { Button, Input } from '../../../components/ui';
import { AuthLayout } from '../components/AuthLayout';
import { FormError } from '../components/FormError';
import { useSession } from '../SessionProvider';
import { useSubmit } from '../use-submit';

export function SignInScreen({ navigation }: AuthScreenProps<'SignIn'>) {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const { submit, pending, error, fieldErrors } = useSubmit(signIn);
  const ready = email.trim().length > 0 && password.length > 0;
  const send = () => ready && submit({ email: email.trim(), password });
  return (
    <AuthLayout
      title="Pay any shop with a scan"
      message="Add money once, then pay GenzPay merchants in seconds."
      switchPrompt="New here?"
      switchLabel="Create an account"
      onSwitch={() => navigation.navigate('SignUp')}
      footer={<Button testID="sign-in" label="Sign in" onPress={send} loading={pending} disabled={!ready} />}>
      <FormError message={error} />
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={fieldErrors.email}
        testID="email"
      />
      <Input
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={send}
        error={fieldErrors.password}
        testID="password"
      />
    </AuthLayout>
  );
}
