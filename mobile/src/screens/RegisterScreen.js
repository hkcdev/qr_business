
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

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim() || !email.trim() || password.length < 8) {
      return Alert.alert(
        'Vérifie le formulaire',
        'Nom, e-mail et mot de passe de 8 caractères minimum sont requis.'
      );
    }

    try {
      setBusy(true);

      const normalizedEmail = email.trim().toLowerCase();

      await register({
        name: name.trim(),
        email: normalizedEmail,
        password
      });

      navigation.navigate('EmailVerification', {
        email: normalizedEmail
      });

    } catch (error) {
      Alert.alert(
        'Inscription impossible',
        getErrorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
    >
      <Text
        style={{
          color: '#3157D5',
          fontWeight: '900',
          letterSpacing: 2,
          marginTop: 30
        }}
      >
        QR BUSINESS
      </Text>

      <Text style={[styles.title, { marginTop: 18 }]}>
        Créez votre espace.
      </Text>

      <Text style={styles.subtitle}>
        Découvrez les entreprises, scannez les QR codes et consultez les annonces.
        Vous pourrez créer votre entreprise plus tard.
      </Text>

      <Field
        label="Votre nom"
        value={name}
        onChangeText={setName}
      />

      <Field
        label="Adresse e-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />

      <Field
        label="Mot de passe (8 caractères minimum)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <Button
        title="Créer mon compte"
        onPress={submit}
        loading={busy}
        disabled={busy}
      />

      <Pressable
        onPress={() => navigation.navigate('Login')}
        style={{ marginTop: 22 }}
      >
        <Text style={{ textAlign: 'center', color: '#59677D' }}>
          Déjà inscrit ?{' '}
          <Text style={{ color: '#3157D5', fontWeight: '800' }}>
            Se connecter
          </Text>
        </Text>
      </Pressable>
    </ScrollView>
  );
}
