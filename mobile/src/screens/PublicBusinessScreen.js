import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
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

const getLogoUri = (logoUrl) => {
  if (!logoUrl) return null;

  if (/^https?:\/\//i.test(logoUrl)) {
    return logoUrl;
  }

  const baseURL = (api.defaults.baseURL || '').replace(/\/api\/?$/, '');

  if (!baseURL) return null;

  return `${baseURL}${logoUrl.startsWith('/') ? '' : '/'}${logoUrl}`;
};

const getPublicAttachmentUrl = (announcementId, attachment) => {
  const baseURL = (api.defaults.baseURL || '').replace(/\/+$/, '');

  const fileId =
    attachment?.gridFsId?._id ||
    attachment?.gridFsId ||
    attachment?.fileId;

  if (!baseURL || !announcementId || !fileId) {
    return null;
  }

  return `${baseURL}/announcements/public/${encodeURIComponent(
    announcementId
  )}/attachments/${encodeURIComponent(String(fileId))}`;
};

const openExternalLink = async (url) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(
      'Action impossible',
      'Impossible d’ouvrir cette application ou cette adresse.'
    );
  }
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

function IconBox({ symbol, color = C.blue, background = C.blueLight }) {
  return (
    <View style={[styles.iconBox, { backgroundColor: background }]}>
      <Text style={[styles.iconText, { color }]}>{symbol}</Text>
    </View>
  );
}

function ContactRow({ symbol, title, value, onPress, color = C.blue, background = C.blueLight }) {
  if (!value) return null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.contactRow,
        pressed && styles.pressed
      ]}
    >
      <IconBox symbol={symbol} color={color} background={background} />

      <View style={styles.contactContent}>
        <Text style={styles.contactLabel}>{title}</Text>
        <Text style={styles.contactValue}>{value}</Text>
      </View>

      <Text style={styles.contactArrow}>→</Text>
    </Pressable>
  );
}

function SectionTitle({ title, subtitle, count }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        ) : null}
      </View>

      {count !== undefined ? (
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{count}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function PublicBusinessScreen({ route, navigation }) {
  const { slug } = route.params || {};

  const [business, setBusiness] = useState(null);
  const [announcements, setAnnouncements] = useState([]);

  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [viewerProgress, setViewerProgress] = useState(0);

  const STORY_DURATION = 7000;

  const [loading, setLoading] = useState(true);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);

  const [error, setError] = useState('');
  const [announcementError, setAnnouncementError] = useState('');

  // Charger la fiche de l'entreprise
  useEffect(() => {
    let active = true;

    const loadBusiness = async () => {
      try {
        setLoading(true);
        setError('');

        if (!slug) {
          throw new Error('Identifiant de fiche manquant.');
        }

        const { data } = await api.get(
          `/businesses/public/${encodeURIComponent(slug)}`
        );

        if (!active) return;

        const businessData = data?.business || data;

        if (!businessData?._id) {
          throw new Error('Cette fiche entreprise est introuvable.');
        }

        setBusiness(businessData);

        // Enregistrer la consultation de la fiche
        api.post(
          `/businesses/public/${encodeURIComponent(slug)}/scan`
        ).catch(() => {});

      } catch (err) {
        if (active) {
          setError(
            err.response?.status === 404
              ? 'Cette fiche entreprise est introuvable ou indisponible.'
              : err.message || getErrorMessage(err)
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBusiness();

    return () => {
      active = false;
    };
  }, [slug]);

  // Charger les annonces publiques
  useEffect(() => {
    let active = true;

    const loadAnnouncements = async () => {
      try {
        setLoadingAnnouncements(true);
        setAnnouncementError('');

        if (!slug) return;

        const { data } = await api.get(
          `/announcements/public/business/${encodeURIComponent(slug)}`
        );

        if (!active) return;

        const now = Date.now();

        const visibleAnnouncements = (
          Array.isArray(data?.announcements)
            ? data.announcements
            : []
        ).filter((item) => {
          if (!item.expiresAt) return true;

          const expirationDate = new Date(item.expiresAt).getTime();

          // Conserver l'annonce si la date est invalide,
          // sinon vérifier qu'elle n'est pas expirée.
          return (
            Number.isNaN(expirationDate) ||
            expirationDate > now
          );
        });

        setAnnouncements(visibleAnnouncements);

      } catch (err) {
        if (active) {
          setAnnouncementError(getErrorMessage(err));
        }
      } finally {
        if (active) setLoadingAnnouncements(false);
      }
    };

    loadAnnouncements();

    return () => {
      active = false;
    };
  }, [slug]);

  // Consulter une annonce et enregistrer sa vue
  const openAnnouncement = (item) => {
    navigation.navigate('AnnouncementDetail', {
      announcementId: item._id
    });
  };

  const openStatus = (index) => {
    setViewerIndex(index);
    setViewerProgress(0);
    setViewerVisible(true);
  };

  const closeStatus = () => {
    setViewerVisible(false);
    setViewerProgress(0);
  };

  const nextStatus = () => {
    if (viewerIndex < announcements.length - 1) {
      setViewerIndex((previous) => previous + 1);
      setViewerProgress(0);
    } else {
      closeStatus();
    }
  };

  const previousStatus = () => {
    if (viewerIndex > 0) {
      setViewerIndex((previous) => previous - 1);
      setViewerProgress(0);
    } else {
      setViewerProgress(0);
    }
  };


  const openPublicAttachment = async (announcement, attachment) => {
    const url = getPublicAttachmentUrl(announcement._id, attachment);

    if (!url) {
      Alert.alert(
        'Fichier indisponible',
        'Impossible de retrouver ce fichier.'
      );
      return;
    }

    await openExternalLink(url);
  };


  const openWhatsApp = () => {
    if (!business?.phone) {
      Alert.alert(
        'Numéro indisponible',
        'Cette entreprise n’a pas renseigné de numéro de téléphone.'
      );
      return;
    }

    let phone = String(business.phone).replace(/\D/g, '');

    // Convertir le préfixe international 00 en format WhatsApp
    if (phone.startsWith('00')) {
      phone = phone.slice(2);
    }

    // Ajouter le préfixe de la Côte d'Ivoire si absent
    if (!phone.startsWith('225')) {
      phone = `225${phone}`;
    }

    const message = encodeURIComponent(
      `Bonjour ${business.name || ''}, je vous contacte depuis QR BUSINESS.`
    );

    const whatsappUrl = `https://wa.me/${phone}?text=${message}`;

    openExternalLink(whatsappUrl);
  };

  // Ouvrir Google Maps
  const openMap = () => {
    const latitude = business?.location?.latitude;
    const longitude = business?.location?.longitude;

    let mapsUrl;

    if (latitude != null && longitude != null) {
      mapsUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    } else if (business?.address) {
      mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`;
    } else {
      Alert.alert(
        'Localisation indisponible',
        'Cette entreprise n’a pas encore publié son adresse ou sa position GPS.'
      );
      return;
    }

    openExternalLink(mapsUrl);
  };

  // Progression automatique du lecteur de statuts
  useEffect(() => {
    if (!viewerVisible || announcements.length === 0) {
      return;
    }

    const startTime = Date.now();

    setViewerProgress(0);

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(
        (elapsed / STORY_DURATION) * 100,
        100
      );

      setViewerProgress(progress);

      if (progress >= 100) {
        clearInterval(interval);

        if (viewerIndex < announcements.length - 1) {
          setViewerIndex((previous) => previous + 1);
        } else {
          setViewerVisible(false);
        }
      }
    }, 100);

    return () => clearInterval(interval);
  }, [viewerVisible, viewerIndex, announcements.length]);

  // Écran de chargement
  if (loading) {
    return (
      <View style={styles.centerScreen}>
        <StatusBar barStyle="dark-content" backgroundColor={C.background} />

        <View style={styles.loadingLogo}>
          <Text style={styles.loadingLogoText}>Q</Text>
        </View>

        <ActivityIndicator size="large" color={C.blue} />

        <Text style={styles.loadingText}>
          Chargement de la fiche entreprise...
        </Text>
      </View>
    );
  }

  // Fiche introuvable
  if (error || !business) {
    return (
      <View style={styles.centerScreen}>
        <StatusBar barStyle="dark-content" backgroundColor={C.background} />

        <IconBox symbol="▤" />

        <Text style={styles.errorTitle}>Fiche indisponible</Text>

        <Text style={styles.errorDescription}>
          {error || 'Impossible de retrouver cette entreprise.'}
        </Text>

        <Pressable
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Retour au scanner</Text>
        </Pressable>
      </View>
    );
  }

  const logoUri = getLogoUri(business.logoUrl);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={C.background} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* BARRE SUPERIEURE */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backCircle}
          >
            <Text style={styles.backCircleText}>‹</Text>
          </Pressable>

          <View style={styles.topBarCenter}>
            <Text style={styles.topBarTitle}>Fiche entreprise</Text>
            <Text style={styles.topBarSubtitle}>QR BUSINESS</Text>
          </View>

          <View style={styles.topBarIcon}>
            <Text style={{ color: C.blue, fontSize: 19 }}>⌗</Text>
          </View>
        </View>

        {/* PRESENTATION ENTREPRISE */}
        <View style={styles.profileCard}>
          <View style={styles.profileCover}>
            <View style={styles.coverCircleOne} />
            <View style={styles.coverCircleTwo} />

            <View style={styles.publicBadge}>
              <View style={styles.publicDot} />
              <Text style={styles.publicBadgeText}>FICHE PUBLIQUE</Text>
            </View>
          </View>

          <View style={styles.profileBody}>
            <View style={styles.logoWrapper}>
              {logoUri ? (
                <Image
                  source={{ uri: logoUri }}
                  style={styles.companyLogo}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Text style={styles.logoLetter}>
                    {business.name?.[0]?.toUpperCase() || 'E'}
                  </Text>
                </View>
              )}
            </View>

            <Text style={styles.companyName}>
              {business.name}
            </Text>

            {!!business.slogan && (
              <Text style={styles.companySlogan}>
                {business.slogan}
              </Text>
            )}

            {!!business.category && (
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>
                  {business.category}
                </Text>
              </View>
            )}

            <View style={styles.profileDivider} />

            <View style={styles.profileFooter}>
              <View style={styles.profileFooterItem}>
                <Text style={styles.profileFooterIcon}>✓</Text>
                <Text style={styles.profileFooterText}>Profil public</Text>
              </View>

              <View style={styles.profileFooterItem}>
                <Text style={styles.profileFooterIcon}>⌗</Text>
                <Text style={styles.profileFooterText}>QR BUSINESS</Text>
              </View>
            </View>
          </View>
        </View>

        {/* CONTACTS */}
        <SectionTitle
          title="Contacter l'entreprise"
          subtitle="Retrouvez ses coordonnées et son emplacement."
        />

        <View style={styles.contentCard}>
          <ContactRow
            symbol="☎"
            title="Téléphone"
            value={business.phone}
            onPress={() => openExternalLink(`tel:${business.phone}`)}
            color={C.green}
            background={C.greenLight}
          />

          {business.phone ? (
            <Pressable
              onPress={openWhatsApp}
              style={({ pressed }) => ({
                backgroundColor: '#25D366',
                paddingVertical: 16,
                paddingHorizontal: 18,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 12,
                marginBottom: 12,
                opacity: pressed ? 0.8 : 1,
                flexDirection: 'row'
              })}
            >
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 16,
                  fontWeight: '900'
                }}
              >
                ☎  Contacter sur WhatsApp
              </Text>
            </Pressable>
          ) : null}

          <ContactRow
            symbol="✉"
            title="Adresse e-mail"
            value={business.email}
            onPress={() => openExternalLink(`mailto:${business.email}`)}
            color={C.blue}
            background={C.blueLight}
          />

          <ContactRow
            symbol="⌖"
            title="Adresse"
            value={business.address}
            onPress={openMap}
            color={C.orange}
            background={C.orangeLight}
          />

          {!business.phone && !business.email && !business.address ? (
            <View style={styles.emptyContact}>
              <Text style={styles.emptyContactText}>
                Aucune coordonnée publique n'a encore été renseignée.
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={openMap}
            style={({ pressed }) => [
              styles.mapButton,
              pressed && styles.pressed
            ]}
          >
            <Text style={styles.mapButtonIcon}>⌖</Text>
            <Text style={styles.mapButtonText}>
              Voir la localisation / itinéraire
            </Text>
            <Text style={styles.mapButtonArrow}>→</Text>
          </Pressable>

          {business.location?.updatedAt ? (
            <Text style={styles.locationDate}>
              Position publiée le {formatDate(business.location.updatedAt)}
            </Text>
          ) : null}
        </View>

        {/* ANNONCES */}
        {/* STATUTS ET ANNONCES */}
        <SectionTitle
          title="Actualités & annonces"
          subtitle={`Les publications de ${business.name}.`}
          count={announcements.length}
        />

        <View style={styles.announcementsCard}>
          {loadingAnnouncements ? (
            <View style={styles.loadingAnnouncements}>
              <ActivityIndicator color={C.blue} />
              <Text style={styles.loadingText}>
                Chargement des annonces...
              </Text>
            </View>
          ) : announcementError ? (
            <View style={styles.emptyAnnouncements}>
              <Text style={styles.emptyIcon}>!</Text>
              <Text style={styles.emptyTitle}>
                Annonces momentanément indisponibles
              </Text>
              <Text style={styles.emptyDescription}>
                {announcementError}
              </Text>
            </View>
          ) : announcements.length === 0 ? (
            <View style={styles.emptyAnnouncements}>
              <IconBox
                symbol="▤"
                color={C.orange}
                background={C.orangeLight}
              />

              <Text style={styles.emptyTitle}>
                Aucune annonce pour le moment
              </Text>

              <Text style={styles.emptyDescription}>
                Cette entreprise n'a pas encore publié d'annonce publique.
              </Text>
            </View>
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.statusList}
              >
                {announcements.map((item, index) => (
                  <Pressable
                    key={item._id}
                    onPress={() => openStatus(index)}
                    style={styles.statusItem}
                  >
                    <View style={styles.statusRing}>
                      <View style={styles.statusAvatar}>
                        {logoUri ? (
                          <Image
                            source={{ uri: logoUri }}
                            style={styles.statusLogo}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={styles.statusInitial}>
                            {business.name?.[0]?.toUpperCase() || 'E'}
                          </Text>
                        )}
                      </View>
                    </View>

                    <Text
                      numberOfLines={2}
                      style={styles.statusTitle}
                    >
                      {item.title || 'Annonce'}
                    </Text>

                    <Text style={styles.statusDate}>
                      {formatDate(item.publishedAt || item.createdAt)}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.statusHint}>
                <Text style={styles.statusHintText}>
                  Appuyez sur une publication pour afficher son statut.
                </Text>
              </View>

              <View style={styles.statusExpirationInfo}>
                <Text style={styles.statusExpirationIcon}>◷</Text>
                <Text style={styles.statusExpirationText}>
                  Les annonces restent disponibles jusqu'à leur date d'expiration.
                </Text>
              </View>
            </>
          )}
        </View>

        {/* INFORMATIONS */}
        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Text style={styles.infoIconText}>i</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>À propos de cette fiche</Text>
            <Text style={styles.infoDescription}>
              Cette fiche est publiée sur QR BUSINESS. Vous pouvez contacter
              directement cette entreprise à partir des coordonnées
              qu'elle a rendues publiques.
            </Text>
          </View>
        </View>

        <Text style={styles.footerText}>
          QR BUSINESS · Votre identité professionnelle digitale
        </Text>
        </ScrollView>

        {/* LECTEUR DE STATUTS */}
        <Modal
          visible={viewerVisible}
          animationType="fade"
          presentationStyle="fullScreen"
          onRequestClose={closeStatus}
        >
          <View style={styles.viewerContainer}>
            {announcements[viewerIndex] ? (
              <>
                {/* BARRES DE PROGRESSION */}
                <View style={styles.viewerProgressContainer}>
                  {announcements.map((item, index) => (
                    <View
                      key={item._id}
                      style={styles.viewerProgressBackground}
                    >
                      <View
                        style={[
                          styles.viewerProgressFill,
                          {
                            width:
                              index < viewerIndex
                                ? '100%'
                                : index === viewerIndex
                                  ? `${viewerProgress}%`
                                  : '0%'
                          }
                        ]}
                      />
                    </View>
                  ))}
                </View>

                {/* EN-TÊTE */}
                <View style={styles.viewerHeader}>
                  <View style={styles.viewerBusiness}>
                    {logoUri ? (
                      <Image
                        source={{ uri: logoUri }}
                        style={styles.viewerLogo}
                      />
                    ) : (
                      <View style={styles.viewerLogoPlaceholder}>
                        <Text style={styles.viewerLogoInitial}>
                          {business.name?.[0]?.toUpperCase() || 'E'}
                        </Text>
                      </View>
                    )}

                    <View style={{ flex: 1 }}>
                      <Text style={styles.viewerBusinessName}>
                        {business.name}
                      </Text>

                      <Text style={styles.viewerDate}>
                        {formatDate(
                          announcements[viewerIndex].publishedAt ||
                          announcements[viewerIndex].createdAt
                        )}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={closeStatus}
                    style={styles.viewerCloseButton}
                  >
                    <Text style={styles.viewerCloseText}>✕</Text>
                  </Pressable>
                </View>

                {/* CONTENU */}
                <View style={styles.viewerContent}>
                  <Text style={styles.viewerType}>
                    {announcements[viewerIndex].type || 'ANNONCE'}
                  </Text>

                  <Text style={styles.viewerTitle}>
                    {announcements[viewerIndex].title}
                  </Text>

                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.viewerScrollContent}
                  >
                    <Text style={styles.viewerDescription}>
                      {announcements[viewerIndex].description}
                    </Text>

                    {announcements[viewerIndex].location ? (
                      <Text style={styles.viewerLocation}>
                        ⌖ {announcements[viewerIndex].location}
                      </Text>
                    ) : null}

                    {/* PIÈCES JOINTES */}
                    {Array.isArray(
                      announcements[viewerIndex].attachments
                    ) &&
                    announcements[viewerIndex].attachments.length > 0 ? (
                      <View style={styles.viewerAttachments}>
                        <Text style={styles.viewerAttachmentsTitle}>
                          Documents et fichiers joints
                        </Text>

                        {announcements[viewerIndex].attachments.map(
                          (attachment, index) => {
                            const isImage =
                              attachment.mimeType?.startsWith('image/');

                            const fileUrl = getPublicAttachmentUrl(
                              announcements[viewerIndex]._id,
                              attachment
                            );

                            return (
                              <View
                                key={String(
                                  attachment.gridFsId ||
                                  attachment._id ||
                                  index
                                )}
                                style={styles.viewerAttachment}
                              >
                                {isImage && fileUrl ? (
                                  <Pressable
                                    onPress={() =>
                                      openPublicAttachment(
                                        announcements[viewerIndex],
                                        attachment
                                      )
                                    }
                                  >
                                    <Image
                                      source={{ uri: fileUrl }}
                                      style={styles.viewerImage}
                                      resizeMode="contain"
                                    />
                                  </Pressable>
                                ) : (
                                  <Pressable
                                    onPress={() =>
                                      openPublicAttachment(
                                        announcements[viewerIndex],
                                        attachment
                                      )
                                    }
                                    style={styles.viewerDocument}
                                  >
                                    <Text style={styles.viewerDocumentIcon}>
                                      {attachment.mimeType ===
                                      'application/pdf'
                                        ? 'PDF'
                                        : 'FICHIER'}
                                    </Text>

                                    <View style={{ flex: 1 }}>
                                      <Text style={styles.viewerDocumentName}>
                                        {attachment.originalName ||
                                          'Document joint'}
                                      </Text>

                                      <Text style={styles.viewerDocumentAction}>
                                        Appuyer pour ouvrir
                                      </Text>
                                    </View>

                                    <Text style={styles.viewerDocumentArrow}>
                                      →
                                    </Text>
                                  </Pressable>
                                )}
                              </View>
                            );
                          }
                        )}
                      </View>
                    ) : null}
                  </ScrollView>

                  <Pressable
                    onPress={() =>
                      openAnnouncement(announcements[viewerIndex])
                    }
                    style={styles.viewerDetailsButton}
                  >
                    <Text style={styles.viewerDetailsButtonText}>
                      Lire tous les détails
                    </Text>
                    <Text style={styles.viewerDetailsArrow}>→</Text>
                  </Pressable>
                </View>

                {/* ZONES DE NAVIGATION */}
                <View style={styles.viewerNavigation}>
                  <Pressable
                    onPress={previousStatus}
                    style={styles.viewerNavigationZone}
                  />

                  <Pressable
                    onPress={nextStatus}
                    style={styles.viewerNavigationZone}
                  />
                </View>
              </>
            ) : null}
          </View>
        </Modal>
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

  loadingLogo: {
    width: 55,
    height: 55,
    borderRadius: 18,
    backgroundColor: C.navy,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22
  },

  loadingLogoText: {
    color: C.white,
    fontSize: 29,
    fontWeight: '900'
  },

  loadingText: {
    color: C.muted,
    fontSize: 12,
    marginTop: 12,
    textAlign: 'center'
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

  profileCard: {
    backgroundColor: C.white,
    borderRadius: 21,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 28
  },

  profileCover: {
    height: 105,
    backgroundColor: C.navy,
    overflow: 'hidden',
    padding: 15,
    alignItems: 'flex-end',
    justifyContent: 'flex-start'
  },

  coverCircleOne: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#253B68',
    right: -55,
    top: -115
  },

  coverCircleTwo: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: '#405580',
    right: 65,
    bottom: -65
  },

  publicBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#293D62',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7
  },

  publicDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#61D4A5',
    marginRight: 7
  },

  publicBadgeText: {
    color: '#E0E9F9',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8
  },

  profileBody: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 19
  },

  logoWrapper: {
    width: 100,
    height: 100,
    borderRadius: 25,
    backgroundColor: C.white,
    borderWidth: 4,
    borderColor: C.white,
    marginTop: -51,
    overflow: 'hidden',
    elevation: 3
  },

  companyLogo: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F7F9FC'
  },

  logoPlaceholder: {
    flex: 1,
    backgroundColor: C.blueLight,
    justifyContent: 'center',
    alignItems: 'center'
  },

  logoLetter: {
    color: C.blue,
    fontSize: 38,
    fontWeight: '900'
  },

  companyName: {
    color: C.navy,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 15,
    letterSpacing: -0.5
  },

  companySlogan: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 7
  },

  categoryBadge: {
    backgroundColor: C.blueLight,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 13
  },

  categoryText: {
    color: C.blue,
    fontSize: 11,
    fontWeight: '900'
  },

  profileDivider: {
    width: '100%',
    height: 1,
    backgroundColor: C.border,
    marginTop: 20
  },

  profileFooter: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 15
  },

  profileFooterItem: {
    flexDirection: 'row',
    alignItems: 'center'
  },

  profileFooterIcon: {
    color: C.green,
    fontSize: 14,
    fontWeight: '900',
    marginRight: 6
  },

  profileFooterText: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '700'
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
    marginTop: 2
  },

  sectionTitle: {
    color: C.navy,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3
  },

  sectionSubtitle: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4
  },

  countBadge: {
    minWidth: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: C.blueLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10
  },

  countText: {
    color: C.blue,
    fontWeight: '900',
    fontSize: 13
  },

  contentCard: {
    backgroundColor: C.white,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: C.border,
    padding: 15,
    marginBottom: 27
  },

  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F6'
  },

  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center'
  },

  iconText: {
    fontSize: 21,
    fontWeight: '800'
  },

  contactContent: {
    flex: 1,
    marginLeft: 12
  },

  contactLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '700'
  },

  contactValue: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4
  },

  contactArrow: {
    color: C.blue,
    fontSize: 20,
    fontWeight: '800',
    marginLeft: 8
  },

  emptyContact: {
    padding: 15,
    backgroundColor: C.background,
    borderRadius: 12
  },

  emptyContactText: {
    color: C.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19
  },

  mapButton: {
    minHeight: 49,
    backgroundColor: C.blueLight,
    borderRadius: 13,
    marginTop: 15,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center'
  },

  mapButtonIcon: {
    color: C.blue,
    fontSize: 20,
    fontWeight: '900',
    marginRight: 10
  },

  mapButtonText: {
    color: C.blue,
    fontSize: 12,
    fontWeight: '800',
    flex: 1
  },

  mapButtonArrow: {
    color: C.blue,
    fontSize: 18,
    fontWeight: '900'
  },

  locationDate: {
    color: C.muted,
    fontSize: 10,
    marginTop: 11
  },

  announcementsCard: {
    backgroundColor: C.white,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 22
  },

  loadingAnnouncements: {
    paddingVertical: 30,
    alignItems: 'center'
  },

  emptyAnnouncements: {
    backgroundColor: '#F7F9FC',
    borderRadius: 15,
    padding: 22,
    alignItems: 'center'
  },

  emptyIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.orangeLight,
    color: C.orange,
    fontSize: 23,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontWeight: '900',
    overflow: 'hidden'
  },

  emptyTitle: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 12
  },

  emptyDescription: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6
  },

  announcementItem: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 15,
    padding: 14,
    marginBottom: 11,
    backgroundColor: C.white
  },

  announcementTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  announcementTypeBadge: {
    backgroundColor: C.blueLight,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 6,
    maxWidth: '60%'
  },

  announcementType: {
    color: C.blue,
    fontSize: 9,
    fontWeight: '900'
  },

  announcementDate: {
    color: C.muted,
    fontSize: 10
  },

  announcementTitle: {
    color: C.navy,
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 23,
    marginTop: 12
  },

  announcementDescription: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7
  },

  announcementLocation: {
    color: C.muted,
    fontSize: 11,
    marginTop: 9
  },

  announcementFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6',
    marginTop: 13,
    paddingTop: 11
  },

  readMore: {
    color: C.blue,
    fontSize: 11,
    fontWeight: '900'
  },

  readMoreArrow: {
    color: C.blue,
    fontSize: 18,
    fontWeight: '900'
  },

  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#EAF0FF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 20
  },

  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#D8E3FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },

  infoIconText: {
    color: C.blue,
    fontSize: 17,
    fontWeight: '900'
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

  footerText: {
    color: '#9AA4B5',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 8
  },

  errorTitle: {
    color: C.navy,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 20
  },

  errorDescription: {
    color: C.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 9
  },

  backButton: {
    backgroundColor: C.blue,
    borderRadius: 13,
    paddingHorizontal: 22,
    paddingVertical: 14,
    marginTop: 23
  },

  backButtonText: {
    color: C.white,
    fontWeight: '800',
    fontSize: 12
  },

  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }]
  },

  publicAttachments: {
    marginTop: 15,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: '#E8ECF3'
  },

  publicAttachmentsTitle: {
    color: C.navy,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 10
  },

  publicAttachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F9FC',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 11,
    marginBottom: 8
  },

  publicAttachmentIcon: {
    width: 43,
    height: 43,
    borderRadius: 11,
    backgroundColor: C.blueLight,
    justifyContent: 'center',
    alignItems: 'center'
  },

  publicAttachmentIconText: {
    color: C.blue,
    fontSize: 11,
    fontWeight: '900'
  },

  publicAttachmentInfo: {
    flex: 1,
    marginLeft: 11
  },

  publicAttachmentName: {
    color: C.navy,
    fontSize: 11,
    fontWeight: '800'
  },

  publicAttachmentAction: {
    color: C.blue,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 5
  },

  publicAttachmentArrow: {
    color: C.blue,
    fontSize: 19,
    fontWeight: '900',
    marginLeft: 8
  },

    // LISTE DES STATUTS
  statusList: {
    paddingVertical: 8,
    paddingHorizontal: 2
  },

  statusItem: {
    width: 88,
    alignItems: 'center',
    marginRight: 13
  },

  statusRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: '#3157D5',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4
  },

  statusAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: 'hidden',
    backgroundColor: C.blueLight,
    justifyContent: 'center',
    alignItems: 'center'
  },

  statusLogo: {
    width: '100%',
    height: '100%'
  },

  statusInitial: {
    color: C.blue,
    fontSize: 25,
    fontWeight: '900'
  },

  statusTitle: {
    color: C.navy,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 7,
    width: '100%'
  },

  statusDate: {
    color: C.muted,
    fontSize: 9,
    marginTop: 3
  },

  statusHint: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    marginTop: 12,
    paddingTop: 12
  },

  statusHintText: {
    color: C.muted,
    fontSize: 11,
    textAlign: 'center'
  },

  statusExpirationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.blueLight,
    padding: 11,
    borderRadius: 12,
    marginTop: 12
  },

  statusExpirationIcon: {
    color: C.blue,
    fontSize: 18,
    marginRight: 8
  },

  statusExpirationText: {
    flex: 1,
    color: C.blue,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 16
  },

  // LECTEUR PLEIN ÉCRAN
  viewerContainer: {
    flex: 1,
    backgroundColor: '#101827',
    paddingTop: 45,
    paddingHorizontal: 16,
    paddingBottom: 25
  },

  viewerProgressContainer: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 20
  },

  viewerProgressBackground: {
    flex: 1,
    height: 3,
    borderRadius: 5,
    backgroundColor: '#526078',
    overflow: 'hidden'
  },

  viewerProgressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 5
  },

  viewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30
  },

  viewerBusiness: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },

  viewerLogo: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    marginRight: 11
  },

  viewerLogoPlaceholder: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: C.blue,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11
  },

  viewerLogoInitial: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900'
  },

  viewerBusinessName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900'
  },

  viewerDate: {
    color: '#AAB5C8',
    fontSize: 10,
    marginTop: 4
  },

  viewerCloseButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#263247',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10
  },

  viewerCloseText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800'
  },

  viewerContent: {
    flex: 1,
    justifyContent: 'center'
  },

  viewerType: {
    color: '#9FB7FF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 13
  },

  viewerTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    lineHeight: 34,
    fontWeight: '900',
    marginBottom: 17
  },

  viewerScrollContent: {
    paddingBottom: 20
  },

  viewerDescription: {
    color: '#E4EAF4',
    fontSize: 15,
    lineHeight: 25
  },

  viewerLocation: {
    color: '#AFC1E2',
    fontSize: 12,
    marginTop: 18
  },

  viewerAttachments: {
    marginTop: 25
  },

  viewerAttachmentsTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 12
  },

  viewerAttachment: {
    marginBottom: 12
  },

  viewerImage: {
    width: '100%',
    height: 230,
    borderRadius: 15,
    backgroundColor: '#263247'
  },

  viewerDocument: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#263247',
    borderRadius: 13,
    padding: 14
  },

  viewerDocumentIcon: {
    color: '#FFFFFF',
    backgroundColor: C.blue,
    borderRadius: 9,
    padding: 10,
    fontSize: 10,
    fontWeight: '900',
    marginRight: 12
  },

  viewerDocumentName: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800'
  },

  viewerDocumentAction: {
    color: '#AFC1E2',
    fontSize: 10,
    marginTop: 5
  },

  viewerDocumentArrow: {
    color: '#FFFFFF',
    fontSize: 20,
    marginLeft: 8
  },

  viewerDetailsButton: {
    backgroundColor: C.blue,
    borderRadius: 13,
    minHeight: 50,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12
  },

  viewerDetailsButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900'
  },

  viewerDetailsArrow: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    marginLeft: 10
  },

  viewerNavigation: {
    position: 'absolute',
    top: 105,
    bottom: 80,
    left: 0,
    right: 0,
    flexDirection: 'row'
  },

  viewerNavigationZone: {
    flex: 1
  },
});
