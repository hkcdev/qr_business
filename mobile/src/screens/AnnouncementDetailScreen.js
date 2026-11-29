
import React, { useEffect, useState, useCallback } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from 'react-native';

import api, { getErrorMessage } from '../services/api';

const C = {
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
  red: '#D04D58'
};

const formatDate = (date) => {
  if (!date) return '';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
};

// Récupérer la base URL de l'API
const getApiBaseUrl = () => {
  const baseURL = api.defaults.baseURL || '';

  return baseURL.replace(/\/+$/, '');
};

// Construire l'URL publique d'une pièce jointe GridFS
const getAttachmentUrl = (file, announcementId) => {
  if (!file) return '';

  // Compatibilité avec les anciennes pièces jointes
  if (typeof file === 'string') {
    if (/^https?:\/\//i.test(file)) return file;

    return '';
  }

  const existingUrl =
    file.url ||
    file.fileUrl ||
    file.secureUrl ||
    file.path ||
    '';

  if (existingUrl) {
    if (/^https?:\/\//i.test(existingUrl)) {
      return existingUrl;
    }

    const baseURL = getApiBaseUrl();

    return `${baseURL}/${String(existingUrl).replace(/^\/+/, '')}`;
  }

  // Nouveau système : stockage MongoDB GridFS
  const fileId =
    file.gridFsId ||
    file.fileId ||
    file._id;

  if (!fileId || !announcementId) return '';

  const baseURL = getApiBaseUrl();

  if (!baseURL) return '';

  return (
    `${baseURL}/announcements/public/` +
    `${encodeURIComponent(String(announcementId))}/attachments/` +
    `${encodeURIComponent(String(fileId))}`
  );
};

const getAttachmentName = (file, index) => {
  if (typeof file === 'string') {
    return `Document ${index + 1}`;
  }

  return (
    file?.originalName ||
    file?.fileName ||
    file?.name ||
    `Document ${index + 1}`
  );
};

const getMimeType = (file) => {
  if (!file || typeof file !== 'object') return '';

  return String(
    file.mimeType ||
    file.mimetype ||
    file.type ||
    ''
  ).toLowerCase();
};

const isImageFile = (file, url) => {
  const mimeType = getMimeType(file);

  if (mimeType.startsWith('image/')) return true;

  return /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(url);
};

const isPdfFile = (file, url) => {
  const mimeType = getMimeType(file);

  return (
    mimeType === 'application/pdf' ||
    /\.pdf(\?.*)?$/i.test(url)
  );
};

// Ouvrir un document sur le téléphone
async function openAttachment(url) {
  if (!url || !/^https?:\/\//i.test(url)) {
    Alert.alert(
      'Document indisponible',
      'Le lien de ce document est invalide.'
    );
    return;
  }

  try {
    const supported = await Linking.canOpenURL(url);

    if (!supported) {
      Alert.alert(
        'Ouverture impossible',
        'Aucune application ne peut ouvrir ce document.'
      );
      return;
    }

    await Linking.openURL(url);
  } catch (error) {
    console.log('Erreur ouverture pièce jointe :', error);

    Alert.alert(
      'Ouverture impossible',
      'Impossible d’ouvrir ce document. Vérifie ta connexion Internet.'
    );
  }
}

function LoadingScreen() {
  return (
    <View style={styles.centerScreen}>
      <ActivityIndicator size="large" color={C.blue} />
      <Text style={styles.loadingText}>
        Chargement de l’annonce...
      </Text>
    </View>
  );
}

function ErrorScreen({ message, onBack, onRetry }) {
  return (
    <View style={styles.centerScreen}>
      <Text style={styles.errorIcon}>!</Text>

      <Text style={styles.errorTitle}>
        Annonce indisponible
      </Text>

      <Text style={styles.errorDescription}>
        {message || 'Impossible de charger cette annonce.'}
      </Text>

      <Pressable style={styles.retryButton} onPress={onRetry}>
        <Text style={styles.retryButtonText}>Réessayer</Text>
      </Pressable>

      <Pressable style={styles.backButton} onPress={onBack}>
        <Text style={styles.backButtonText}>Retour</Text>
      </Pressable>
    </View>
  );
}

// Affichage d'une pièce jointe
function AttachmentCard({
  file,
  index,
  announcementId
}) {
  const url = getAttachmentUrl(file, announcementId);
  const name = getAttachmentName(file, index);
  const image = isImageFile(file, url);
  const pdf = isPdfFile(file, url);

  if (!url) {
    return (
      <View style={styles.unavailableCard}>
        <Text style={styles.unavailableText}>
          {name} : fichier indisponible.
        </Text>
      </View>
    );
  }

  // Affichage direct des images
  if (image) {
    return (
      <View style={styles.attachmentImageCard}>
        <Pressable
          onPress={() => openAttachment(url)}
          style={styles.imagePreviewContainer}
        >
          <Image
            source={{ uri: url }}
            style={styles.attachmentImage}
            resizeMode="contain"
            onError={() => {
              console.log('Impossible de charger l’image :', url);
            }}
          />
        </Pressable>

        <View style={styles.attachmentImageFooter}>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={2} style={styles.attachmentName}>
              {name}
            </Text>

            <Text style={styles.documentSubtitle}>
              Image jointe
            </Text>
          </View>

          <Pressable
            style={styles.smallOpenButton}
            onPress={() => openAttachment(url)}
          >
            <Text style={styles.smallOpenButtonText}>
              Agrandir
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Affichage des PDF et autres documents
  return (
    <Pressable
      onPress={() => openAttachment(url)}
      style={styles.documentCard}
    >
      <View
        style={[
          styles.documentIcon,
          {
            backgroundColor: pdf
              ? C.orangeLight
              : C.blueLight
          }
        ]}
      >
        <Text
          style={[
            styles.documentIconText,
            { color: pdf ? C.orange : C.blue }
          ]}
        >
          {pdf ? 'PDF' : 'DOC'}
        </Text>
      </View>

      <View style={styles.documentContent}>
        <Text numberOfLines={2} style={styles.attachmentName}>
          {name}
        </Text>

        <Text style={styles.documentSubtitle}>
          {pdf ? 'Document PDF · Appuyer pour lire' : 'Pièce jointe · Appuyer pour ouvrir'}
        </Text>
      </View>

      <Text style={styles.documentArrow}>↗</Text>
    </Pressable>
  );
}

export default function AnnouncementDetailScreen({
  route,
  navigation
}) {
  const announcementId = route.params?.announcementId;

  const initialAnnouncement =
    route.params?.announcement || null;

  const [announcement, setAnnouncement] = useState(
    initialAnnouncement
  );

  const [loading, setLoading] = useState(
    !initialAnnouncement
  );

  const [error, setError] = useState('');

  const loadAnnouncement = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const id =
        announcementId ||
        initialAnnouncement?._id;

      if (!id) {
        throw new Error(
          'Identifiant de l’annonce manquant.'
        );
      }

      const { data } = await api.get(
        `/announcements/public/${encodeURIComponent(String(id))}`
      );

      const result =
        data?.announcement || data;

      if (!result?._id) {
        throw new Error(
          'Cette annonce est introuvable.'
        );
      }

      setAnnouncement(result);
    } catch (err) {
      console.log(
        'Erreur chargement annonce :',
        err.response?.data || err.message
      );

      setError(
        err.response?.status === 404
          ? 'Cette annonce est introuvable ou n’est plus publiée.'
          : err.response?.data?.message ||
            err.message ||
            getErrorMessage(err)
      );
    } finally {
      setLoading(false);
    }
  }, [announcementId, initialAnnouncement?._id]);

  useEffect(() => {
    loadAnnouncement();
  }, [loadAnnouncement]);

  if (loading) {
    return (
      <>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={C.background}
        />
        <LoadingScreen />
      </>
    );
  }

  if (error || !announcement) {
    return (
      <>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={C.background}
        />

        <ErrorScreen
          message={error}
          onBack={() => navigation.goBack()}
          onRetry={loadAnnouncement}
        />
      </>
    );
  }

  const details =
    announcement.details &&
    typeof announcement.details === 'object'
      ? Object.entries(announcement.details).filter(
          ([, value]) =>
            value !== null &&
            value !== undefined &&
            String(value).trim() !== ''
        )
      : [];

  const attachments = Array.isArray(
    announcement.attachments
  )
    ? announcement.attachments
    : [];

  const currentAnnouncementId =
    announcement._id || announcementId;

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={C.background}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backCircle}
          >
            <Text style={styles.backCircleText}>‹</Text>
          </Pressable>

          <View style={styles.topBarCenter}>
            <Text style={styles.topBarTitle}>
              Détail de l’annonce
            </Text>

            <Text style={styles.topBarSubtitle}>
              QR BUSINESS
            </Text>
          </View>

          <View style={styles.topBarIcon}>
            <Text style={styles.topBarIconText}>▤</Text>
          </View>
        </View>

        <View style={styles.headerCard}>
          <View style={styles.headerDecoration} />

          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>
              {(announcement.type || 'ANNONCE').toUpperCase()}
            </Text>
          </View>

          <Text style={styles.title}>
            {announcement.title || 'Annonce'}
          </Text>

          <Text style={styles.date}>
            Publié le{' '}
            {formatDate(
              announcement.publishedAt ||
              announcement.createdAt
            )}
          </Text>

          {announcement.business?.name ? (
            <Text style={styles.businessName}>
              {announcement.business.name}
            </Text>
          ) : null}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            Description
          </Text>

          <Text style={styles.description}>
            {announcement.description ||
              'Aucune description disponible.'}
          </Text>
        </View>

        {details.length > 0 ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              Informations complémentaires
            </Text>

            {details.map(([key, value], index) => (
              <View
                key={`${key}-${index}`}
                style={styles.detailRow}
              >
                <Text style={styles.detailLabel}>
                  {key.replace(/[_-]/g, ' ')}
                </Text>

                <Text style={styles.detailValue}>
                  {typeof value === 'object'
                    ? JSON.stringify(value)
                    : String(value)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {announcement.location ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              Lieu
            </Text>

            <View style={styles.locationRow}>
              <Text style={styles.locationIcon}>⌖</Text>

              <Text style={styles.locationText}>
                {announcement.location}
              </Text>
            </View>
          </View>
        ) : null}

        {/* PIÈCES JOINTES */}
        <View style={styles.sectionCard}>
          <View style={styles.attachmentHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Pièces jointes
              </Text>

              <Text style={styles.sectionSubtitle}>
                Consulte les documents et les images associés à cette annonce.
              </Text>
            </View>

            <View style={styles.countBadge}>
              <Text style={styles.countText}>
                {attachments.length}
              </Text>
            </View>
          </View>

          {attachments.length > 0 ? (
            attachments.map((file, index) => (
              <AttachmentCard
                key={
                  file?.gridFsId ||
                  file?._id ||
                  file?.publicId ||
                  index
                }
                file={file}
                index={index}
                announcementId={currentAnnouncementId}
              />
            ))
          ) : (
            <View style={styles.emptyAttachments}>
              <Text style={styles.emptyAttachmentIcon}>
                ▤
              </Text>

              <Text style={styles.emptyAttachmentText}>
                Aucun fichier joint à cette annonce.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>i</Text>

          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>
              Information
            </Text>

            <Text style={styles.infoDescription}>
              Cette annonce est consultable sur QR BUSINESS.
              Les informations affichées sont celles publiées
              par l’entreprise.
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>
          QR BUSINESS · Votre identité professionnelle digitale
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background
  },

  scrollContent: {
    paddingHorizontal: 19,
    paddingTop: 12,
    paddingBottom: 38
  },

  centerScreen: {
    flex: 1,
    backgroundColor: C.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28
  },

  loadingText: {
    color: C.muted,
    fontSize: 12,
    marginTop: 13
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22
  },

  backCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    justifyContent: 'center',
    alignItems: 'center'
  },

  backCircleText: {
    color: C.navy,
    fontSize: 30,
    lineHeight: 34
  },

  topBarCenter: {
    alignItems: 'center'
  },

  topBarTitle: {
    color: C.navy,
    fontSize: 14,
    fontWeight: '900'
  },

  topBarSubtitle: {
    color: C.muted,
    fontSize: 9,
    letterSpacing: 1.3,
    fontWeight: '800',
    marginTop: 3
  },

  topBarIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.blueLight,
    justifyContent: 'center',
    alignItems: 'center'
  },

  topBarIconText: {
    color: C.blue,
    fontSize: 20,
    fontWeight: '900'
  },

  headerCard: {
    backgroundColor: C.navy,
    borderRadius: 20,
    padding: 21,
    overflow: 'hidden',
    marginBottom: 17
  },

  headerDecoration: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: '#253B68',
    right: -75,
    top: -100
  },

  typeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#293D62',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7
  },

  typeBadgeText: {
    color: '#DDE7FA',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7
  },

  title: {
    color: C.white,
    fontSize: 23,
    lineHeight: 31,
    fontWeight: '900',
    marginTop: 19
  },

  date: {
    color: '#C4D0E5',
    fontSize: 11,
    marginTop: 12
  },

  businessName: {
    color: '#8FB0FF',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 9
  },

  sectionCard: {
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 17,
    marginBottom: 15
  },

  sectionTitle: {
    color: C.navy,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 12
  },

  sectionSubtitle: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: -6,
    marginBottom: 13
  },

  description: {
    color: C.text,
    fontSize: 13,
    lineHeight: 23
  },

  detailRow: {
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6'
  },

  detailLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'capitalize'
  },

  detailValue: {
    color: C.text,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 5
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },

  locationIcon: {
    color: C.orange,
    fontSize: 22,
    marginRight: 10
  },

  locationText: {
    flex: 1,
    color: C.text,
    fontSize: 13,
    lineHeight: 20
  },

  attachmentHeader: {
    flexDirection: 'row',
    alignItems: 'center'
  },

  countBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: C.blueLight,
    alignItems: 'center',
    justifyContent: 'center'
  },

  countText: {
    color: C.blue,
    fontWeight: '900',
    fontSize: 13
  },

  documentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    marginTop: 10
  },

  documentIcon: {
    width: 48,
    height: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },

  documentIconText: {
    fontSize: 11,
    fontWeight: '900'
  },

  documentContent: {
    flex: 1,
    marginLeft: 12
  },

  attachmentName: {
    color: C.navy,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800'
  },

  documentSubtitle: {
    color: C.muted,
    fontSize: 10,
    marginTop: 4
  },

  documentArrow: {
    color: C.blue,
    fontSize: 21,
    fontWeight: '900',
    marginLeft: 8
  },

  attachmentImageCard: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    overflow: 'hidden',
    marginTop: 10
  },

  imagePreviewContainer: {
    width: '100%',
    minHeight: 190,
    backgroundColor: C.background,
    justifyContent: 'center',
    alignItems: 'center'
  },

  attachmentImage: {
    width: '100%',
    height: 220,
    backgroundColor: C.background
  },

  attachmentImageFooter: {
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center'
  },

  smallOpenButton: {
    backgroundColor: C.blueLight,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    marginLeft: 10
  },

  smallOpenButtonText: {
    color: C.blue,
    fontSize: 10,
    fontWeight: '900'
  },

  unavailableCard: {
    padding: 13,
    marginTop: 10,
    backgroundColor: C.orangeLight,
    borderRadius: 12
  },

  unavailableText: {
    color: C.orange,
    fontSize: 11,
    lineHeight: 18
  },

  emptyAttachments: {
    alignItems: 'center',
    paddingVertical: 22
  },

  emptyAttachmentIcon: {
    color: C.muted,
    fontSize: 27,
    marginBottom: 8
  },

  emptyAttachmentText: {
    color: C.muted,
    fontSize: 11
  },

  infoCard: {
    flexDirection: 'row',
    backgroundColor: C.blueLight,
    borderRadius: 16,
    padding: 15,
    marginTop: 2,
    marginBottom: 20
  },

  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#D8E3FF',
    color: C.blue,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 17,
    fontWeight: '900',
    marginRight: 12,
    overflow: 'hidden'
  },

  infoTitle: {
    color: C.navy,
    fontSize: 12,
    fontWeight: '900'
  },

  infoDescription: {
    color: '#647493',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 5
  },

  footer: {
    color: '#9AA4B5',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 8
  },

  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: C.orangeLight,
    color: C.orange,
    fontSize: 25,
    fontWeight: '900',
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden'
  },

  errorTitle: {
    color: C.navy,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 18
  },

  errorDescription: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9
  },

  retryButton: {
    backgroundColor: C.blue,
    borderRadius: 12,
    paddingHorizontal: 23,
    paddingVertical: 13,
    marginTop: 22
  },

  retryButtonText: {
    color: C.white,
    fontSize: 12,
    fontWeight: '900'
  },

  backButton: {
    padding: 13,
    marginTop: 5
  },

  backButtonText: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '800'
  }
});
