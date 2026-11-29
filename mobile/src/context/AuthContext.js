
import React, {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restaurer une session existante
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const saved = await AsyncStorage.getItem('qr_token');

        if (saved) {
          setAuthToken(saved);

          const response = await api.get('/auth/me');

          setToken(saved);
          setUser(response.data.user);
        }
      } catch (error) {
        await AsyncStorage.removeItem('qr_token');
        setAuthToken(null);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Enregistrer une session après connexion ou vérification
  const saveSession = async (data) => {
    if (!data?.token) {
      throw new Error('Le serveur n’a pas retourné de jeton de connexion.');
    }

    await AsyncStorage.setItem('qr_token', data.token);

    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user || null);

    return data;
  };

  // Connexion
  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password
    });

    return saveSession(data);
  };

  // Inscription : aucun jeton n'est enregistré ici
  const register = async (payload) => {
    const { data } = await api.post('/auth/register', {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password
    });

    return data;
  };

  // Vérification de l'adresse e-mail
  const verifyEmail = async (email, code) => {
    const { data } = await api.post('/auth/verify-email', {
      email: email.trim().toLowerCase(),
      code: code.trim()
    });

    await saveSession(data);

    return data;
  };

  // Renvoyer le code de vérification
  const resendVerification = async (email) => {
    const { data } = await api.post('/auth/resend-verification', {
      email: email.trim().toLowerCase()
    });

    return data;
  };

  // Demander un code de récupération
  const forgotPassword = async (email) => {
    const { data } = await api.post('/auth/forgot-password', {
      email: email.trim().toLowerCase()
    });

    return data;
  };

  // Réinitialiser le mot de passe
  const resetPassword = async (email, code, newPassword) => {
    const { data } = await api.post('/auth/reset-password', {
      email: email.trim().toLowerCase(),
      code: code.trim(),
      newPassword
    });

    return data;
  };

  // Déconnexion
  const logout = async () => {
    await AsyncStorage.removeItem('qr_token');

    setAuthToken(null);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        register,
        verifyEmail,
        resendVerification,
        forgotPassword,
        resetPassword,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
