
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import QRCode from 'react-native-qrcode-svg';
import ViewShot from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library/legacy';

import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../services/api';

const COLORS = {
  navy: '#14213D',
  blue: '#3157D5',
  blueLight: '#EAF0FF',
  background: '#F4F6FA',
  white: '#FFFFFF',
  text: '#18243A',
  muted: '#778399',
  border: '#E8ECF3',
  green: '#15966B',
  greenLight: '#E7F7F0',
  orange: '#D98A28',
  orangeLight: '#FFF3E2',
  red: '#D04D58',
  purple: '#7956C9',
  purpleLight: '#F0EBFC'
};

function IconTile({
  symbol,
  color = COLORS.blue,
  background = COLORS.blueLight,
  size = 52
}) {
  return (
    <View
      style={[
        styles.iconTile,
        {
          width: size,
          height: size,
          borderRadius: 16,
          backgroundColor: background
        }
      ]}
    >
      <Text style={{ fontSize: size * 0.43, color, fontWeight: '800' }}>
        {symbol}
      </Text>
    </View>
  );
}

function PrimaryButton({ title, onPress, secondary = false }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.actionButton,
        secondary ? styles.secondaryButton : styles.primaryButton,
        pressed && styles.pressed
      ]}
    >
      <Text
        style={[
          styles.actionButtonText,
          secondary && styles.secondaryButtonText
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.buttonArrow,
          secondary && styles.secondaryButtonText
        ]}
      >
        →
      </Text>
    </Pressable>
  );
}

function SectionHeading({ title, subtitle, rightText, onRightPress }) {
  return (
    <View style={styles.sectionHeading}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>

        {subtitle ? (
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        ) : null}
      </View>

      {rightText ? (
        <Pressable onPress={onRightPress} hitSlop={10}>
          <Text style={styles.sectionLink}>{rightText}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function FeatureCard({
  symbol,
  title,
  description,
  onPress,
  color,
  background
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.featureCard,
        pressed && styles.pressed
      ]}
    >
      <IconTile
        symbol={symbol}
        color={color}
        background={background}
      />

      <Text style={styles.featureTitle}>{title}</Text>

      <Text style={styles.featureDescription}>
        {description}
      </Text>

      <View style={styles.featureFooter}>
        <Text style={styles.featureLink}>Accéder</Text>
        <Text style={styles.featureArrow}>→</Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();

  const [business, setBusiness] = useState(null);
  const [busy, setBusy] = useState(true);
  const [downloadingQR, setDownloadingQR] = useState(false);

  const qrCardRef = useRef(null);

  // --------------------------------------------------
  // CHARGEMENT DES INFORMATIONS DE L'ENTREPRISE
  // --------------------------------------------------

  const load = useCallback(async () => {
    try {
      setBusy(true);

      const { data } = await api.get('/businesses/me');

      const businessData = data?.business || data;

      setBusiness(
        businessData && businessData._id
          ? businessData
          : null
      );
    } catch (error) {
      if (error.response?.status === 404) {
        setBusiness(null);
      } else {
        Alert.alert('Chargement', getErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const firstName =
    user?.name?.trim()?.split(' ')[0] || 'Bienvenue';

  // --------------------------------------------------
  // ADRESSE LOCALE DU QR CODE
  // --------------------------------------------------

  const apiBaseUrl = (api.defaults.baseURL || '')
    .trim()
    .replace(/\/+$/, '');

  const qrValue = business?.slug
    ? `${apiBaseUrl}/businesses/public/${encodeURIComponent(business.slug)}`
    : '';

  // --------------------------------------------------
  // TÉLÉCHARGEMENT DU QR CODE EN PNG
  // --------------------------------------------------

  const handleDownloadQR = async () => {
    if (!business || !business.slug || !qrValue) {
      Alert.alert(
        'QR code indisponible',
        'Les informations publiques de votre entreprise sont incomplètes.'
      );
      return;
    }

    if (!qrCardRef.current) {
      Alert.alert(
        'Erreur',
        'La carte du QR code est introuvable. Veuillez réessayer.'
      );
      return;
    }

    try {
      setDownloadingQR(true);

    // Conserve ici la suite de ton code actuel.

      // Demander l'autorisation d'enregistrer dans la galerie
      const permission =
        await MediaLibrary.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Autorisation nécessaire',
          'Autorisez QR BUSINESS à enregistrer votre QR code dans la galerie du téléphone.'
        );
        return;
      }

      // Capturer la carte personnalisée au format PNG
      const imageUri = await qrCardRef.current.capture();

      if (!imageUri) {
        throw new Error('Impossible de générer l’image PNG.');
      }

      // Enregistrer le PNG dans la galerie
      await MediaLibrary.saveToLibraryAsync(imageUri);

      Alert.alert(
        'Téléchargement réussi',
        `Le QR code de ${business.name || 'votre entreprise'} a été enregistré dans la galerie de votre téléphone.`
      );
    } catch (error) {
      console.error('Erreur téléchargement QR code :', error);

      Alert.alert(
        'Erreur',
        'Impossible de télécharger le QR code. Veuillez vérifier les autorisations et réessayer.'
      );
    } finally {
      setDownloadingQR(false);
    }
  };

  // --------------------------------------------------
  // DÉCONNEXION
  // --------------------------------------------------

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        {
          text: 'Annuler',
          style: 'cancel'
        },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: logout
        }
      ]
    );
  };

  // --------------------------------------------------
  // ÉCRAN DE CHARGEMENT
  // --------------------------------------------------

  if (busy) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={COLORS.background}
        />

        <View style={styles.loadingLogo}>
          <Text style={styles.loadingLogoText}>Q</Text>
        </View>

        <ActivityIndicator
          size="large"
          color={COLORS.blue}
        />

        <Text style={styles.loadingText}>
          Préparation de votre espace...
        </Text>
      </View>
    );
  }

  // --------------------------------------------------
  // ESPACE PERSONNEL SANS ENTREPRISE
  // --------------------------------------------------

  if (!business) {
    return (
      <View style={styles.screen}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={COLORS.background}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.topBar}>
            <View style={styles.brandContainer}>
              <View style={styles.brandLogo}>
                <Text style={styles.brandLogoText}>Q</Text>
              </View>

              <View>
                <Text style={styles.brandName}>QR BUSINESS</Text>
                <Text style={styles.brandCaption}>
                  VOTRE ESPACE DIGITAL
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleLogout}
              style={styles.logoutButton}
            >
              <Text style={styles.logoutText}>Quitter</Text>
            </Pressable>
          </View>

          <View style={styles.greetingBlock}>
            <Text style={styles.greetingSmall}>
              VOTRE ESPACE PERSONNEL
            </Text>

            <Text style={styles.greetingTitle}>
              Bonjour, {firstName}.
            </Text>

            <Text style={styles.greetingDescription}>
              Explorez votre environnement professionnel et découvrez
              de nouvelles opportunités.
            </Text>
          </View>

          <View style={styles.personalHero}>
            <View style={styles.heroDecorationOne} />
            <View style={styles.heroDecorationTwo} />

            <View style={styles.heroTag}>
              <View style={styles.heroTagDot} />

              <Text style={styles.heroTagText}>
                BIENVENUE SUR QR BUSINESS
              </Text>
            </View>

            <Text style={styles.heroTitle}>
              Le monde professionnel, à portée de scan.
            </Text>

            <Text style={styles.heroDescription}>
              Scannez, découvrez des entreprises et consultez leurs
              informations et publications depuis une seule application.
            </Text>

            <View style={styles.heroBottom}>
              <Text style={styles.heroBottomText}>
                Simple. Rapide. Connecté.
              </Text>

              <Text style={styles.heroSparkle}>✦</Text>
            </View>
          </View>

          <SectionHeading
            title="Que souhaitez-vous faire ?"
            subtitle="Retrouvez rapidement les fonctionnalités principales."
          />

          <View style={styles.featureGrid}>
            <FeatureCard
              symbol="⌗"
              title="Scanner un QR code"
              description="Accédez directement aux fiches des entreprises."
              color={COLORS.blue}
              background={COLORS.blueLight}
              onPress={() => navigation.navigate('Scanner')}
            />

            <FeatureCard
              symbol="▤"
              title="Découvrir les annonces"
              description="Consultez les offres et publications publiques."
              color={COLORS.orange}
              background={COLORS.orangeLight}
              onPress={() => navigation.navigate('Announcements')}
            />
          </View>

          <View style={styles.businessCta}>
            <View style={styles.businessCtaTop}>
              <IconTile
                symbol="＋"
                color={COLORS.green}
                background={COLORS.greenLight}
              />

              <View style={styles.businessCtaBadge}>
                <Text style={styles.businessCtaBadgeText}>
                  ESPACE PRO
                </Text>
              </View>
            </View>

            <Text style={styles.businessCtaTitle}>
              Vous dirigez une entreprise ?
            </Text>

            <Text style={styles.businessCtaDescription}>
              Créez votre fiche professionnelle, ajoutez vos coordonnées
              et obtenez votre QR code personnalisé.
            </Text>

            <PrimaryButton
              title="Créer ma fiche entreprise"
              onPress={() => navigation.navigate('Business')}
            />
          </View>

          <View style={styles.infoStrip}>
            <Text style={styles.infoIcon}>ⓘ</Text>

            <Text style={styles.infoText}>
              Vous pouvez utiliser QR BUSINESS même sans posséder
              d'entreprise.
            </Text>
          </View>

          <Text style={styles.footerText}>
            QR BUSINESS · Votre identité professionnelle digitale
          </Text>
        </ScrollView>
      </View>
    );
  }

  // --------------------------------------------------
  // ESPACE ENTREPRISE
  // --------------------------------------------------

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.background}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.topBar}>
          <View style={styles.brandContainer}>
            <View style={styles.brandLogo}>
              <Text style={styles.brandLogoText}>Q</Text>
            </View>

            <View>
              <Text style={styles.brandName}>QR BUSINESS</Text>
              <Text style={styles.brandCaption}>
                ESPACE ENTREPRISE
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleLogout}
            style={styles.logoutButton}
          >
            <Text style={styles.logoutText}>Quitter</Text>
          </Pressable>
        </View>

        <View style={styles.greetingBlock}>
          <Text style={styles.greetingSmall}>
            TABLEAU DE BORD
          </Text>

          <Text style={styles.greetingTitle}>
            Bonjour, {firstName}.
          </Text>

          <Text style={styles.greetingDescription}>
            Gérez votre présence digitale et développez votre visibilité.
          </Text>
        </View>

        {/* CARTE ENTREPRISE */}

        <View style={styles.companyHero}>
          <View style={styles.companyHeroTop}>
            <View style={styles.companyHeroLabel}>
              <View style={styles.onlineDot} />

              <Text style={styles.companyHeroLabelText}>
                VOTRE ENTREPRISE
              </Text>
            </View>

            <Text style={styles.companyCategory}>
              {business.category || 'Entreprise'}
            </Text>
          </View>

          <Text style={styles.companyName}>
            {business.name || 'Mon entreprise'}
          </Text>

          <Text style={styles.companySlogan}>
            {business.slogan || 'Votre identité professionnelle sur QR BUSINESS'}
          </Text>

          <View style={styles.companyDivider} />

          <View style={styles.companyStatsRow}>
            <View style={styles.companyStat}>
              <Text style={styles.companyStatValue}>
                {business.scans || 0}
              </Text>

              <Text style={styles.companyStatLabel}>
                Scans enregistrés
              </Text>
            </View>

            <View style={styles.companyStatDivider} />

            <View style={styles.companyStat}>
              <Text style={styles.companyStatValue}>QR</Text>

              <Text style={styles.companyStatLabel}>
                Code personnel
              </Text>
            </View>
          </View>
        </View>

        {/* SECTION QR CODE */}

        <SectionHeading
          title="Votre QR code"
          subtitle="Partagez-le pour permettre aux clients de découvrir votre entreprise."
        />

        <View style={styles.qrCard}>

          {/* CARTE PERSONNALISÉE À ENREGISTRER EN PNG */}

          <ViewShot
            ref={qrCardRef}
            options={{
              format: 'png',
              quality: 1,
              result: 'tmpfile'
            }}
          >
            <View style={styles.downloadableQR}>
              <View style={styles.downloadableBrand}>
                <View style={styles.downloadableLogo}>
                  <Text style={styles.downloadableLogoText}>
                    Q
                  </Text>
                </View>

                <Text style={styles.downloadableBrandName}>
                  QR BUSINESS
                </Text>
              </View>

              <Text style={styles.downloadableCompanyName}>
                {business.name || 'Mon entreprise'}
              </Text>

              <Text style={styles.downloadableSlogan}>
                {business.slogan || 'Votre identité professionnelle'}
              </Text>

              <View style={styles.downloadableCodeContainer}>
                {qrValue ? (
                  <QRCode
                    value={qrValue}
                    size={190}
                    backgroundColor="#FFFFFF"
                    color="#14213D"
                  />
                ) : (
                  <Text style={styles.qrFallback}>
                    QR
                  </Text>
                )}
              </View>

              <Text style={styles.downloadableInstruction}>
                Scannez ce QR code pour découvrir notre entreprise.
              </Text>

              <View style={styles.downloadableDivider} />

              <Text style={styles.downloadableDownloadTitle}>
                Télécharger QR BUSINESS
              </Text>

              <View style={styles.downloadableStores}>
                <View style={styles.downloadableStore}>
                  <Text style={styles.downloadableStoreText}>
                    Google Play
                  </Text>
                </View>

                <View style={styles.downloadableStore}>
                  <Text style={styles.downloadableStoreText}>
                    Apple App Store
                  </Text>
                </View>
              </View>
            </View>
          </ViewShot>

          {/* INFORMATIONS ET TÉLÉCHARGEMENT */}

          <Text style={styles.qrTitle}>
            Votre identité, en un scan.
          </Text>

          <Text style={styles.qrDescription}>
            Votre QR code renvoie vers votre fiche publique. Vos informations
            peuvent évoluer sans avoir à recréer votre code.
          </Text>

          <View style={styles.qrUrlBox}>
            <Text style={styles.qrUrlLabel}>
              IDENTIFIANT PUBLIC
            </Text>

            <Text style={styles.qrUrlValue} numberOfLines={1}>
              {business.slug || 'Non disponible'}
            </Text>
          </View>

          <Pressable
            onPress={handleDownloadQR}
            disabled={downloadingQR || !qrValue}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.downloadQRButton,
              pressed && styles.pressed,
              (downloadingQR || !qrValue) && { opacity: 0.6 }
            ]}
          >
            {downloadingQR ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.downloadQRButtonText}>
                ↓  Télécharger mon QR code
              </Text>
            )}
          </Pressable>
        </View>

        {/* GESTION DE L'ACTIVITÉ */}

        <SectionHeading
          title="Gestion de votre activité"
          subtitle="Les outils essentiels pour votre présence professionnelle."
        />

        <View style={styles.featureGrid}>
          <FeatureCard
            symbol="✎"
            title="Ma fiche entreprise"
            description="Modifiez vos coordonnées, votre logo et votre profil."
            color={COLORS.blue}
            background={COLORS.blueLight}
            onPress={() => navigation.navigate('Business', { business })}
          />

          <FeatureCard
            symbol="▤"
            title="Mes annonces"
            description="Publiez vos offres et consultez les annonces disponibles."
            color={COLORS.orange}
            background={COLORS.orangeLight}
            onPress={() => navigation.navigate('Announcements')}
          />

          <FeatureCard
            symbol="◷"
            title="Statistiques"
            description="Suivez les consultations de vos publications."
            color={COLORS.purple}
            background={COLORS.purpleLight}
            onPress={() => navigation.navigate('AnnouncementStats')}
          />

          <FeatureCard
            symbol="⌗"
            title="Scanner"
            description="Découvrez les fiches des autres entreprises."
            color={COLORS.green}
            background={COLORS.greenLight}
            onPress={() => navigation.navigate('Scanner')}
          />
        </View>

        {/* CONSEIL */}

        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <Text style={styles.tipIconText}>✦</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>
              Optimisez votre visibilité
            </Text>

            <Text style={styles.tipDescription}>
              Ajoutez un logo, un numéro de téléphone et une adresse complète
              pour rendre votre fiche plus attractive.
            </Text>
          </View>
        </View>

        <Text style={styles.footerText}>
          QR BUSINESS · Votre identité professionnelle digitale
        </Text>
      </ScrollView>
    </View>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 38
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center'
  },

  loadingLogo: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: COLORS.navy,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24
  },

  loadingLogoText: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: '900'
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 13
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 27
  },

  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11
  },

  brandLogo: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center'
  },

  brandLogoText: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: '900'
  },

  brandName: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.7
  },

  brandCaption: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginTop: 3
  },

  logoutButton: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    backgroundColor: '#FCEDEF',
    borderRadius: 10
  },

  logoutText: {
    color: COLORS.red,
    fontWeight: '800',
    fontSize: 12
  },

  greetingBlock: {
    marginBottom: 23
  },

  greetingSmall: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 8
  },

  greetingTitle: {
    color: COLORS.navy,
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.7
  },

  greetingDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 7
  },

  personalHero: {
    backgroundColor: COLORS.navy,
    borderRadius: 23,
    padding: 22,
    marginBottom: 29,
    overflow: 'hidden'
  },

  heroDecorationOne: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#253B68',
    right: -80,
    top: -90
  },

  heroDecorationTwo: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1,
    borderColor: '#405580',
    right: -28,
    bottom: -58
  },

  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#253B68',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7
  },

  heroTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6ED6AD',
    marginRight: 7
  },

  heroTagText: {
    color: '#DCE6FF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8
  },

  heroTitle: {
    color: COLORS.white,
    fontSize: 25,
    lineHeight: 33,
    fontWeight: '900',
    marginTop: 19,
    maxWidth: 290
  },

  heroDescription: {
    color: '#C1CDE2',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10
  },

  heroBottom: {
    borderTopWidth: 1,
    borderTopColor: '#34486D',
    marginTop: 20,
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },

  heroBottomText: {
    color: '#AFC0DF',
    fontSize: 11,
    fontWeight: '700'
  },

  heroSparkle: {
    color: '#8DA8F8',
    fontSize: 23
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 3
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3
  },

  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4
  },

  sectionLink: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 8
  },

  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 25
  },

  featureCard: {
    width: '48.2%',
    minHeight: 190,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12
  },

  iconTile: {
    justifyContent: 'center',
    alignItems: 'center'
  },

  featureTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 13
  },

  featureDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
    flex: 1
  },

  featureFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 13,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6'
  },

  featureLink: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: '800'
  },

  featureArrow: {
    color: COLORS.blue,
    fontSize: 17,
    fontWeight: '800'
  },

  businessCta: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 19,
    marginBottom: 16
  },

  businessCtaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  businessCtaBadge: {
    backgroundColor: COLORS.greenLight,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6
  },

  businessCtaBadgeText: {
    color: COLORS.green,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7
  },

  businessCtaTitle: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 17
  },

  businessCtaDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 17
  },

  actionButton: {
    minHeight: 48,
    borderRadius: 13,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  primaryButton: {
    backgroundColor: COLORS.blue
  },

  secondaryButton: {
    backgroundColor: COLORS.blueLight,
    borderWidth: 1,
    borderColor: '#D9E3FF'
  },

  actionButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800'
  },

  secondaryButtonText: {
    color: COLORS.blue
  },

  buttonArrow: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700'
  },

  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.985 }]
  },

  infoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF0FF',
    padding: 13,
    borderRadius: 13,
    marginBottom: 23
  },

  infoIcon: {
    color: COLORS.blue,
    fontSize: 18,
    fontWeight: '900',
    marginRight: 10
  },

  infoText: {
    color: '#50658D',
    fontSize: 11,
    lineHeight: 17,
    flex: 1
  },

  companyHero: {
    backgroundColor: COLORS.navy,
    borderRadius: 22,
    padding: 20,
    marginBottom: 27
  },

  companyHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  companyHeroLabel: {
    flexDirection: 'row',
    alignItems: 'center'
  },

  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#5ED5A5',
    marginRight: 7
  },

  companyHeroLabelText: {
    color: '#B8C8E8',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1
  },

  companyCategory: {
    color: '#D5DFF1',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: '#2A3E64',
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 6
  },

  companyName: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 18,
    letterSpacing: -0.5
  },

  companySlogan: {
    color: '#C3CEE2',
    fontSize: 12,
    marginTop: 6,
    lineHeight: 19
  },

  companyDivider: {
    height: 1,
    backgroundColor: '#34486D',
    marginVertical: 20
  },

  companyStatsRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },

  companyStat: {
    flex: 1
  },

  companyStatValue: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '900'
  },

  companyStatLabel: {
    color: '#AFC0DF',
    fontSize: 10,
    marginTop: 4
  },

  companyStatDivider: {
    width: 1,
    height: 39,
    backgroundColor: '#405477',
    marginHorizontal: 17
  },

  // CARTE QR CODE

  qrCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
    marginBottom: 27
  },

  qrCodeContainer: {
    width: 210,
    height: 210,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white
  },

  qrFallback: {
    color: COLORS.navy,
    fontSize: 30,
    fontWeight: '900'
  },

  qrTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 17
  },

  qrDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 7
  },

  qrUrlBox: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    marginTop: 16
  },

  qrUrlLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1
  },

  qrUrlValue: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 5
  },

  // CARTE PNG PERSONNALISÉE

  downloadableQR: {
    width: 300,
    backgroundColor: '#FFFFFF',
    padding: 20,
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8ECF3'
  },

  downloadableBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18
  },

  downloadableLogo: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#14213D',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9
  },

  downloadableLogoText: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900'
  },

  downloadableBrandName: {
    color: '#14213D',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1
  },

  downloadableCompanyName: {
    color: '#14213D',
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 5
  },

  downloadableSlogan: {
    color: '#778399',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 18
  },

  downloadableCodeContainer: {
    width: 220,
    height: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E8ECF3',
    justifyContent: 'center',
    alignItems: 'center'
  },

  downloadableInstruction: {
    color: '#526078',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 17,
    paddingHorizontal: 8
  },

  downloadableDivider: {
    width: '100%',
    height: 1,
    backgroundColor: '#E8ECF3',
    marginVertical: 18
  },

  downloadableDownloadTitle: {
    color: '#14213D',
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 12
  },

  downloadableStores: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9
  },

  downloadableStore: {
    flex: 1,
    minHeight: 38,
    backgroundColor: '#14213D',
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5
  },

  downloadableStoreText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center'
  },

  downloadQRButton: {
    width: '100%',
    minHeight: 49,
    backgroundColor: '#3157D5',
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 19
  },

  downloadQRButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900'
  },

  // CONSEIL

  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EEF2FF',
    borderRadius: 17,
    padding: 15,
    marginTop: 1,
    marginBottom: 23
  },

  tipIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: '#DDE5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },

  tipIconText: {
    color: COLORS.blue,
    fontSize: 21,
    fontWeight: '900'
  },

  tipTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '900'
  },

  tipDescription: {
    color: '#647493',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 5
  },

  footerText: {
    color: '#9AA4B5',
    textAlign: 'center',
    fontSize: 10,
    marginTop: 8
  }
});
