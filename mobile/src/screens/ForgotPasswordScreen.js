
import React, { useState } from 'react';

import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View
} from 'react-native';

import {
  Button,
  Field,
  styles
} from '../components/UI';

import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function ForgotPasswordScreen({ navigation }) {
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim()) {
      return Alert.alert(
        'Adresse manquante',
        'Saisis ton adresse e-mail.'
      );
    }

    try {
      setBusy(true);

      const normalizedEmail = email.trim().toLowerCase();

      const result = await forgotPassword(normalizedEmail);

      Alert.alert(
        'Demande traitée',
        result.message || 'Si un compte correspondant existe, un code sera envoyé.'
      );

      navigation.navigate('ResetPassword', {
        email: normalizedEmail
      });

    } catch (error) {
      Alert.alert(
        'Demande impossible',
        getErrorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { justifyContent: 'center', flexGrow: 1 }
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Text
        style={{
          color: '#3157D5',
          fontWeight: '900',
          letterSpacing: 2
        }}
      >
        QR BUSINESS
      </Text>

      <Text style={[styles.title, { marginTop: 22 }]}>
        Mot de passe oublié ?
      </Text>

      <Text style={styles.subtitle}>
        Saisis l'adresse e-mail associée à ton compte. Si le compte est éligible, tu recevras un code de récupération.
      </Text>

      <View style={styles.card}>
        <Field
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />

        <Button
          title="Recevoir mon code"
          onPress={submit}
          loading={busy}
          disabled={busy}
        />
      </View>

      <Pressable
        onPress={() => navigation.navigate('Login')}
        style={{ marginTop: 22 }}
      >
        <Text style={{ textAlign: 'center', color: '#59677D' }}>
          Retour à la connexion
        </Text>
      </Pressable>
    </ScrollView>
  );
}
