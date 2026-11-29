
import React, { useEffect, useState } from 'react';

import {
  Alert,
  ScrollView,
  Text,
  View,
  Image,
  ActivityIndicator,
  StyleSheet
} from 'react-native';

import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

import {
  Button,
  Field,
  SelectField,
  styles
} from '../components/UI';

import api, { getErrorMessage } from '../services/api';

// Secteurs d'activité
const BUSINESS_CATEGORIES = [
  'Agriculture et élevage',
  'Agroalimentaire',
  'Commerce et distribution',
  'Bâtiment et travaux publics (BTP)',
  'Transport et logistique',
  'Informatique et technologies',
  'Télécommunications',
  'Santé et pharmacie',
  'Éducation et formation',
  'Finance et assurance',
  'Banque et microfinance',
  'Hôtellerie et restauration',
  'Tourisme et loisirs',
  'Immobilier',
  'Industrie et fabrication',
  'Beauté et bien-être',
  'Mode et habillement',
  'Services professionnels',
  'Artisanat',
  'Administration et services publics',
  'Autre'
];

// Construire l'adresse complète du logo
const getLogoUri = (logoUrl) => {
  if (!logoUrl) return null;

  if (
    logoUrl.startsWith('http://') ||
    logoUrl.startsWith('https://')
  ) {
    return logoUrl;
  }

  const baseURL = (api.defaults.baseURL || '')
    .replace(/\/api\/?$/, '');

  return `${baseURL}${logoUrl.startsWith('/') ? '' : '/'}${logoUrl}`;
};

export default function BusinessScreen({ route, navigation }) {
  const initial = route.params?.business || {};

  // Si aucune entreprise n'est transmise, il s'agit d'une création.
  const isCreating = !route.params?.business;

  const [form, setForm] = useState({
    name: initial.name || '',
    slogan: initial.slogan || '',
    logoUrl: initial.logoUrl || '',
    email: initial.email || '',
    phone: initial.phone || '',
    address: initial.address || '',
    category: initial.category || ''
  });

  const [busy, setBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);

  const set = (key, value) => {
    setForm(old => ({
      ...old,
      [key]: value
    }));
  };

  useEffect(() => {
    const business = route.params?.business;

    if (business) {
      setForm({
        name: business.name || '',
        slogan: business.slogan || '',
        logoUrl: business.logoUrl || '',
        email: business.email || '',
        phone: business.phone || '',
        address: business.address || '',
        category: business.category || ''
      });
    }
  }, [route.params?.business]);

  // Sélectionner et importer un logo
  const selectLogo = async () => {
    if (isCreating) {
      return Alert.alert(
        'Créez d’abord votre fiche',
        'Enregistrez les informations de votre entreprise avant d’ajouter son logo.'
      );
    }

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        return Alert.alert(
          'Autorisation nécessaire',
          'Autorisez QR BUSINESS à accéder à votre galerie pour choisir un logo.'
        );
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        return Alert.alert(
          'Image trop volumineuse',
          'Veuillez choisir une image de 5 Mo maximum.'
        );
      }

      const extension = asset.mimeType?.includes('png')
        ? 'png'
        : asset.mimeType?.includes('webp')
          ? 'webp'
          : 'jpg';

      const formData = new FormData();

      formData.append('logo', {
        uri: asset.uri,
        name: asset.fileName || `logo.${extension}`,
        type: asset.mimeType ||
          `image/${extension === 'jpg' ? 'jpeg' : extension}`
      });

      setLogoBusy(true);

      const response = await api.post(
        '/businesses/me/logo',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      set('logoUrl', response.data.logoUrl);

      Alert.alert(
        'Logo importé',
        'Votre nouveau logo a été enregistré avec succès.'
      );

    } catch (error) {
      Alert.alert(
        'Importation impossible',
        getErrorMessage(error)
      );
    } finally {
      setLogoBusy(false);
    }
  };

  // Créer ou modifier la fiche entreprise
  const save = async () => {
    if (form.name.trim().length < 2) {
      return Alert.alert(
        'Nom requis',
        'Le nom de l’entreprise doit contenir au moins 2 caractères.'
      );
    }

    try {
      setBusy(true);

      const payload = {
        name: form.name.trim(),
        slogan: form.slogan.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        category: form.category || 'Entreprise'
      };

      let response;

      if (isCreating) {
        // Première création
        response = await api.post('/businesses', payload);
      } else {
        // Modification d'une entreprise existante
        response = await api.put('/businesses/me', payload);
      }

      const business = response.data.business || response.data;

      if (!business?._id) {
        throw new Error(
          'La fiche a été enregistrée, mais les informations reçues sont incomplètes.'
        );
      }

      Alert.alert(
        isCreating ? 'Entreprise créée' : 'Modifications enregistrées',
        isCreating
          ? 'Votre fiche entreprise a été créée. Vous pouvez maintenant ajouter votre logo et publier votre position GPS.'
          : 'Votre fiche entreprise a été mise à jour.',
        [
          {
            text: 'Continuer',
            onPress: () => navigation.goBack()
          }
        ]
      );

    } catch (error) {
      Alert.alert(
        'Enregistrement impossible',
        error.response?.data?.message ||
          error.message ||
          getErrorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  };

  // Publier la position GPS
  const publishLocation = async () => {
    if (isCreating) {
      return Alert.alert(
        'Créez d’abord votre fiche',
        'Enregistrez votre entreprise avant de publier sa position GPS.'
      );
    }

    try {
      setLocationBusy(true);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        return Alert.alert(
          'Autorisation nécessaire',
          'Autorisez la localisation pendant l’utilisation pour publier votre position.'
        );
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });

      await api.put('/businesses/me/location', {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        mode: 'live'
      });

      Alert.alert(
        'Position publiée',
        'La position actuelle est maintenant visible sur votre fiche publique.'
      );

    } catch (error) {
      Alert.alert(
        'Localisation indisponible',
        getErrorMessage(error)
      );
    } finally {
      setLocationBusy(false);
    }
  };

  const logoUri = getLogoUri(form.logoUrl);

  const categoryOptions = form.category &&
    !BUSINESS_CATEGORIES.includes(form.category)
      ? [...BUSINESS_CATEGORIES, form.category]
      : BUSINESS_CATEGORIES;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text
        style={{
          color: '#3157D5',
          fontWeight: '900',
          marginTop: 20
        }}
      >
        {isCreating ? 'ESPACE PROFESSIONNEL' : 'MON ENTREPRISE'}
      </Text>

      <Text style={[styles.title, { marginTop: 8 }]}>
        {isCreating ? 'Créer mon entreprise' : 'Votre fiche publique'}
      </Text>

      <Text style={styles.subtitle}>
        {isCreating
          ? 'Renseignez les informations de votre entreprise pour créer votre espace professionnel QR BUSINESS.'
          : 'Ces informations seront visibles par toute personne qui consulte votre fiche publique.'}
      </Text>

      {/* Logo */}
      <View style={localStyles.logoSection}>
        <Text style={localStyles.sectionTitle}>
          LOGO DE L'ENTREPRISE
        </Text>

        <View style={localStyles.logoContainer}>
          {logoUri ? (
            <Image
              source={{ uri: logoUri }}
              style={localStyles.logo}
              resizeMode="contain"
            />
          ) : (
            <View style={localStyles.logoPlaceholder}>
              <Text style={localStyles.logoIcon}>+</Text>
              <Text style={localStyles.placeholderText}>
                Aucun logo
              </Text>
            </View>
          )}
        </View>

        <Button
          title={
            logoBusy
              ? 'Importation en cours...'
              : isCreating
                ? 'Disponible après création'
                : 'Choisir un logo dans la galerie'
          }
          onPress={selectLogo}
          loading={logoBusy}
          disabled={logoBusy || isCreating}
        />

        {logoBusy && (
          <ActivityIndicator
            size="small"
            color="#3157D5"
            style={{ marginTop: 12 }}
          />
        )}

        <Text style={localStyles.helpText}>
          Formats acceptés : JPG, PNG et WebP. Taille maximale : 5 Mo.
        </Text>
      </View>

      {/* Informations */}
      <Field
        label="Nom de l'entreprise"
        value={form.name}
        onChangeText={v => set('name', v)}
      />

      <Field
        label="Slogan"
        value={form.slogan}
        onChangeText={v => set('slogan', v)}
      />

      <Field
        label="E-mail professionnel"
        value={form.email}
        onChangeText={v => set('email', v)}
        keyboardType="email-address"
      />

      <Field
        label="Téléphone"
        value={form.phone}
        onChangeText={v => set('phone', v)}
        keyboardType="phone-pad"
      />

      <Field
        label="Adresse"
        value={form.address}
        onChangeText={v => set('address', v)}
      />

      {/* Secteur d'activité */}
      <SelectField
        label="Secteur d'activité"
        value={form.category}
        onValueChange={value => set('category', value)}
        options={categoryOptions}
        placeholder="Choisir un secteur d'activité"
      />

      {/* Bouton principal */}
      <Button
        title={
          busy
            ? 'Enregistrement en cours...'
            : isCreating
              ? 'Créer mon entreprise'
              : 'Enregistrer les modifications'
        }
        onPress={save}
        loading={busy}
        disabled={busy}
      />

      {/* GPS */}
      <View style={{ marginTop: 15 }}>
        <Button
          title={
            locationBusy
              ? 'Publication en cours...'
              : 'Publier ma position GPS actuelle'
          }
          secondary
          onPress={publishLocation}
          loading={locationBusy}
          disabled={locationBusy || isCreating}
        />
      </View>

      <Text style={[styles.muted, { marginTop: 10 }]}>
        La position GPS n'est publiée qu'après votre action. Elle ne se met pas à jour automatiquement en arrière-plan.
      </Text>

      {isCreating && (
        <View style={localStyles.infoBox}>
          <Text style={localStyles.infoTitle}>
            Après la création
          </Text>
          <Text style={localStyles.infoText}>
            Vous pourrez ajouter votre logo, publier la position de votre entreprise, générer votre QR code et gérer vos annonces.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  logoSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginTop: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E8EAF0'
  },

  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#64748B',
    marginBottom: 16,
    letterSpacing: 1
  },

  logoContainer: {
    alignItems: 'center',
    marginBottom: 18
  },

  logo: {
    width: 125,
    height: 125,
    borderRadius: 16,
    backgroundColor: '#F8FAFC'
  },

  logoPlaceholder: {
    width: 125,
    height: 125,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center'
  },

  logoIcon: {
    fontSize: 40,
    color: '#3157D5',
    fontWeight: '300'
  },

  placeholderText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5
  },

  helpText: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 12
  },

  infoBox: {
    backgroundColor: '#EEF4FF',
    borderRadius: 14,
    padding: 16,
    marginTop: 22
  },

  infoTitle: {
    color: '#3157D5',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 7
  },

  infoText: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 20
  }
});
