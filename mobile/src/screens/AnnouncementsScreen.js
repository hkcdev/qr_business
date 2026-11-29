
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api, { getErrorMessage } from '../services/api';
import { styles } from '../components/UI';

const TABS = [
  { key: 'mine', label: 'Mes annonces' },
  { key: 'public', label: 'Publiques' },
  { key: 'sector', label: 'Mon secteur' }
];

const ENDPOINTS = {
  mine: '/announcements/mine',
  public: '/announcements/public',
  sector: '/announcements/sector'
};

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function AnnouncementCard({ announcement, own, navigation, onDelete, onView }) {
  const visibilityLabel =
    announcement.visibility === 'sector' ? 'Mon secteur' : 'Publique';

  const statusLabel = {
    published: 'Publiée',
    draft: 'Brouillon',
    archived: 'Archivée'
  }[announcement.status] || announcement.status;

  return (
    <View style={styles.card}>
      {!own && onView ? (
        <TouchableOpacity
          onPress={() => onView(announcement._id)}
          style={{
            marginTop: 14,
            backgroundColor: '#EEF3FF',
            padding: 12,
            borderRadius: 10,
            alignItems: 'center'
          }}
        >
          <Text style={{ color: '#3157D5', fontWeight: '800' }}>
            Consulter l’annonce
          </Text>
        </TouchableOpacity>
      ) : null}
      <View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10
      }}>
        <Text style={{
          color: '#3157D5',
          fontSize: 12,
          fontWeight: '800'
        }}>
          {announcement.category || 'Entreprise'}
        </Text>

        <View style={{
          backgroundColor: announcement.visibility === 'sector'
            ? '#FFF3DF'
            : '#EAF0FF',
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 20
        }}>
          <Text style={{
            color: announcement.visibility === 'sector' ? '#9A6200' : '#3157D5',
            fontSize: 11,
            fontWeight: '700'
          }}>
            {visibilityLabel}
          </Text>
        </View>
      </View>

      <Text style={{
        color: '#14213D',
        fontSize: 18,
        fontWeight: '800',
        marginBottom: 8
      }}>
        {announcement.title}
      </Text>

      <Text style={{
        color: '#64748B',
        fontSize: 14,
        lineHeight: 21
      }}>
        {announcement.description}
      </Text>

      {announcement.type ? (
        <Text style={{
          color: '#475569',
          fontSize: 12,
          marginTop: 12
        }}>
          Type : {announcement.type}
        </Text>
      ) : null}

      {announcement.location ? (
        <Text style={{
          color: '#475569',
          fontSize: 12,
          marginTop: 5
        }}>
          Lieu : {announcement.location}
        </Text>
      ) : null}

      <View style={{
              borderTopWidth: 1,
              borderTopColor: '#EEF1F6',
              marginTop: 14,
              paddingTop: 12,
              flexDirection: 'row',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8
            }}>
              <Text style={{ color: '#94A3B8', fontSize: 11 }}>
                {announcement.business?.name || 'Entreprise'}
              </Text>

              <Text style={{ color: '#94A3B8', fontSize: 11 }}>
                {formatDate(announcement.publishedAt || announcement.createdAt)}
              </Text>
            </View>

            {own ? (
              <Text style={{
                color: announcement.status === 'published' ? '#16834A' : '#B7791F',
                fontSize: 12,
                fontWeight: '700',
                marginTop: 10
              }}>
                Statut : {statusLabel}
              </Text>
            ) : null}
            {own ? (
        <View style={{
          flexDirection: 'row',
          gap: 10,
          marginTop: 15
        }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('CreateAnnouncement', {
              announcementId: announcement._id
            })}
            style={{
              flex: 1,
              backgroundColor: '#EEF3FF',
              padding: 12,
              borderRadius: 10,
              alignItems: 'center'
            }}
          >
            <Text style={{ color: '#3157D5', fontWeight: '800' }}>
              Modifier
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onDelete(announcement._id)}
            style={{
              flex: 1,
              backgroundColor: '#FFF0F0',
              padding: 12,
              borderRadius: 10,
              alignItems: 'center'
            }}
          >
            <Text style={{ color: '#D04D58', fontWeight: '800' }}>
              Supprimer
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

export default function AnnouncementsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('mine');
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sector, setSector] = useState('');

  const loadAnnouncements = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      const { data } = await api.get(ENDPOINTS[activeTab]);

      setAnnouncements(
        Array.isArray(data.announcements) ? data.announcements : []
      );

      if (data.category) setSector(data.category);
    } catch (error) {
      setAnnouncements([]);
      Alert.alert('Chargement impossible', getErrorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useFocusEffect(
    useCallback(() => {
      loadAnnouncements(true);
    }, [loadAnnouncements])
  );

  const changeTab = (tab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setAnnouncements([]);
    setLoading(true);
  };

  const refresh = () => {
    setRefreshing(true);
    loadAnnouncements(false);
  };

  const openAnnouncement = async (id) => {
    try {
      const { data } = await api.get(`/announcements/public/${id}`);

      Alert.alert(
        data.announcement.title,
        data.announcement.description
      );
    } catch (error) {
      Alert.alert('Annonce indisponible', getErrorMessage(error));
    }
  };

  const deleteAnnouncement = (id) => {
    Alert.alert(
      'Supprimer cette annonce',
      'Cette action est définitive. Veux-tu continuer ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/announcements/${id}`);
              Alert.alert('Suppression réussie', 'L’annonce a été supprimée.');
              loadAnnouncements(false);
            } catch (error) {
              Alert.alert('Erreur', getErrorMessage(error));
            }
          }
        }
      ]
    );
};

  return (
    <View style={[styles.page, { flex: 1 }]}>
      <View style={{ paddingTop: 22, paddingBottom: 16 }}>
        <Text style={{
          color: '#3157D5',
          fontSize: 12,
          fontWeight: '900',
          letterSpacing: 1.5
        }}>
          QR BUSINESS
        </Text>

        <Text style={[styles.title, { fontSize: 25, marginTop: 8 }]}>
          Espace annonces
        </Text>

        <Text style={styles.subtitle}>
          Découvrez les actualités et les opportunités des entreprises.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('CreateAnnouncement')}
          style={{
            backgroundColor: '#3157D5',
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 15
          }}
        >
          <Text style={{
            color: '#FFFFFF',
            fontWeight: '800',
            fontSize: 14
          }}>
            + Créer une annonce
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{
        flexDirection: 'row',
        backgroundColor: '#E9EDF5',
        padding: 4,
        borderRadius: 13,
        marginBottom: 16
      }}>
        {TABS.map((tab) => {
          const selected = activeTab === tab.key;

          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => changeTab(tab.key)}
              style={{
                flex: 1,
                paddingVertical: 11,
                paddingHorizontal: 4,
                borderRadius: 10,
                backgroundColor: selected ? '#FFFFFF' : 'transparent',
                alignItems: 'center'
              }}
            >
              <Text style={{
                color: selected ? '#3157D5' : '#64748B',
                fontSize: 11,
                fontWeight: selected ? '800' : '600'
              }}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeTab === 'sector' && sector ? (
        <Text style={{
          color: '#64748B',
          fontSize: 12,
          marginBottom: 12
        }}>
          Catégorie : {sector}
        </Text>
      ) : null}

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#3157D5" />
          <Text style={{ color: '#64748B', marginTop: 12 }}>
            Chargement des annonces...
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 35 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} />
          }
        >
          {announcements.length > 0 ? (
            announcements.map((item) => (
              <AnnouncementCard
                key={item._id}
                announcement={item}
                own={activeTab === 'mine'}
                navigation={navigation}
                onDelete={deleteAnnouncement}
                onView={activeTab === 'public' ? openAnnouncement : undefined}
              />
            ))
          ) : (
            <View style={[styles.card, {
              alignItems: 'center',
              paddingVertical: 35
            }]}>
              <Text style={{ fontSize: 34, marginBottom: 12 }}>
                {activeTab === 'mine' ? '📢' : '🔎'}
              </Text>

              <Text style={{
                color: '#14213D',
                fontSize: 16,
                fontWeight: '800',
                textAlign: 'center'
              }}>
                Aucune annonce pour le moment
              </Text>

              <Text style={{
                color: '#64748B',
                textAlign: 'center',
                fontSize: 13,
                lineHeight: 20,
                marginTop: 8
              }}>
                {activeTab === 'mine'
                  ? 'Les annonces publiées par votre entreprise apparaîtront ici.'
                  : 'Aucune annonce disponible dans cette rubrique pour le moment.'}
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
