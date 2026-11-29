
import React, { useState } from 'react';
import {
  Alert,
  Text,
  View,
  TouchableOpacity
} from 'react-native';

import {
  CameraView,
  useCameraPermissions
} from 'expo-camera';

import { Button, styles } from '../components/UI';

export default function ScannerScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);

  const onScanned = ({ data }) => {
    if (locked) return;

    setLocked(true);

    try {
      const url = new URL(data);

      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('Adresse non valide');
      }

      const pathname = url.pathname.replace(/\/+$/, '');

      let slug = null;

      // Format actuel généré par HomeScreen.js :
      // /api/businesses/public/identifiant
      const publicMatch = pathname.match(
        /\/api\/businesses\/public\/([^/]+)$/
      );

      // Ancien format éventuellement utilisé :
      // /b/identifiant
      const legacyMatch = pathname.match(
        /\/b\/([^/]+)$/
      );

      if (publicMatch) {
        slug = decodeURIComponent(publicMatch[1]);
      } else if (legacyMatch) {
        slug = decodeURIComponent(legacyMatch[1]);
      } else {
        throw new Error('QR code non reconnu');
      }

      if (!slug) {
        throw new Error('Identifiant manquant');
      }

      navigation.replace('PublicBusiness', { slug });

    } catch (error) {
      console.log('Erreur lecture QR :', error);
      
      Alert.alert(
        'QR code non reconnu',
        'Cette adresse ne correspond pas à une fiche QR BUSINESS.',
        [
          {
            text: 'Réessayer',
            onPress: () => setLocked(false)
          }
        ]
      );
    }
  };

  if (!permission) {
    return (
      <View style={[
        styles.page,
        {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center'
        }
      ]}>
        <Text style={styles.subtitle}>
          Vérification de la caméra...
        </Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[
        styles.page,
        {
          flex: 1,
          justifyContent: 'center'
        }
      ]}>
        <Text style={{ fontSize: 45, marginBottom: 18 }}>
          📷
        </Text>

        <Text style={styles.title}>
          Autoriser la caméra
        </Text>

        <Text style={[styles.subtitle, { marginTop: 10 }]}>
          QR BUSINESS utilise votre caméra uniquement pour
          lire les QR codes des entreprises.
        </Text>

        <Button
          title="Autoriser la caméra"
          onPress={requestPermission}
        />

        <Button
          title="Retour"
          secondary
          onPress={() => navigation.goBack()}
        />
      </View>
    );
  }

  return (
    <View style={{
      flex: 1,
      backgroundColor: '#101827'
    }}>
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['qr']
        }}
        onBarcodeScanned={locked ? undefined : onScanned}
      />

      <View style={{
        position: 'absolute',
        top: 55,
        left: 22,
        right: 22
      }}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            backgroundColor: 'rgba(255,255,255,0.16)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 22
          }}
        >
          <Text style={{
            color: '#FFFFFF',
            fontSize: 24
          }}>
            ‹
          </Text>
        </TouchableOpacity>

        <Text style={{
          color: '#FFFFFF',
          fontSize: 25,
          fontWeight: '900'
        }}>
          Scanner un QR code
        </Text>

        <Text style={{
          color: '#E0E7F4',
          marginTop: 8,
          fontSize: 14,
          lineHeight: 21
        }}>
          Cadrez le QR code d'une entreprise pour découvrir
          sa fiche professionnelle.
        </Text>
      </View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: '35%',
          alignSelf: 'center',
          width: 245,
          height: 245,
          borderWidth: 3,
          borderColor: '#FFFFFF',
          borderRadius: 25,
          backgroundColor: 'transparent'
        }}
      >
        <View style={{
          position: 'absolute',
          width: 35,
          height: 5,
          backgroundColor: '#3157D5',
          top: -3,
          left: -3
        }} />

        <View style={{
          position: 'absolute',
          width: 35,
          height: 5,
          backgroundColor: '#3157D5',
          bottom: -3,
          right: -3
        }} />
      </View>

      <View style={{
        position: 'absolute',
        bottom: 35,
        left: 22,
        right: 22,
        alignItems: 'center'
      }}>
        <Text style={{
          color: '#FFFFFF',
          textAlign: 'center',
          fontSize: 13,
          marginBottom: 20
        }}>
          {locked
            ? 'Lecture terminée...'
            : 'Placez le QR code à l’intérieur du cadre'}
        </Text>

        {locked && (
          <View style={{
            width: '100%',
            marginBottom: 10
          }}>
            <Button
              title="Scanner à nouveau"
              onPress={() => setLocked(false)}
            />
          </View>
        )}

        <View style={{ width: '100%' }}>
          <Button
            title="Retour à l'accueil"
            secondary
            onPress={() => navigation.goBack()}
          />
        </View>
      </View>
    </View>
  );
}
