
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import api, { getErrorMessage } from '../services/api';
import { styles } from '../components/UI';

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp'
];

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  keyboardType
}) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{
        color: '#334155',
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 8
      }}>
        {label}
      </Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#94A3B8"
        multiline={multiline}
        keyboardType={keyboardType || 'default'}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={{
          backgroundColor: '#F8FAFC',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 13,
          color: '#14213D',
          fontSize: 14,
          minHeight: multiline ? 115 : 48
        }}
      />
    </View>
  );
}

function OptionSelector({ label, value, options, onSelect }) {
  const [opened, setOpened] = useState(false);

  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{
        color: '#334155',
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 8
      }}>
        {label}
      </Text>

      <TouchableOpacity
        onPress={() => setOpened(!opened)}
        style={{
          minHeight: 49,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          borderRadius: 12,
          backgroundColor: '#F8FAFC',
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <Text style={{
          color: value ? '#14213D' : '#94A3B8',
          fontSize: 14,
          flex: 1
        }}>
          {value || 'Sélectionner une option'}
        </Text>

        <Text style={{ color: '#64748B', fontSize: 16 }}>
          {opened ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      {opened ? (
        <View style={{
          marginTop: 6,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          borderRadius: 12,
          backgroundColor: '#FFFFFF',
          overflow: 'hidden'
        }}>
          {options.map((option) => (
            <TouchableOpacity
              key={option}
              onPress={() => {
                onSelect(option);
                setOpened(false);
              }}
              style={{
                paddingVertical: 13,
                paddingHorizontal: 14,
                borderBottomWidth: 1,
                borderBottomColor: '#F1F5F9'
              }}
            >
              <Text style={{
                color: value === option ? '#3157D5' : '#334155',
                fontWeight: value === option ? '800' : '500',
                fontSize: 14
              }}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function formatFileSize(bytes) {
  if (!bytes) return 'Taille inconnue';

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} Ko`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

function getFileIcon(mimeType) {
  if (mimeType === 'application/pdf') return '📄';
  if (mimeType?.startsWith('image/')) return '🖼️';
  return '📎';
}

function getMimeType(asset) {
  if (ALLOWED_MIME_TYPES.includes(asset.mimeType)) {
    return asset.mimeType;
  }

  const extension = String(asset.name || '')
    .split('.')
    .pop()
    .toLowerCase();

  const extensions = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp'
  };

  return extensions[extension] || '';
}

function getAnnouncementId(response) {
  const data = response?.data || {};

  return (
    data.announcement?._id ||
    data.announcement?.id ||
    data._id ||
    data.id ||
    data.announcementId ||
    null
  );
}

function getAttachmentId(attachment) {
  return attachment?.gridFsId?._id ||
    attachment?.gridFsId ||
    null;
}

function safeFilename(name) {
  return String(name || 'document')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/[\u0000-\u001f]/g, '')
    .trim() || 'document';
}

export default function CreateAnnouncementScreen({ navigation, route }) {
  const announcementId = route?.params?.announcementId;
  const isEditing = Boolean(announcementId);

  const [savedAnnouncementId, setSavedAnnouncementId] = useState(
    announcementId || null
  );

  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fileAction, setFileAction] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [location, setLocation] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [details, setDetails] = useState({});
  const [status, setStatus] = useState('published');

  const [existingAttachments, setExistingAttachments] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);

      const { data } = await api.get('/announcements/config');

      setConfig(data);

      if (announcementId) {
        const response = await api.get(
          `/announcements/mine/${announcementId}`
        );

        const announcement =
          response.data.announcement || response.data;

        setTitle(announcement.title || '');
        setDescription(announcement.description || '');
        setType(announcement.type || '');
        setVisibility(announcement.visibility || 'public');
        setLocation(announcement.location || '');
        setDetails(announcement.details || {});
        setStatus(announcement.status || 'published');

        setExistingAttachments(
          Array.isArray(announcement.attachments)
            ? announcement.attachments
            : []
        );

        if (announcement.expiresAt) {
          setExpiresAt(
            String(announcement.expiresAt).slice(0, 10)
          );
        }
      } else if (Array.isArray(data.types) && data.types.length > 0) {
        setType(data.types[0]);
      }
    } catch (error) {
      Alert.alert(
        'Formulaire indisponible',
        getErrorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  };

  const updateDetail = (key, value) => {
    setDetails((current) => ({
      ...current,
      [key]: value
    }));
  };

  // Sélectionner les documents du téléphone.
  const pickAttachments = async () => {
    try {
      const remaining =
        MAX_FILES - existingAttachments.length - selectedFiles.length;

      if (remaining <= 0) {
        Alert.alert(
          'Limite atteinte',
          'Une annonce ne peut contenir que 5 fichiers.'
        );
        return;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: ALLOWED_MIME_TYPES,
        multiple: true,
        copyToCacheDirectory: true
      });

      if (result.canceled) return;

      const assets = result.assets || [];

      const accepted = [];
      const rejected = [];

      for (const asset of assets) {
        if (existingAttachments.length + selectedFiles.length +
            accepted.length >= MAX_FILES) {
          rejected.push(`${asset.name} : limite de 5 fichiers atteinte.`);
          continue;
        }

        const mimeType = getMimeType(asset);

        if (!mimeType) {
          rejected.push(`${asset.name} : format non autorisé.`);
          continue;
        }

        if (asset.size && asset.size > MAX_FILE_SIZE) {
          rejected.push(`${asset.name} : fichier supérieur à 10 Mo.`);
          continue;
        }

        accepted.push({
          ...asset,
          mimeType
        });
      }

      if (accepted.length > 0) {
        setSelectedFiles((current) => [
          ...current,
          ...accepted
        ]);
      }

      if (rejected.length > 0) {
        Alert.alert(
          'Certains fichiers ont été ignorés',
          rejected.join('\n')
        );
      }
    } catch (error) {
      Alert.alert(
        'Sélection impossible',
        error.message || 'Impossible de sélectionner les documents.'
      );
    }
  };

  // Retirer un fichier sélectionné avant son envoi.
  const removeSelectedFile = (index) => {
    setSelectedFiles((current) =>
      current.filter((_, currentIndex) => currentIndex !== index)
    );
  };

  // Supprimer un fichier déjà enregistré.
  const removeExistingAttachment = (attachment) => {
    const fileId = getAttachmentId(attachment);

    if (!savedAnnouncementId || !fileId) {
      Alert.alert(
        'Suppression impossible',
        'Identifiant de fichier introuvable.'
      );
      return;
    }

    Alert.alert(
      'Supprimer la pièce jointe',
      `Veux-tu supprimer "${attachment.originalName}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setFileAction(true);

              await api.delete(
                `/announcements/${savedAnnouncementId}/attachments/${fileId}`
              );

              setExistingAttachments((current) =>
                current.filter(
                  (item) => getAttachmentId(item) !== fileId
                )
              );

              Alert.alert(
                'Suppression réussie',
                'La pièce jointe a été supprimée.'
              );
            } catch (error) {
              Alert.alert(
                'Suppression impossible',
                getErrorMessage(error)
              );
            } finally {
              setFileAction(false);
            }
          }
        }
      ]
    );
  };

  // Télécharger un fichier en conservant le contrôle JWT du serveur.
  const downloadAttachment = async (attachment) => {
    try {
      if (!savedAnnouncementId) {
        Alert.alert(
          'Téléchargement impossible',
          'Enregistre d’abord ton annonce.'
        );
        return;
      }

      const fileId = getAttachmentId(attachment);

      if (!fileId) {
        Alert.alert(
          'Fichier indisponible',
          'Identifiant de pièce jointe introuvable.'
        );
        return;
      }

      const authorization =
        api.defaults.headers.common.Authorization;

      if (!authorization) {
        Alert.alert(
          'Connexion requise',
          'Reconnecte-toi pour télécharger ce document.'
        );
        return;
      }

      setFileAction(true);

      const baseURL = api.defaults.baseURL.replace(/\/$/, '');

      const url =
        `${baseURL}/announcements/${savedAnnouncementId}` +
        `/attachments/${fileId}?download=1`;

      const filename = safeFilename(attachment.originalName);

      const destination =
        `${FileSystem.cacheDirectory}${Date.now()}_${filename}`;

      const result = await FileSystem.downloadAsync(
        url,
        destination,
        {
          headers: {
            Authorization: authorization
          }
        }
      );

      if (result.status !== 200) {
        throw new Error(
          'Le serveur n’a pas pu fournir ce fichier.'
        );
      }

      const canShare = await Sharing.isAvailableAsync();

      if (!canShare) {
        Alert.alert(
          'Téléchargement terminé',
          `Le fichier est enregistré temporairement : ${filename}`
        );
        return;
      }

      await Sharing.shareAsync(result.uri, {
        mimeType: attachment.mimeType,
        dialogTitle: `Ouvrir ${filename}`
      });
    } catch (error) {
      Alert.alert(
        'Téléchargement impossible',
        error.message || getErrorMessage(error)
      );
    } finally {
      setFileAction(false);
    }
  };

  // Envoyer les nouveaux fichiers à l'API.
  const uploadSelectedFiles = async (id) => {
    if (selectedFiles.length === 0) return;

    const formData = new FormData();

    selectedFiles.forEach((file) => {
      formData.append('attachments', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType
      });
    });

    const response = await api.post(
      `/announcements/${id}/attachments`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 120000
      }
    );

    if (Array.isArray(response.data.attachments)) {
      setExistingAttachments(response.data.attachments);
    }

    setSelectedFiles([]);
  };

  const publish = async () => {
    if (!title.trim()) {
      Alert.alert(
        'Information manquante',
        'Saisis le titre de ton annonce.'
      );
      return;
    }

    if (!description.trim()) {
      Alert.alert(
        'Information manquante',
        'Saisis la description de ton annonce.'
      );
      return;
    }

    if (!type) {
      Alert.alert(
        'Information manquante',
        'Sélectionne le type d’annonce.'
      );
      return;
    }

    if (
      expiresAt.trim() &&
      !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt.trim())
    ) {
      Alert.alert(
        'Date invalide',
        'La date d’expiration doit respecter le format AAAA-MM-JJ.'
      );
      return;
    }

    const cleanDetails = {};

    (config?.fields || []).forEach((field) => {
      const value = details[field.key];

      if (value !== undefined && String(value).trim() !== '') {
        cleanDetails[field.key] =
          field.type === 'number'
            ? Number(value)
            : String(value).trim();
      }
    });

    if (Object.values(cleanDetails).some(
      (value) =>
        typeof value === 'number' &&
        (!Number.isFinite(value) || value < 0)
    )) {
      Alert.alert(
        'Valeur invalide',
        'Vérifie les champs numériques.'
      );
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      type,
      visibility,
      location: location.trim(),
      details: cleanDetails,
      status: isEditing ? status : 'published'
    };

    if (expiresAt.trim()) {
      payload.expiresAt = `${expiresAt.trim()}T23:59:59`;
    }

    try {
      setSaving(true);

      let id = savedAnnouncementId;

      // Créer ou modifier d'abord l'annonce.
      if (id) {
        await api.put(`/announcements/${id}`, payload);
      } else {
        const response = await api.post(
          '/announcements',
          payload
        );

        id = getAnnouncementId(response);

        if (!id) {
          throw new Error(
            'L’annonce a été envoyée, mais le serveur n’a pas retourné son identifiant. Vérifie la réponse de création de ton API.'
          );
        }

        setSavedAnnouncementId(id);
      }

      // Envoyer les fichiers après avoir obtenu l'identifiant.
      if (selectedFiles.length > 0) {
        await uploadSelectedFiles(id);
      }

      Alert.alert(
        isEditing ? 'Modification réussie' : 'Annonce publiée',
        isEditing
          ? 'Les modifications et les pièces jointes ont été enregistrées.'
          : 'Ton annonce et ses pièces jointes ont été publiées avec succès.',
        [
          {
            text: 'Continuer',
            onPress: () => navigation.goBack()
          }
        ]
      );
    } catch (error) {
      Alert.alert(
        'Enregistrement incomplet',
        getErrorMessage(error)
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F5F7FB'
      }}>
        <ActivityIndicator size="large" color="#3157D5" />

        <Text style={{ color: '#64748B', marginTop: 12 }}>
          Préparation du formulaire...
        </Text>
      </View>
    );
  }

  if (!config) {
    return (
      <View style={[
        styles.page,
        { flex: 1, justifyContent: 'center' }
      ]}>
        <Text style={styles.title}>
          Formulaire indisponible
        </Text>

        <Text style={styles.subtitle}>
          Impossible de récupérer les champs de votre secteur.
        </Text>

        <TouchableOpacity
          onPress={loadConfig}
          style={{
            backgroundColor: '#3157D5',
            padding: 15,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 15
          }}
        >
          <Text style={{
            color: '#FFFFFF',
            fontWeight: '800'
          }}>
            Réessayer
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const totalAttachments =
    existingAttachments.length + selectedFiles.length;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={{
        paddingTop: 22,
        paddingBottom: 18
      }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{
            color: '#3157D5',
            fontWeight: '800',
            fontSize: 14
          }}>
            ← Retour aux annonces
          </Text>
        </TouchableOpacity>

        <Text style={[
          styles.title,
          { fontSize: 25, marginTop: 20 }
        ]}>
          {isEditing ? 'Modifier l’annonce' : 'Nouvelle annonce'}
        </Text>

        <Text style={styles.subtitle}>
          Présente une actualité, une offre ou une opportunité de ton entreprise.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={{
          color: '#3157D5',
          fontWeight: '800',
          fontSize: 12,
          letterSpacing: 1
        }}>
          VOTRE SECTEUR
        </Text>

        <Text style={{
          color: '#14213D',
          fontWeight: '800',
          fontSize: 18,
          marginTop: 7
        }}>
          {config.category || 'Entreprise'}
        </Text>

        <Text style={{
          color: '#64748B',
          fontSize: 12,
          marginTop: 5
        }}>
          Les champs complémentaires sont adaptés à cette catégorie.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={{
          color: '#14213D',
          fontWeight: '800',
          fontSize: 17,
          marginBottom: 18
        }}>
          Informations générales
        </Text>

        <FormInput
          label="Titre de l’annonce *"
          value={title}
          onChangeText={setTitle}
          placeholder="Ex. Offre spéciale de fin d’année"
        />

        <FormInput
          label="Description *"
          value={description}
          onChangeText={setDescription}
          placeholder="Décris ton annonce..."
          multiline
        />

        <OptionSelector
          label="Type d’annonce *"
          value={type}
          options={config.types || []}
          onSelect={setType}
        />

        <FormInput
          label="Lieu concerné (facultatif)"
          value={location}
          onChangeText={setLocation}
          placeholder="Ex. Abidjan, Cocody"
        />
      </View>

      {(config.fields || []).length > 0 ? (
        <View style={styles.card}>
          <Text style={{
            color: '#14213D',
            fontWeight: '800',
            fontSize: 17,
            marginBottom: 7
          }}>
            Informations spécifiques
          </Text>

          <Text style={{
            color: '#64748B',
            fontSize: 12,
            marginBottom: 18
          }}>
            Ces informations dépendent de votre secteur d’activité.
          </Text>

          {config.fields.map((field) => (
            <FormInput
              key={field.key}
              label={field.label}
              value={
                details[field.key] === undefined
                  ? ''
                  : String(details[field.key])
              }
              onChangeText={(value) =>
                updateDetail(field.key, value)
              }
              placeholder={
                field.type === 'date'
                  ? 'AAAA-MM-JJ'
                  : field.label
              }
              keyboardType={
                field.type === 'number'
                  ? 'numeric'
                  : 'default'
              }
            />
          ))}
        </View>
      ) : null}

      {/* PIÈCES JOINTES */}
      <View style={styles.card}>
        <Text style={{
          color: '#14213D',
          fontWeight: '800',
          fontSize: 17,
          marginBottom: 7
        }}>
          Pièces jointes
        </Text>

        <Text style={{
          color: '#64748B',
          fontSize: 12,
          marginBottom: 15
        }}>
          Ajoute jusqu’à 5 fichiers PDF ou images. Taille maximale : 10 Mo par fichier.
        </Text>

        {existingAttachments.map((attachment) => (
          <View
            key={String(getAttachmentId(attachment))}
            style={{
              borderWidth: 1,
              borderColor: '#E2E8F0',
              borderRadius: 12,
              padding: 12,
              marginBottom: 10,
              backgroundColor: '#F8FAFC'
            }}
          >
            <View style={{
              flexDirection: 'row',
              alignItems: 'center'
            }}>
              <Text style={{ fontSize: 25, marginRight: 10 }}>
                {getFileIcon(attachment.mimeType)}
              </Text>

              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={2}
                  style={{
                    color: '#14213D',
                    fontWeight: '700',
                    fontSize: 13
                  }}
                >
                  {attachment.originalName}
                </Text>

                <Text style={{
                  color: '#64748B',
                  fontSize: 11,
                  marginTop: 4
                }}>
                  {formatFileSize(attachment.size)}
                </Text>
              </View>
            </View>

            <View style={{
              flexDirection: 'row',
              marginTop: 12,
              gap: 10
            }}>
              <TouchableOpacity
                disabled={fileAction}
                onPress={() => downloadAttachment(attachment)}
                style={{
                  flex: 1,
                  padding: 10,
                  borderRadius: 9,
                  backgroundColor: '#3157D5',
                  alignItems: 'center'
                }}
              >
                <Text style={{
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: '800'
                }}>
                  Télécharger
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={fileAction}
                onPress={() => removeExistingAttachment(attachment)}
                style={{
                  flex: 1,
                  padding: 10,
                  borderRadius: 9,
                  backgroundColor: '#FEE2E2',
                  alignItems: 'center'
                }}
              >
                <Text style={{
                  color: '#B91C1C',
                  fontSize: 12,
                  fontWeight: '800'
                }}>
                  Supprimer
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {selectedFiles.map((file, index) => (
          <View
            key={`${file.uri}-${index}`}
            style={{
              borderWidth: 1,
              borderColor: '#BFDBFE',
              borderRadius: 12,
              padding: 12,
              marginBottom: 10,
              backgroundColor: '#EFF6FF',
              flexDirection: 'row',
              alignItems: 'center'
            }}
          >
            <Text style={{ fontSize: 25, marginRight: 10 }}>
              {getFileIcon(file.mimeType)}
            </Text>

            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={2}
                style={{
                  color: '#14213D',
                  fontWeight: '700',
                  fontSize: 13
                }}
              >
                {file.name}
              </Text>

              <Text style={{
                color: '#64748B',
                fontSize: 11,
                marginTop: 4
              }}>
                {formatFileSize(file.size)} · En attente d’envoi
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => removeSelectedFile(index)}
              disabled={saving}
              style={{
                padding: 8,
                marginLeft: 8
              }}
            >
              <Text style={{
                color: '#B91C1C',
                fontWeight: '800',
                fontSize: 12
              }}>
                Retirer
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        <Text style={{
          color: '#64748B',
          fontSize: 12,
          marginBottom: 12
        }}>
          {totalAttachments} / {MAX_FILES} fichier(s)
        </Text>

        <TouchableOpacity
          onPress={pickAttachments}
          disabled={saving || totalAttachments >= MAX_FILES}
          style={{
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: '#3157D5',
            backgroundColor: '#EEF3FF',
            padding: 16,
            borderRadius: 12,
            alignItems: 'center',
            opacity: totalAttachments >= MAX_FILES ? 0.5 : 1
          }}
        >
          <Text style={{
            color: '#3157D5',
            fontWeight: '800',
            fontSize: 14
          }}>
            + Ajouter des fichiers
          </Text>
        </TouchableOpacity>

        {fileAction ? (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 12
          }}>
            <ActivityIndicator color="#3157D5" />

            <Text style={{
              color: '#64748B',
              fontSize: 12,
              marginLeft: 9
            }}>
              Traitement du fichier...
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={{
          color: '#14213D',
          fontWeight: '800',
          fontSize: 17,
          marginBottom: 7
        }}>
          Visibilité de l’annonce
        </Text>

        <Text style={{
          color: '#64748B',
          fontSize: 12,
          marginBottom: 15
        }}>
          Choisis les personnes qui pourront consulter cette annonce.
        </Text>

        <TouchableOpacity
          onPress={() => setVisibility('public')}
          style={{
            borderWidth: 1,
            borderColor: visibility === 'public'
              ? '#3157D5'
              : '#E2E8F0',
            backgroundColor: visibility === 'public'
              ? '#EEF3FF'
              : '#FFFFFF',
            padding: 14,
            borderRadius: 12,
            marginBottom: 10
          }}
        >
          <Text style={{
            color: '#14213D',
            fontWeight: '800',
            fontSize: 14
          }}>
            {visibility === 'public' ? '●' : '○'} Annonce publique
          </Text>

          <Text style={{
            color: '#64748B',
            fontSize: 12,
            marginTop: 5,
            marginLeft: 21
          }}>
            Visible par tous les utilisateurs et visiteurs.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setVisibility('sector')}
          style={{
            borderWidth: 1,
            borderColor: visibility === 'sector'
              ? '#3157D5'
              : '#E2E8F0',
            backgroundColor: visibility === 'sector'
              ? '#EEF3FF'
              : '#FFFFFF',
            padding: 14,
            borderRadius: 12
          }}
        >
          <Text style={{
            color: '#14213D',
            fontWeight: '800',
            fontSize: 14
          }}>
            {visibility === 'sector' ? '●' : '○'} Annonce sectorielle
          </Text>

          <Text style={{
            color: '#64748B',
            fontSize: 12,
            marginTop: 5,
            marginLeft: 21
          }}>
            Destinée aux entreprises de la même catégorie.
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={{
          color: '#14213D',
          fontWeight: '800',
          fontSize: 17,
          marginBottom: 7
        }}>
          Date d’expiration
        </Text>

        <Text style={{
          color: '#64748B',
          fontSize: 12,
          marginBottom: 15
        }}>
          Facultatif. L’annonce ne sera plus affichée après cette date.
        </Text>

        <FormInput
          label="Date (AAAA-MM-JJ)"
          value={expiresAt}
          onChangeText={setExpiresAt}
          placeholder="Ex. 2026-12-31"
        />
      </View>

      <TouchableOpacity
        disabled={saving || fileAction}
        onPress={publish}
        style={{
          backgroundColor: saving ? '#8297D8' : '#3157D5',
          paddingVertical: 17,
          borderRadius: 14,
          alignItems: 'center',
          marginTop: 5,
          marginBottom: 20,
          opacity: saving || fileAction ? 0.7 : 1
        }}
      >
        {saving ? (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center'
          }}>
            <ActivityIndicator color="#FFFFFF" />

            <Text style={{
              color: '#FFFFFF',
              fontSize: 14,
              fontWeight: '800',
              marginLeft: 10
            }}>
              Enregistrement...
            </Text>
          </View>
        ) : (
          <Text style={{
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: '800'
          }}>
            {isEditing
              ? 'Enregistrer les modifications'
              : 'Publier mon annonce'}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}
