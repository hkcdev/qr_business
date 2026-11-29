
import React from 'react';

import {
  NavigationContainer
} from '@react-navigation/native';

import {
  createNativeStackNavigator
} from '@react-navigation/native-stack';

import { StatusBar } from 'expo-status-bar';

import {
  ActivityIndicator,
  View
} from 'react-native';

import {
  AuthProvider,
  useAuth
} from './src/context/AuthContext';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';

import EmailVerificationScreen from './src/screens/EmailVerificationScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';

import HomeScreen from './src/screens/HomeScreen';
import BusinessScreen from './src/screens/BusinessScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import PublicBusinessScreen from './src/screens/PublicBusinessScreen';
import AnnouncementsScreen from './src/screens/AnnouncementsScreen';
import CreateAnnouncementScreen from './src/screens/CreateAnnouncementScreen';
import AnnouncementStatsScreen from './src/screens/AnnouncementStatsScreen';
import AnnouncementDetailScreen from './src/screens/AnnouncementDetailScreen';

const Stack = createNativeStackNavigator();

function Navigator() {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#F5F7FB'
        }}
      >
        <ActivityIndicator
          size="large"
          color="#3157D5"
        />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />

      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: '#F5F7FB'
          }
        }}
      >
        {token ? (
          <>
            <Stack.Screen
              name="Home"
              component={HomeScreen}
            />

            <Stack.Screen
              name="Business"
              component={BusinessScreen}
            />

            <Stack.Screen
              name="Scanner"
              component={ScannerScreen}
            />

            <Stack.Screen
              name="PublicBusiness"
              component={PublicBusinessScreen}
            />

            <Stack.Screen
              name="AnnouncementDetail"
              component={AnnouncementDetailScreen}
            />

            <Stack.Screen
              name="Announcements"
              component={AnnouncementsScreen}
            />

            <Stack.Screen
              name="CreateAnnouncement"
              component={CreateAnnouncementScreen}
            />

            <Stack.Screen
              name="AnnouncementStats"
              component={AnnouncementStatsScreen}
            />
          </>
        ) : (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
            />

            <Stack.Screen
              name="Register"
              component={RegisterScreen}
            />

            <Stack.Screen
              name="EmailVerification"
              component={EmailVerificationScreen}
            />

            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
            />

            <Stack.Screen
              name="ResetPassword"
              component={ResetPasswordScreen}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Navigator />
    </AuthProvider>
  );
}
