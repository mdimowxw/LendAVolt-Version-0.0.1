export type AppLocale = 'en' | 'bg' | 'de' | 'es' | 'fr' | 'tr';

export interface LocaleOption {
  code: AppLocale;
  nativeName: string;
  shortLabel: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { code: 'en', nativeName: 'English', shortLabel: 'EN' },
  { code: 'bg', nativeName: 'Български', shortLabel: 'BG' },
  { code: 'de', nativeName: 'Deutsch', shortLabel: 'DE' },
  { code: 'es', nativeName: 'Español', shortLabel: 'ES' },
  { code: 'fr', nativeName: 'Français', shortLabel: 'FR' },
  { code: 'tr', nativeName: 'Türkçe', shortLabel: 'TR' },
];

export interface TranslationStrings {
  // Navigation
  navHome: string;
  navNearby: string;
  navRequests: string;
  navActivity: string;
  navAccount: string;
  // Common
  saveChanges: string;
  saving: string;
  signOut: string;
  lightMode: string;
  darkMode: string;
  offlineNotice: string;
  // Home
  greeting: string;
  findBatteryNearby: string;
  helpersAvailable: string;
  yourBattery: string;
  sharingOn: string;
  sharingOff: string;
  availableToShare: string;
  powerThresholds: string;
  shareDownTo: string;
  minPreserve: string;
  preferredSpeed: string;
  activeSession: string;
  lowBatterySos: string;
  sosButton: string;
  batteryWarm: string;
  batteryOverheating: string;
  // Nearby
  nearbyHelpers: string;
  mapTab: string;
  listTab: string;
  searchPlaceholder: string;
  availableOnly: string;
  favoritesOnly: string;
  hidePreviewHosts: string;
  realMembersOnly: string;
  allOptions: string;
  closestFirst: string;
  highestTrust: string;
  mostSpareCharge: string;
  noMatchingHelpers: string;
  // Requests
  requestsTitle: string;
  requestsSubtitle: string;
  incoming: string;
  outgoing: string;
  noIncoming: string;
  noOutgoing: string;
  // Activity
  activityTitle: string;
  activitySubtitle: string;
  mahShared: string;
  sessionsLabel: string;
  badgesLabel: string;
  noSessionsYet: string;
  // Profile / Account
  editProfileTitle: string;
  aboutContactTitle: string;
  colorSchemeTitle: string;
  languageLabel: string;
  languageHint: string;
  soundAlertsLabel: string;
  soundAlertsHint: string;
  distanceUnitsLabel: string;
  distanceUnitsHint: string;
  welcomeTourLabel: string;
  welcomeTourHint: string;
  viewTourBtn: string;
  trustReviewsTitle: string;
  helperBadgesTitle: string;
  inviteFriendsTitle: string;
  shareLendAVolt: string;
  copiedLink: string;
  supportWorkTitle: string;
  buyMeACoffee: string;
  deleteAccountTitle: string;
  // Session
  elapsedTime: string;
  estDelivered: string;
  meetupMatchCode: string;
  mapsBtn: string;
  batteryCareTitle: string;
  endSession: string;
  reportProblem: string;
  meetupMessages: string;
  writeUpdatePlaceholder: string;
  // Auth
  getStarted: string;
  welcomeBack: string;
  createAccount: string;
  continueGoogle: string;
  signInBtn: string;
  signUpBtn: string;
}

const EN: TranslationStrings = {
  navHome: 'Home',
  navNearby: 'Nearby',
  navRequests: 'Requests',
  navActivity: 'Activity',
  navAccount: 'Account',
  saveChanges: 'Save changes',
  saving: 'Saving...',
  signOut: 'Sign out',
  lightMode: 'Light mode',
  darkMode: 'OLED dark',
  offlineNotice: "You're offline — showing saved info. Live requests and chat will resume when reconnected.",
  greeting: 'Hi',
  findBatteryNearby: 'Find battery nearby',
  helpersAvailable: 'helpers available nearby',
  yourBattery: 'Your battery',
  sharingOn: 'Sharing On',
  sharingOff: 'Sharing Off',
  availableToShare: 'Available to share',
  powerThresholds: 'Power sharing thresholds',
  shareDownTo: 'Share down to',
  minPreserve: 'Minimum battery to preserve',
  preferredSpeed: 'Preferred charging speed',
  activeSession: 'Active charging session',
  lowBatterySos: 'Low battery — need a quick boost?',
  sosButton: 'SOS: Find nearest helper',
  batteryWarm: 'Battery getting warm',
  batteryOverheating: 'Battery overheating',
  nearbyHelpers: 'Nearby helpers',
  mapTab: 'Map',
  listTab: 'List',
  searchPlaceholder: 'Search by name, phone model, or cable (e.g. USB-C, power bank)...',
  availableOnly: 'Available only',
  favoritesOnly: 'Favorites',
  hidePreviewHosts: 'Hide preview hosts',
  realMembersOnly: 'Real members only',
  allOptions: 'All options',
  closestFirst: 'Closest first',
  highestTrust: 'Highest trust',
  mostSpareCharge: 'Most spare charge',
  noMatchingHelpers: 'No matching helpers right now',
  requestsTitle: 'Requests',
  requestsSubtitle: 'Coordinate incoming and outgoing battery-sharing requests',
  incoming: 'Incoming',
  outgoing: 'Outgoing',
  noIncoming: 'No incoming requests yet',
  noOutgoing: 'No outgoing requests yet',
  activityTitle: 'Activity',
  activitySubtitle: 'Session history, helper impact, badges, and post-session feedback',
  mahShared: 'mAh shared',
  sessionsLabel: 'Sessions',
  badgesLabel: 'Badges',
  noSessionsYet: 'No charging sessions yet',
  editProfileTitle: 'Edit profile & visibility',
  aboutContactTitle: 'About & Contact Us',
  colorSchemeTitle: 'Color scheme',
  languageLabel: 'App language',
  languageHint: 'Switch interface language anytime on this device.',
  soundAlertsLabel: 'Sound & heat alerts',
  soundAlertsHint: 'Chime for new requests, chats, and battery overheat warnings.',
  distanceUnitsLabel: 'Distance units',
  distanceUnitsHint: 'Choose kilometers or miles on the Nearby tab.',
  welcomeTourLabel: 'Quick welcome tour',
  welcomeTourHint: 'Replay the 3-step guide on safe battery sharing.',
  viewTourBtn: 'View tour',
  trustReviewsTitle: 'Trust & reviews',
  helperBadgesTitle: 'Helper badges & impact',
  inviteFriendsTitle: 'Invite friends',
  shareLendAVolt: 'Share LendAVolt',
  copiedLink: 'Invite link copied!',
  supportWorkTitle: 'Support my work',
  buyMeACoffee: 'Buy me a coffee',
  deleteAccountTitle: 'Delete account',
  elapsedTime: 'Elapsed',
  estDelivered: 'Est. delivered',
  meetupMatchCode: 'Meetup match code',
  mapsBtn: 'Maps',
  batteryCareTitle: 'Battery health care tips',
  endSession: 'End session',
  reportProblem: 'Report problem',
  meetupMessages: 'Meetup messages',
  writeUpdatePlaceholder: 'Write a meetup update...',
  getStarted: 'Get started on Android',
  welcomeBack: 'Welcome back',
  createAccount: 'Create your account',
  continueGoogle: 'Continue with Google',
  signInBtn: 'Sign In',
  signUpBtn: 'Sign Up',
};

const BG: TranslationStrings = {
  navHome: 'Начало',
  navNearby: 'Наблизо',
  navRequests: 'Заявки',
  navActivity: 'Активност',
  navAccount: 'Профил',
  saveChanges: 'Запази промените',
  saving: 'Запазване...',
  signOut: 'Изход',
  lightMode: 'Светъл режим',
  darkMode: 'OLED тъмен',
  offlineNotice: 'Нямате интернет — показва се запазена информация. Заявките и чатът ще се обновят при връзка.',
  greeting: 'Здравей',
  findBatteryNearby: 'Намери батерия наблизо',
  helpersAvailable: 'помощници наблизо',
  yourBattery: 'Твоята батерия',
  sharingOn: 'Споделяне ВКЛ',
  sharingOff: 'Споделяне ИЗКЛ',
  availableToShare: 'Налично за споделяне',
  powerThresholds: 'Прагове за споделяне',
  shareDownTo: 'Споделяй до',
  minPreserve: 'Минимум за запазване',
  preferredSpeed: 'Предпочитана скорост',
  activeSession: 'Активна сесия за зареждане',
  lowBatterySos: 'Ниска батерия — нужен е бърз заряд?',
  sosButton: 'SOS: Най-близък помощник',
  batteryWarm: 'Батерията се загрява',
  batteryOverheating: 'Прегряване на батерията',
  nearbyHelpers: 'Помощници наблизо',
  mapTab: 'Карта',
  listTab: 'Списък',
  searchPlaceholder: 'Търси по име, модел телефон или кабел (напр. USB-C, power bank)...',
  availableOnly: 'Само свободни',
  favoritesOnly: 'Любими',
  hidePreviewHosts: 'Скрий примерни',
  realMembersOnly: 'Само реални хора',
  allOptions: 'Всички',
  closestFirst: 'Най-близки',
  highestTrust: 'Най-висок рейтинг',
  mostSpareCharge: 'Най-много заряд',
  noMatchingHelpers: 'Няма намерени помощници в момента',
  requestsTitle: 'Заявки',
  requestsSubtitle: 'Управлявай входящи и изходящи заявки за зареждане',
  incoming: 'Входящи',
  outgoing: 'Изходящи',
  noIncoming: 'Все още няма входящи заявки',
  noOutgoing: 'Все още няма изходящи заявки',
  activityTitle: 'Активност',
  activitySubtitle: 'История на сесиите, принос, значки и отзиви',
  mahShared: 'mAh споделени',
  sessionsLabel: 'Сесии',
  badgesLabel: 'Значки',
  noSessionsYet: 'Все още няма сесии за зареждане',
  editProfileTitle: 'Профил и видимост',
  aboutContactTitle: 'За нас и контакти',
  colorSchemeTitle: 'Цветова тема',
  languageLabel: 'Език на приложението',
  languageHint: 'Сменяй езика по всяко време на това устройство.',
  soundAlertsLabel: 'Звукови и топлинни известия',
  soundAlertsHint: 'Звук при нови заявки, чат и предупреждение за загряване.',
  distanceUnitsLabel: 'Мерни единици',
  distanceUnitsHint: 'Избери километри или мили в Наблизо.',
  welcomeTourLabel: 'Бързо ръководство',
  welcomeTourHint: 'Прегледай отново 3-те стъпки за безопасно споделяне.',
  viewTourBtn: 'Виж',
  trustReviewsTitle: 'Доверие и отзиви',
  helperBadgesTitle: 'Значки и принос',
  inviteFriendsTitle: 'Покани приятели',
  shareLendAVolt: 'Сподели LendAVolt',
  copiedLink: 'Линкът е копиран!',
  supportWorkTitle: 'Подкрепи проекта',
  buyMeACoffee: 'Купи ми кафе',
  deleteAccountTitle: 'Изтрий акаунт',
  elapsedTime: 'Изминало време',
  estDelivered: 'Прибл. предадени',
  meetupMatchCode: 'Код за среща',
  mapsBtn: 'Карти',
  batteryCareTitle: 'Съвети за здравето на батерията',
  endSession: 'Приключи сесията',
  reportProblem: 'Докладвай проблем',
  meetupMessages: 'Съобщения за срещата',
  writeUpdatePlaceholder: 'Напиши съобщение...',
  getStarted: 'Започни в Android',
  welcomeBack: 'Добре дошъл отново',
  createAccount: 'Създай акаунт',
  continueGoogle: 'Продължи с Google',
  signInBtn: 'Вход',
  signUpBtn: 'Регистрация',
};

const DE: TranslationStrings = {
  ...EN,
  navHome: 'Start',
  navNearby: 'In der Nähe',
  navRequests: 'Anfragen',
  navActivity: 'Aktivität',
  navAccount: 'Konto',
  saveChanges: 'Speichern',
  saving: 'Speichert...',
  signOut: 'Abmelden',
  lightMode: 'Hellmodus',
  darkMode: 'OLED Dunkel',
  offlineNotice: 'Du bist offline — gespeicherte Daten werden angezeigt.',
  greeting: 'Hallo',
  findBatteryNearby: 'Akku in der Nähe finden',
  helpersAvailable: 'Helfer in der Nähe',
  yourBattery: 'Dein Akku',
  sharingOn: 'Teilen EIN',
  sharingOff: 'Teilen AUS',
  availableToShare: 'Verfügbar zum Teilen',
  powerThresholds: 'Lade-Limits',
  shareDownTo: 'Teilen bis',
  minPreserve: 'Mindestens behalten',
  preferredSpeed: 'Ladegeschwindigkeit',
  activeSession: 'Aktive Ladesitzung',
  lowBatterySos: 'Akku schwach — schnelle Hilfe?',
  sosButton: 'SOS: Nächster Helfer',
  batteryWarm: 'Akku wird warm',
  batteryOverheating: 'Akku überhitzt',
  nearbyHelpers: 'Helfer in der Nähe',
  mapTab: 'Karte',
  listTab: 'Liste',
  searchPlaceholder: 'Suche nach Name, Handy oder Kabel...',
  availableOnly: 'Nur verfügbar',
  favoritesOnly: 'Favoriten',
  hidePreviewHosts: 'Vorschau ausblenden',
  realMembersOnly: 'Nur echte Mitglieder',
  allOptions: 'Alle',
  closestFirst: 'Nächste zuerst',
  highestTrust: 'Beste Bewertung',
  mostSpareCharge: 'Meister Akku',
  noMatchingHelpers: 'Derzeit keine passenden Helfer',
  requestsTitle: 'Anfragen',
  requestsSubtitle: 'Eingehende und ausgehende Ladeanfragen verwalten',
  incoming: 'Eingehend',
  outgoing: 'Ausgehend',
  activityTitle: 'Aktivität',
  activitySubtitle: 'Sitzungsverlauf, Abzeichen und Bewertungen',
  mahShared: 'mAh geteilt',
  sessionsLabel: 'Sitzungen',
  badgesLabel: 'Abzeichen',
  editProfileTitle: 'Profil & Sichtbarkeit',
  aboutContactTitle: 'Über & Kontakt',
  colorSchemeTitle: 'Farbschema',
  languageLabel: 'App-Sprache',
  languageHint: 'Sprache jederzeit auf diesem Gerät ändern.',
  soundAlertsLabel: 'Ton- & Hitzewarnungen',
  distanceUnitsLabel: 'Entfernungseinheit',
  welcomeTourLabel: 'Willkommenstour',
  viewTourBtn: 'Ansehen',
  trustReviewsTitle: 'Vertrauen & Bewertungen',
  helperBadgesTitle: 'Abzeichen & Wirkung',
  inviteFriendsTitle: 'Freunde einladen',
  shareLendAVolt: 'LendAVolt teilen',
  copiedLink: 'Link kopiert!',
  supportWorkTitle: 'Unterstütze das Projekt',
  buyMeACoffee: 'Kauf mir einen Kaffee',
  deleteAccountTitle: 'Konto löschen',
  elapsedTime: 'Dauer',
  estDelivered: 'Ca. geladen',
  meetupMatchCode: 'Treffpunkt-Code',
  mapsBtn: 'Karten',
  batteryCareTitle: 'Tipps zur Akkupflege',
  endSession: 'Sitzung beenden',
  reportProblem: 'Problem melden',
  meetupMessages: 'Nachrichten',
  writeUpdatePlaceholder: 'Nachricht schreiben...',
  welcomeBack: 'Willkommen zurück',
  createAccount: 'Konto erstellen',
  continueGoogle: 'Weiter mit Google',
  signInBtn: 'Anmelden',
  signUpBtn: 'Registrieren',
};

const ES: TranslationStrings = {
  ...EN,
  navHome: 'Inicio',
  navNearby: 'Cerca',
  navRequests: 'Solicitudes',
  navActivity: 'Actividad',
  navAccount: 'Cuenta',
  saveChanges: 'Guardar cambios',
  saving: 'Guardando...',
  signOut: 'Cerrar sesión',
  lightMode: 'Modo claro',
  darkMode: 'OLED oscuro',
  offlineNotice: 'Estás sin conexión — mostrando datos guardados.',
  greeting: 'Hola',
  findBatteryNearby: 'Buscar batería cerca',
  helpersAvailable: 'ayudantes disponibles cerca',
  yourBattery: 'Tu batería',
  sharingOn: 'Compartir SÍ',
  sharingOff: 'Compartir NO',
  availableToShare: 'Disponible para compartir',
  powerThresholds: 'Límites de batería',
  shareDownTo: 'Compartir hasta',
  minPreserve: 'Mínimo a conservar',
  preferredSpeed: 'Velocidad preferida',
  activeSession: 'Sesión de carga activa',
  lowBatterySos: 'Batería baja — ¿necesitas carga rápida?',
  sosButton: 'SOS: Ayudante más cercano',
  batteryWarm: 'La batería se calienta',
  batteryOverheating: 'Sobrecalentamiento de batería',
  nearbyHelpers: 'Ayudantes cercanos',
  mapTab: 'Mapa',
  listTab: 'Lista',
  searchPlaceholder: 'Buscar por nombre, modelo o cable...',
  availableOnly: 'Solo disponibles',
  favoritesOnly: 'Favoritos',
  hidePreviewHosts: 'Ocultar vista previa',
  realMembersOnly: 'Solo usuarios reales',
  allOptions: 'Todas',
  closestFirst: 'Más cercanos',
  highestTrust: 'Mejor valorados',
  mostSpareCharge: 'Más carga libre',
  noMatchingHelpers: 'No hay ayudantes disponibles ahora',
  requestsTitle: 'Solicitudes',
  requestsSubtitle: 'Coordina solicitudes entrantes y salientes',
  incoming: 'Entrantes',
  outgoing: 'Salientes',
  activityTitle: 'Actividad',
  activitySubtitle: 'Historial de sesiones, insignias y reseñas',
  mahShared: 'mAh compartidos',
  sessionsLabel: 'Sesiones',
  badgesLabel: 'Insignias',
  editProfileTitle: 'Perfil y visibilidad',
  aboutContactTitle: 'Acerca de y contacto',
  colorSchemeTitle: 'Esquema de color',
  languageLabel: 'Idioma de la app',
  languageHint: 'Cambia el idioma en este dispositivo en cualquier momento.',
  soundAlertsLabel: 'Alertas de sonido y calor',
  distanceUnitsLabel: 'Unidades de distancia',
  welcomeTourLabel: 'Guía rápida',
  viewTourBtn: 'Ver guía',
  trustReviewsTitle: 'Confianza y reseñas',
  helperBadgesTitle: 'Insignias e impacto',
  inviteFriendsTitle: 'Invitar amigos',
  shareLendAVolt: 'Compartir LendAVolt',
  copiedLink: '¡Enlace copiado!',
  supportWorkTitle: 'Apoya mi trabajo',
  buyMeACoffee: 'Invítame a un café',
  deleteAccountTitle: 'Eliminar cuenta',
  elapsedTime: 'Tiempo',
  estDelivered: 'Est. entregado',
  meetupMatchCode: 'Código de encuentro',
  mapsBtn: 'Mapas',
  batteryCareTitle: 'Consejos para cuidar la batería',
  endSession: 'Finalizar sesión',
  reportProblem: 'Reportar problema',
  meetupMessages: 'Mensajes',
  writeUpdatePlaceholder: 'Escribe un mensaje...',
  welcomeBack: 'Bienvenido de nuevo',
  createAccount: 'Crea tu cuenta',
  continueGoogle: 'Continuar con Google',
  signInBtn: 'Entrar',
  signUpBtn: 'Registrarse',
};

const FR: TranslationStrings = {
  ...EN,
  navHome: 'Accueil',
  navNearby: 'À proximité',
  navRequests: 'Demandes',
  navActivity: 'Activité',
  navAccount: 'Compte',
  saveChanges: 'Enregistrer',
  saving: 'Enregistrement...',
  signOut: 'Déconnexion',
  lightMode: 'Mode clair',
  darkMode: 'OLED sombre',
  offlineNotice: 'Hors ligne — affichage des données enregistrées.',
  greeting: 'Salut',
  findBatteryNearby: 'Trouver une batterie',
  helpersAvailable: 'membres disponibles près d’ici',
  yourBattery: 'Votre batterie',
  sharingOn: 'Partage ON',
  sharingOff: 'Partage OFF',
  availableToShare: 'Disponible à partager',
  powerThresholds: 'Seuils de partage',
  shareDownTo: 'Partager jusqu’à',
  minPreserve: 'Minimum à garder',
  preferredSpeed: 'Vitesse préférée',
  activeSession: 'Session de charge active',
  lowBatterySos: 'Batterie faible — besoin d’un coup de pouce ?',
  sosButton: 'SOS : Aide la plus proche',
  batteryWarm: 'La batterie chauffe',
  batteryOverheating: 'Surchauffe de la batterie',
  nearbyHelpers: 'Membres à proximité',
  mapTab: 'Carte',
  listTab: 'Liste',
  searchPlaceholder: 'Rechercher par nom, modèle ou câble...',
  availableOnly: 'Disponibles',
  favoritesOnly: 'Favoris',
  hidePreviewHosts: 'Masquer exemples',
  realMembersOnly: 'Membres réels',
  allOptions: 'Toutes',
  closestFirst: 'Plus proches',
  highestTrust: 'Mieux notés',
  mostSpareCharge: 'Plus de réserve',
  noMatchingHelpers: 'Aucun membre correspondant',
  requestsTitle: 'Demandes',
  requestsSubtitle: 'Gérez vos demandes entrantes et sortantes',
  incoming: 'Reçues',
  outgoing: 'Envoyées',
  activityTitle: 'Activité',
  activitySubtitle: 'Historique, badges et avis',
  mahShared: 'mAh partagés',
  sessionsLabel: 'Sessions',
  badgesLabel: 'Badges',
  editProfileTitle: 'Profil et visibilité',
  aboutContactTitle: 'À propos et contact',
  colorSchemeTitle: 'Thème couleur',
  languageLabel: 'Langue de l’app',
  languageHint: 'Changez la langue à tout moment sur cet appareil.',
  soundAlertsLabel: 'Alertes sonores et chaleur',
  distanceUnitsLabel: 'Unités de distance',
  welcomeTourLabel: 'Visite guidée',
  viewTourBtn: 'Voir',
  trustReviewsTitle: 'Confiance et avis',
  helperBadgesTitle: 'Badges et impact',
  inviteFriendsTitle: 'Inviter des amis',
  shareLendAVolt: 'Partager LendAVolt',
  copiedLink: 'Lien copié !',
  supportWorkTitle: 'Soutenir le projet',
  buyMeACoffee: 'Offrir un café',
  deleteAccountTitle: 'Supprimer le compte',
  elapsedTime: 'Durée',
  estDelivered: 'Est. fourni',
  meetupMatchCode: 'Code de rencontre',
  mapsBtn: 'Cartes',
  batteryCareTitle: 'Conseils santé batterie',
  endSession: 'Terminer',
  reportProblem: 'Signaler',
  meetupMessages: 'Messages',
  writeUpdatePlaceholder: 'Écrire un message...',
  welcomeBack: 'Content de vous revoir',
  createAccount: 'Créer un compte',
  continueGoogle: 'Continuer avec Google',
  signInBtn: 'Connexion',
  signUpBtn: 'Inscription',
};

const TR: TranslationStrings = {
  ...EN,
  navHome: 'Ana Sayfa',
  navNearby: 'Yakında',
  navRequests: 'İstekler',
  navActivity: 'Etkinlik',
  navAccount: 'Hesap',
  saveChanges: 'Değişiklikleri kaydet',
  saving: 'Kaydediliyor...',
  signOut: 'Çıkış yap',
  lightMode: 'Açık mod',
  darkMode: 'OLED koyu',
  offlineNotice: 'Çevrimdışısınız — kayıtlı bilgiler gösteriliyor.',
  greeting: 'Merhaba',
  findBatteryNearby: 'Yakında şarj bul',
  helpersAvailable: 'yardımcı yakında müsait',
  yourBattery: 'Piliniz',
  sharingOn: 'Paylaşım AÇIK',
  sharingOff: 'Paylaşım KAPALI',
  availableToShare: 'Paylaşıma hazır',
  powerThresholds: 'Paylaşım sınırları',
  shareDownTo: 'Şu seviyeye kadar paylaş',
  minPreserve: 'Korunacak minimum pil',
  preferredSpeed: 'Tercih edilen hız',
  activeSession: 'Aktif şarj oturumu',
  lowBatterySos: 'Düşük pil — hızlı destek lazım mı?',
  sosButton: 'SOS: En yakın yardımcı',
  batteryWarm: 'Pil ısınıyor',
  batteryOverheating: 'Pil aşırı ısınıyor',
  nearbyHelpers: 'Yakındaki yardımcılar',
  mapTab: 'Harita',
  listTab: 'Liste',
  searchPlaceholder: 'İsim, telefon veya kablo ara...',
  availableOnly: 'Sadece müsait',
  favoritesOnly: 'Favoriler',
  hidePreviewHosts: 'Örnekleri gizle',
  realMembersOnly: 'Sadece gerçek üyeler',
  allOptions: 'Tümü',
  closestFirst: 'En yakın',
  highestTrust: 'En yüksek puan',
  mostSpareCharge: 'En fazla şarj',
  noMatchingHelpers: 'Şu an eşleşen yardımcı yok',
  requestsTitle: 'İstekler',
  requestsSubtitle: 'Gelen ve giden şarj isteklerini yönet',
  incoming: 'Gelen',
  outgoing: 'Giden',
  activityTitle: 'Etkinlik',
  activitySubtitle: 'Oturum geçmişi, rozetler ve değerlendirmeler',
  mahShared: 'mAh paylaşıldı',
  sessionsLabel: 'Oturum',
  badgesLabel: 'Rozet',
  editProfileTitle: 'Profil ve görünürlük',
  aboutContactTitle: 'Hakkında ve iletişim',
  colorSchemeTitle: 'Renk teması',
  languageLabel: 'Uygulama dili',
  languageHint: 'Bu cihazda dili istediğin zaman değiştir.',
  soundAlertsLabel: 'Ses ve ısı uyarıları',
  distanceUnitsLabel: 'Mesafe birimi',
  welcomeTourLabel: 'Hızlı tanıtım turu',
  viewTourBtn: 'Turu gör',
  trustReviewsTitle: 'Güven ve yorumlar',
  helperBadgesTitle: 'Rozetler ve katkı',
  inviteFriendsTitle: 'Arkadaşlarını davet et',
  shareLendAVolt: 'LendAVolt’u paylaş',
  copiedLink: 'Bağlantı kopyalandı!',
  supportWorkTitle: 'Projeyi destekle',
  buyMeACoffee: 'Bana bir kahve ısmarla',
  deleteAccountTitle: 'Hesabı sil',
  elapsedTime: 'Geçen süre',
  estDelivered: 'Tahmini verilen',
  meetupMatchCode: 'Buluşma kodu',
  mapsBtn: 'Harita',
  batteryCareTitle: 'Pil sağlığı ipuçları',
  endSession: 'Oturumu bitir',
  reportProblem: 'Sorun bildir',
  meetupMessages: 'Mesajlar',
  writeUpdatePlaceholder: 'Mesaj yaz...',
  welcomeBack: 'Tekrar hoş geldin',
  createAccount: 'Hesap oluştur',
  continueGoogle: 'Google ile devam et',
  signInBtn: 'Giriş Yap',
  signUpBtn: 'Kayıt Ol',
};

const DICTIONARIES: Record<AppLocale, TranslationStrings> = {
  en: EN,
  bg: BG,
  de: DE,
  es: ES,
  fr: FR,
  tr: TR,
};

const LOCALE_STORAGE_KEY = 'lendavolt_language';

export function loadSavedLocale(): AppLocale {
  if (typeof window === 'undefined') return 'en';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY) as AppLocale | null;
    if (raw && raw in DICTIONARIES) return raw;
    const navLang = (window.navigator.language || '').slice(0, 2).toLowerCase() as AppLocale;
    if (navLang in DICTIONARIES) return navLang;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function saveLocale(locale: AppLocale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors
  }
}

export function getTranslations(locale: AppLocale): TranslationStrings {
  return DICTIONARIES[locale] || EN;
}
