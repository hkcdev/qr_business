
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

export default function EmailVerificationScreen({ route, navigation }) {
  const { email } = route.params || {};

  const { verifyEmail, resendVerification } = useAuth();

  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  const submit = async () => {
    const cleanCode = code.replace(/\D/g, '');

    if (cleanCode.length !== 6) {
      return Alert.alert(
        'Code invalide',
        'Saisis les 6 chiffres reçus par e-mail.'
      );
    }

    try {
      setBusy(true);

      await verifyEmail(email, cleanCode);

      Alert.alert(
        'Compte vérifié',
        'Ton adresse e-mail est confirmée. Bienvenue sur QR BUSINESS !'
      );

    } catch (error) {
      Alert.alert(
        'Vérification impossible',
        getErrorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      setResending(true);

      const result = await resendVerification(email);

      Alert.alert(
        'Demande traitée',
        result.message || 'Vérifie ta boîte e-mail.'
      );

    } catch (error) {
      Alert.alert(
        'Envoi impossible',
        getErrorMessage(error)
      );
    } finally {
      setResending(false);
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
        Vérifiez votre adresse.
      </Text>

      <Text style={styles.subtitle}>
        Nous avons envoyé un code de vérification à :
      </Text>

      <Text
        style={{
          color: '#3157D5',
          fontWeight: '800',
          fontSize: 15,
          marginTop: 12
        }}
      >
        {email}
      </Text>

      <View style={styles.card}>
        <Field
          label="Code de vérification"
          value={code}
          onChangeText={(value) =>
            setCode(value.replace(/\D/g, '').slice(0, 6))
          }
          placeholder="000000"
          keyboardType="number-pad"
        />

        <Button
          title="Vérifier mon adresse"
          onPress={submit}
          loading={busy}
          disabled={busy || resending}
        />

        <Button
          title="Renvoyer le code"
          secondary
          onPress={resend}
          loading={resending}
          disabled={busy || resending}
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
