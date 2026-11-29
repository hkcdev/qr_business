# QR BUSINESS — Starter complet complet

Application mobile Android (React Native + Expo + JavaScript), API Node/Express, MongoDB et administration React.

## Fonctionnalités incluses
- Inscription / connexion avec JWT.
- Création et modification d'une fiche entreprise.
- Logo par URL (l'upload sécurisé pourra être ajouté dans l'étape suivante).
- QR code qui contient un lien public stable vers la fiche.
- Scanner QR intégré à l'application.
- Fiche publique avec nom, slogan, logo, e-mail, téléphone et position.
- Position fixe ou position dynamique publiée volontairement par le compte entreprise.
- Favoris et historique de scans côté mobile (stockage local).
- Tableau de bord administrateur : statistiques, liste des comptes/entreprises, activation/désactivation.
- Protection des routes, validation de base, mots de passe hachés.

## Prérequis
- Node.js LTS récent et npm.
- MongoDB local ou MongoDB Atlas.
- Expo Go sur un téléphone Android, ou Android Studio/émulateur.
- Windows PowerShell est pris en charge.

## 1. Configurer le backend

Dans un terminal PowerShell :

```powershell
cd qr-business\backend
Copy-Item .env.example .env
npm install
npm run dev
```

Modifie `backend/.env` :
- `MONGO_URI` : URI MongoDB.
- `JWT_SECRET` : remplace par une longue clé secrète aléatoire.
- `CLIENT_ORIGIN` : origine de l'administration web.
- `PUBLIC_APP_URL` : URL publique du backend qui sert les fiches QR (route `/b/:slug`). En développement, utilise une URL accessible depuis le téléphone, pas `localhost`.

L'API démarre sur `http://localhost:5000`.

### Créer le premier administrateur

Après avoir lancé le backend, exécute :

```powershell
npm run seed:admin
```

Les identifiants par défaut sont lus depuis `.env` (`ADMIN_EMAIL` et `ADMIN_PASSWORD`). Change impérativement le mot de passe avant tout déploiement.

## 2. Configurer l'application mobile

Ouvre un deuxième terminal :

```powershell
cd qr-business\mobile
Copy-Item .env.example .env
npm install
npx expo install expo-camera expo-location expo-image-picker @react-native-async-storage/async-storage react-native-svg
```

Dans `mobile/.env`, règle `EXPO_PUBLIC_API_URL` :
- Téléphone physique : `http://ADRESSE_IP_DE_TON_PC:5000/api`
- Émulateur Android : `http://10.0.2.2:5000/api`

Pour trouver l'adresse IP locale du PC : `ipconfig` dans PowerShell. Le téléphone et le PC doivent être sur le même réseau Wi-Fi. Autorise Node.js dans le pare-feu Windows si nécessaire.

Démarre Expo :

```powershell
npx expo start
```

Scanne le QR affiché avec Expo Go. L'appareil doit pouvoir joindre l'API sur le réseau.

## 3. Configurer l'administration web

Dans un troisième terminal :

```powershell
cd qr-business\admin
Copy-Item .env.example .env
npm install
npm run dev
```

Ouvre l'adresse Vite affichée (par défaut `http://localhost:5173`) et connecte-toi avec les identifiants administrateur définis dans `backend/.env`.

## Routes API principales

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Connecté |
| GET | `/api/businesses/me` | Entreprise connectée |
| PUT | `/api/businesses/me` | Entreprise connectée |
| GET | `/api/businesses/public/:slug` | Public |
| POST | `/api/businesses/public/:slug/scan` | Public |
| GET | `/api/admin/overview` | Administrateur |
| GET | `/api/admin/businesses` | Administrateur |
| PATCH | `/api/admin/businesses/:id/status` | Administrateur |

## Notes importantes avant production
- La localisation dynamique n'est partagée que lorsque l'entreprise appuie volontairement sur « Publier ma position actuelle ». La fiche indique la date de dernière mise à jour.
- Demander la permission de localisation au moment où cette fonction est utilisée, et expliquer pourquoi.
- La géolocalisation ne doit pas être utilisée pour suivre une personne en arrière-plan.
- Ajouter HTTPS, limitation de débit, vérification d'e-mail, politique de confidentialité, consentement, sauvegardes et stockage d'images sécurisé avant une mise en production.
- Configure une vraie URL HTTPS dans `PUBLIC_APP_URL` pour les QR codes imprimés. Ne code pas une adresse IP locale dans les QR définitifs.
- Les QR codes sont des liens publics : ne mets aucune donnée privée ou sensible directement dedans.

## Dépannage
- `Network Error` sur téléphone : vérifie l'IP locale, le Wi-Fi, le pare-feu et `EXPO_PUBLIC_API_URL`.
- MongoDB : vérifie que le service tourne ou que l'URI Atlas est correcte.
- QR scanné mais fiche inaccessible : `PUBLIC_APP_URL` doit pointer vers une page publique déployée. Le backend sert également une page web publique à l'adresse `/b/:slug`, afin qu'un scan avec l'appareil photo natif ouvre une fiche lisible dans le navigateur.
