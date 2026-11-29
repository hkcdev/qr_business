import axios from 'axios';

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
});

export function setAuthToken(token) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

export function getErrorMessage(error) {
  return error?.response?.data?.message || (error?.code === 'ECONNABORTED' ? 'Le serveur met trop de temps à répondre.' : 'Impossible de joindre le serveur. Vérifie la connexion et l’adresse de l’API.');
}

export default api;
