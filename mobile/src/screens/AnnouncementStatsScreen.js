
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  Alert
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import api, { getErrorMessage } from '../services/api';
import { styles } from '../components/UI';

function StatCard({ label, value, description }) {
  return (
    <View style={[styles.card, { flex: 1, minWidth: '45%' }]}>
      <Text style={{
        color: '#64748B',
        fontSize: 12,
        fontWeight: '700'
      }}>
        {label}
      </Text>

      <Text style={{
        color: '#14213D',
        fontSize: 28,
        fontWeight: '900',
        marginTop: 10
      }}>
        {value}
      </Text>

      <Text style={{
        color: '#94A3B8',
        fontSize: 11,
        marginTop: 5
      }}>
        {description}
      </Text>
    </View>
  );
}

export default function AnnouncementStatsScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/announcements/stats/mine');
      setData(response.data);
    } catch (error) {
      Alert.alert('Statistiques', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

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
          Chargement des statistiques...
        </Text>
      </View>
    );
  }

  const summary = data?.summary || {};
  const dailyViews = data?.dailyViews || [];
  const topAnnouncements = data?.topAnnouncements || [];

  const maxViews = Math.max(
    1,
    ...dailyViews.map(item => item.views || 0)
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 35 }}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={{
          color: '#3157D5',
          fontWeight: '800',
          marginTop: 22
        }}>
          ← Retour
        </Text>
      </TouchableOpacity>

      <Text style={[styles.title, { fontSize: 25, marginTop: 20 }]}>
        Statistiques
      </Text>

      <Text style={styles.subtitle}>
        Suivez les performances des annonces de votre entreprise.
      </Text>

      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 15
      }}>
        <StatCard
          label="CONSULTATIONS"
          value={summary.totalViews || 0}
          description="Depuis la création"
        />

        <StatCard
          label="ANNONCES"
          value={summary.totalAnnouncements || 0}
          description="Au total"
        />

        <StatCard
          label="PUBLIÉES"
          value={summary.publishedAnnouncements || 0}
          description="Actuellement publiées"
        />
      </View>

      <View style={styles.card}>
        <Text style={{
          color: '#14213D',
          fontWeight: '800',
          fontSize: 17
        }}>
          Consultations des 7 derniers jours
        </Text>

        <Text style={{
          color: '#64748B',
          fontSize: 12,
          marginTop: 5,
          marginBottom: 22
        }}>
          Nombre d'ouvertures enregistrées par jour.
        </Text>

        {dailyViews.length === 0 ? (
          <Text style={{ color: '#64748B' }}>
            Aucune consultation enregistrée.
          </Text>
        ) : (
          <View style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            height: 155
          }}>
            {dailyViews.map((item) => {
              const height = Math.max(
                item.views > 0 ? 8 : 3,
                (item.views / maxViews) * 105
              );

              return (
                <View
                  key={item.date}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'flex-end'
                  }}
                >
                  <Text style={{
                    color: '#475569',
                    fontSize: 10,
                    marginBottom: 5
                  }}>
                    {item.views}
                  </Text>

                  <View style={{
                    width: 18,
                    height,
                    backgroundColor: '#3157D5',
                    borderRadius: 5
                  }} />

                  <Text style={{
                    color: '#94A3B8',
                    fontSize: 9,
                    marginTop: 7
                  }}>
                    {item.date.slice(8, 10)}/{item.date.slice(5, 7)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={{
          color: '#14213D',
          fontWeight: '800',
          fontSize: 17,
          marginBottom: 15
        }}>
          Annonces les plus consultées
        </Text>

        {topAnnouncements.length === 0 ? (
          <Text style={{ color: '#64748B' }}>
            Aucune annonce disponible.
          </Text>
        ) : (
          topAnnouncements.map((item, index) => (
            <View
              key={item._id}
              style={{
                paddingVertical: 13,
                borderBottomWidth: index === topAnnouncements.length - 1 ? 0 : 1,
                borderBottomColor: '#EEF1F6'
              }}
            >
              <View style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: 10
              }}>
                <Text style={{
                  flex: 1,
                  color: '#14213D',
                  fontWeight: '700',
                  fontSize: 13
                }}>
                  {index + 1}. {item.title}
                </Text>

                <Text style={{
                  color: '#3157D5',
                  fontWeight: '800',
                  fontSize: 12
                }}>
                  {item.views || 0} vues
                </Text>
              </View>

              <Text style={{
                color: '#94A3B8',
                fontSize: 11,
                marginTop: 5
              }}>
                {item.visibility === 'sector' ? 'Sectorielle' : 'Publique'}
                {' • '}
                {item.status === 'published' ? 'Publiée' : item.status}
              </Text>
            </View>
          ))
        )}
      </View>

      <TouchableOpacity
        onPress={loadStats}
        style={{
          backgroundColor: '#EEF3FF',
          borderRadius: 12,
          padding: 15,
          alignItems: 'center'
        }}
      >
        <Text style={{ color: '#3157D5', fontWeight: '800' }}>
          Actualiser les statistiques
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}