
import React, { useState } from 'react';

import {
  Alert,
  Text,
  Pressable,
  View
} from 'react-native';

import {
  Button,
  Field,
  styles
} from '../components/UI';

import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      return Alert.alert(
        'Informations manquantes',
        'Saisis ton e-mail et ton mot de passe.'
      );
    }

    try {
      setBusy(true);

      await login(email, password);

    } catch (error) {
      const response = error?.response?.data;

      if (response?.code === 'EMAIL_NOT_VERIFIED') {
        return navigation.navigate('EmailVerification', {
          email: response.email || email.trim().toLowerCase()
        });
      }

      Alert.alert(
        'Connexion impossible',
        getErrorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.page, { justifyContent: 'center' }]}>
      <Text
        style={{
          color: '#3157D5',
          fontWeight: '900',
          letterSpacing: 2
        }}
      >
        QR BUSINESS
      </Text>

      <Text style={[styles.title, { marginTop: 14 }]}>
        Ravi de vous revoir.
      </Text>

      <Text style={styles.subtitle}>
        Connectez-vous pour gérer votre identité professionnelle.
      </Text>

      <View style={styles.card}>
        <Field
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />

        <Field
          label="Mot de passe"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Pressable
          onPress={() => navigation.navigate('ForgotPassword')}
          style={{ alignSelf: 'flex-end', marginTop: 14 }}
        >
          <Text style={{ color: '#3157D5', fontWeight: '800' }}>
            Mot de passe oublié ?
          </Text>
        </Pressable>

        <Button
          title="Se connecter"
          onPress={submit}
          loading={busy}
          disabled={busy}
        />
      </View>

      <Pressable
        onPress={() => navigation.navigate('Register')}
        style={{ marginTop: 22 }}
      >
        <Text style={{ textAlign: 'center', color: '#59677D' }}>
          Pas encore de compte ?{' '}
          <Text style={{ color: '#3157D5', fontWeight: '800' }}>
            Créer un compte
          </Text>
        </Text>
      </Pressable>
    </View>
  );
}
