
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

export default function ResetPasswordScreen({ route, navigation }) {
  const { email } = route.params || {};

  const { resetPassword } = useAuth();

  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const cleanCode = code.replace(/\D/g, '');

    if (cleanCode.length !== 6) {
      return Alert.alert(
        'Code invalide',
        'Saisis les 6 chiffres reçus par e-mail.'
      );
    }

    if (newPassword.length < 8) {
      return Alert.alert(
        'Mot de passe trop court',
        'Le nouveau mot de passe doit contenir au moins 8 caractères.'
      );
    }

    if (newPassword !== confirmPassword) {
      return Alert.alert(
        'Confirmation incorrecte',
        'Les deux mots de passe ne correspondent pas.'
      );
    }

    try {
      setBusy(true);

      const result = await resetPassword(
        email,
        cleanCode,
        newPassword
      );

      Alert.alert(
        'Mot de passe modifié',
        result.message || 'Ton mot de passe a été réinitialisé.',
        [
          {
            text: 'Se connecter',
            onPress: () => navigation.navigate('Login')
          }
        ]
      );

    } catch (error) {
      Alert.alert(
        'Réinitialisation impossible',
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
        Nouveau mot de passe.
      </Text>

      <Text style={styles.subtitle}>
        Entre le code reçu sur {email}, puis définis ton nouveau mot de passe.
      </Text>

      <View style={styles.card}>
        <Field
          label="Code de récupération"
          value={code}
          onChangeText={(value) =>
            setCode(value.replace(/\D/g, '').slice(0, 6))
          }
          placeholder="000000"
          keyboardType="number-pad"
        />

        <Field
          label="Nouveau mot de passe"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
        />

        <Field
          label="Confirmer le nouveau mot de passe"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        <Button
          title="Réinitialiser le mot de passe"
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
