import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Language translations
export const translations = {
  en: {
    // Common
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    cancel: 'Cancel',
    ok: 'OK',
    save: 'Save',
    edit: 'Edit',
    delete: 'Delete',
    confirm: 'Confirm',
    back: 'Back',
    next: 'Next',
    done: 'Done',
    retry: 'Retry',
    
    // Welcome Screen
    appTitle: 'Govupalu',
    appSubtitle: 'Fresh Cow Milk Delivered Daily',
    appDescription: 'Get fresh, pure cow milk delivered right to your doorstep. Subscribe for daily delivery or order as needed.',
    getStarted: 'Get Started',
    alreadyHaveAccount: 'I already have an account',
    
    // Auth
    welcomeBack: 'Welcome Back',
    signInToAccount: 'Sign in to your account',
    createAccount: 'Create Account',
    joinGovupalu: 'Join Govupalu and get 200 bonus points!',
    emailAddress: 'Email Address',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    fullName: 'Full Name',
    phoneNumber: 'Phone Number',
    forgotPassword: 'Forgot Password?',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    signingIn: 'Signing In...',
    creatingAccount: 'Creating Account...',
    continueWithGoogle: 'Continue with Google',
    dontHaveAccount: "Don't have an account? ",
    alreadyHaveAccountText: 'Already have an account? ',
    
    // Home
    goodMorning: 'Good Morning!',
    goodAfternoon: 'Good Afternoon!',
    goodEvening: 'Good Evening!',
    home: 'Home',
    nextDelivery: 'Next Delivery',
    tomorrow: 'Tomorrow',
    track: 'Track',
    newOrder: 'New Order',
    myOrders: 'My Orders',
    rewards: 'Rewards',
    quickOrder: 'Quick Order',
    viewAll: 'View All',
    rewardPoints: 'Reward Points',
    pointsAvailable: 'Points Available',
    recentActivity: 'Recent Activity',
    orderDelivered: 'Order Delivered',
    pointsEarned: 'Points Earned',
    hoursAgo: 'hours ago',
    
    // Products
    products: 'Products',
    chooseFavoriteMilk: 'Choose your favorite milk',
    searchMilkProducts: 'Search milk products...',
    productsFound: 'products found',
    productFound: 'product found',
    noProductsFound: 'No products found',
    adjustSearchFilter: 'Try adjusting your search or category filter',
    popular: 'Popular',
    off: 'OFF',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    outOfStock: 'Out of Stock',
    sold: 'sold',
    add: 'Add',
    
    // Orders
    trackDeliveries: 'Track your milk deliveries',
    ongoing: 'Ongoing',
    completed: 'Completed',
    noOngoingOrders: 'No Ongoing Orders',
    noCompletedOrders: 'No Completed Orders',
    activeOrdersAppear: 'Your active orders will appear here',
    orderHistoryAppear: 'Your order history will appear here',
    browseProducts: 'Browse Products',
    confirmed: 'Confirmed',
    preparing: 'Preparing',
    outForDelivery: 'Out for Delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    orderConfirmed: 'Your order is confirmed',
    orderPreparing: 'Your order is being prepared',
    orderOnWay: 'Your order is on the way',
    orderDeliveredSuccess: 'Order delivered successfully',
    orderCancelled: 'Order was cancelled',
    canEditCancel: 'You can edit or cancel this order for',
    more: 'more',
    reorder: 'Reorder',
    details: 'Details',
    total: 'Total',
    deliveredAt: 'Delivered at',
    
    // Rewards
    rewardsWallet: 'Rewards & Wallet',
    earnPointsConvertMoney: 'Earn points, convert to money',
    overview: 'Overview',
    wallet: 'Wallet',
    redeem: 'Redeem',
    referrals: 'Referrals',
    points: 'Points',
    walletBalance: 'Wallet Balance',
    member: 'Member',
    tier: 'Tier',
    available: 'Available',
    howToEarnPoints: 'How to Earn Points',
    everyPurchase: 'Every Purchase',
    successfulReferral: 'Successful Referral',
    pointsToMoney: 'Points to Money',
    convertPointsToMoney: 'Convert Points to Money',
    currentRate: 'Current Rate',
    convertToWallet: 'Convert to Wallet',
    withdrawToBank: 'Withdraw to Bank',
    minimumWithdrawal: 'Minimum withdrawal: ₹10 • Processing time: 24 hours',
    withdrawMoney: 'Withdraw Money',
    recentTransactions: 'Recent Transactions',
    noTransactionsYet: 'No transactions yet',
    redeemYourPoints: 'Redeem Your Points',
    yourReferralCode: 'Your Referral Code',
    shareCode: 'Share Code',
    friendsInvited: 'Friends Invited',
    recentPointsActivity: 'Recent Points Activity',
    noPointsActivity: 'No points activity yet',
    
    // Profile
    myProfile: 'My Profile',
    manageAccount: 'Manage your account and preferences',
    preferences: 'Preferences',
    pushNotifications: 'Push Notifications',
    language: 'Language',
    darkMode: 'Dark Mode',
    supportSettings: 'Support & Settings',
    privacySecurity: 'Privacy & Security',
    helpSupport: 'Help & Support',
    whatsappSupport: 'WhatsApp Support',
    appSettings: 'App Settings',
    accountInformation: 'Account Information',
    memberSince: 'Member since',
    userId: 'User ID',
    referralCode: 'Referral Code',
    signOut: 'Sign Out',
    signingOut: 'Signing Out...',
    addresses: 'Addresses',
    payments: 'Payments',
    
    // Product Detail
    productDetails: 'Product Details',
    freshPure: 'Fresh & Pure',
    dailyDelivery: 'Daily Delivery',
    expiresIn: 'Expires in',
    days: 'days',
    orderType: 'Order Type',
    oneTime: 'One-Time',
    subscribeAndSave: 'Subscribe & Save',
    deliveryFrequency: 'Delivery Frequency',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    selectDays: 'Select Days',
    daysSelected: 'days selected',
    daySelected: 'day selected',
    planComparison: 'Plan Comparison',
    perMonth: 'per month',
    bestValue: 'Best Value',
    volume: 'Volume',
    quantity: 'Quantity',
    priceSummary: 'Price Summary',
    per: 'per',
    deliveries: 'Deliveries',
    discount: 'Discount',
    price: 'Price',
    addToCart: 'Add to Cart',
    
    // Common Messages
    accountCreated: 'Account Created!',
    welcomeToGovupalu: 'Welcome to Govupalu! You\'ve received 200 bonus points.',
    continue: 'Continue',
    addedToCart: 'Added to Cart!',
    productAddedToCart: 'Product has been added to your cart.',
    continueShopping: 'Continue Shopping',
    viewCart: 'View Cart',
    
    // Days
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday',
    sunday: 'Sunday',
    mon: 'Mon',
    tue: 'Tue',
    wed: 'Wed',
    thu: 'Thu',
    fri: 'Fri',
    sat: 'Sat',
    sun: 'Sun',
    
    // Categories
    all: 'All',
    milk: 'Milk',
    organic: 'Organic',
    a2: 'A2',
    flavored: 'Flavored',
  },
  te: {
    // Common
    loading: 'లోడ్ అవుతోంది...',
    error: 'లోపం',
    success: 'విజయం',
    cancel: 'రద్దు',
    ok: 'సరే',
    save: 'సేవ్',
    edit: 'సవరించు',
    delete: 'తొలగించు',
    confirm: 'నిర్ధారించు',
    back: 'వెనుకకు',
    next: 'తదుపరి',
    done: 'పూర్తి',
    retry: 'మళ్లీ ప్రయత్నించు',
    
    // Welcome Screen
    appTitle: 'గోవుపాలు',
    appSubtitle: 'తాజా ఆవు పాలు రోజువారీ డెలివరీ',
    appDescription: 'మీ ఇంటి వద్దకే తాజా, స్వచ్ఛమైన ఆవు పాలు పొందండి. రోజువారీ డెలివరీకి సబ్‌స్క్రైబ్ చేయండి లేదా అవసరానుసారం ఆర్డర్ చేయండి.',
    getStarted: 'ప్రారంభించండి',
    alreadyHaveAccount: 'నాకు ఇప్పటికే ఖాతా ఉంది',
    
    // Auth
    welcomeBack: 'తిరిగి స్వాగతం',
    signInToAccount: 'మీ ఖాతాలోకి సైన్ ఇన్ చేయండి',
    createAccount: 'ఖాతా సృష్టించండి',
    joinGovupalu: 'గోవుపాలులో చేరండి మరియు 200 బోనస్ పాయింట్లు పొందండి!',
    emailAddress: 'ఇమెయిల్ చిరునామా',
    password: 'పాస్‌వర్డ్',
    confirmPassword: 'పాస్‌వర్డ్ నిర్ధారించండి',
    fullName: 'పూర్తి పేరు',
    phoneNumber: 'ఫోన్ నంబర్',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    signIn: 'సైన్ ఇన్',
    signUp: 'సైన్ అప్',
    signingIn: 'సైన్ ఇన్ అవుతోంది...',
    creatingAccount: 'ఖాతా సృష్టిస్తోంది...',
    continueWithGoogle: 'గూగుల్‌తో కొనసాగించండి',
    dontHaveAccount: 'ఖాతా లేదా? ',
    alreadyHaveAccountText: 'ఇప్పటికే ఖాతా ఉందా? ',
    
    // Home
    goodMorning: 'శుభోదయం!',
    goodAfternoon: 'శుభ మధ్యాహ్నం!',
    goodEvening: 'శుభ సాయంత్రం!',
    home: 'హోమ్',
    nextDelivery: 'తదుపరి డెలివరీ',
    tomorrow: 'రేపు',
    track: 'ట్రాక్',
    newOrder: 'కొత్త ఆర్డర్',
    myOrders: 'నా ఆర్డర్లు',
    rewards: 'రివార్డ్స్',
    quickOrder: 'త్వరిత ఆర్డర్',
    viewAll: 'అన్నీ చూడండి',
    rewardPoints: 'రివార్డ్ పాయింట్లు',
    pointsAvailable: 'పాయింట్లు అందుబాటులో',
    recentActivity: 'ఇటీవలి కార్యకలాపాలు',
    orderDelivered: 'ఆర్డర్ డెలివర్ అయింది',
    pointsEarned: 'పాయింట్లు సంపాదించారు',
    hoursAgo: 'గంటల క్రితం',
    
    // Products
    products: 'ఉత్పాదనలు',
    chooseFavoriteMilk: 'మీకు ఇష్టమైన పాలను ఎంచుకోండి',
    searchMilkProducts: 'పాల ఉత్పాదనలను వెతకండి...',
    productsFound: 'ఉత్పాదనలు దొరికాయి',
    productFound: 'ఉత్పాదనం దొరికింది',
    noProductsFound: 'ఉత్పాదనలు దొరకలేదు',
    adjustSearchFilter: 'మీ వెతుకులాట లేదా వర్గ ఫిల్టర్‌ను సర్దుబాటు చేయండి',
    popular: 'ప్రసిద్ధ',
    off: 'తగ్గింపు',
    inStock: 'స్టాక్‌లో ఉంది',
    lowStock: 'తక్కువ స్టాక్',
    outOfStock: 'స్టాక్ అయిపోయింది',
    sold: 'అమ్మకమైంది',
    add: 'జోడించు',
    
    // Orders
    trackDeliveries: 'మీ పాల డెలివరీలను ట్రాక్ చేయండి',
    ongoing: 'కొనసాగుతున్న',
    completed: 'పూర్తయిన',
    noOngoingOrders: 'కొనసాగుతున్న ఆర్డర్లు లేవు',
    noCompletedOrders: 'పూర్తయిన ఆర్డర్లు లేవు',
    activeOrdersAppear: 'మీ క్రియాశీల ఆర్డర్లు ఇక్కడ కనిపిస్తాయి',
    orderHistoryAppear: 'మీ ఆర్డర్ చరిత్ర ఇక్కడ కనిపిస్తుంది',
    browseProducts: 'ఉత్పాదనలను బ్రౌజ్ చేయండి',
    confirmed: 'నిర్ధారించబడింది',
    preparing: 'తయారు చేస్తోంది',
    outForDelivery: 'డెలివరీకి బయలుదేరింది',
    delivered: 'డెలివర్ అయింది',
    cancelled: 'రద్దు చేయబడింది',
    orderConfirmed: 'మీ ఆర్డర్ నిర్ధారించబడింది',
    orderPreparing: 'మీ ఆర్డర్ తయారు చేయబడుతోంది',
    orderOnWay: 'మీ ఆర్డర్ వస్తోంది',
    orderDeliveredSuccess: 'ఆర్డర్ విజయవంతంగా డెలివర్ అయింది',
    orderCancelled: 'ఆర్డర్ రద్దు చేయబడింది',
    canEditCancel: 'మీరు ఈ ఆర్డర్‌ను సవరించవచ్చు లేదా రద్దు చేయవచ్చు',
    more: 'మరింత',
    reorder: 'మళ్లీ ఆర్డర్',
    details: 'వివరాలు',
    total: 'మొత్తం',
    deliveredAt: 'డెలివర్ అయిన సమయం',
    
    // Rewards
    rewardsWallet: 'రివార్డ్స్ & వాలెట్',
    earnPointsConvertMoney: 'పాయింట్లు సంపాదించి, డబ్బుగా మార్చుకోండి',
    overview: 'అవలోకనం',
    wallet: 'వాలెట్',
    redeem: 'రిడీమ్',
    referrals: 'రెఫరల్స్',
    points: 'పాయింట్లు',
    walletBalance: 'వాలెట్ బ్యాలెన్స్',
    member: 'సభ్యుడు',
    tier: 'టైర్',
    available: 'అందుబాటులో',
    howToEarnPoints: 'పాయింట్లు ఎలా సంపాదించాలి',
    everyPurchase: 'ప్రతి కొనుగోలు',
    successfulReferral: 'విజయవంతమైన రెఫరల్',
    pointsToMoney: 'పాయింట్లు నుండి డబ్బు',
    convertPointsToMoney: 'పాయింట్లను డబ్బుగా మార్చండి',
    currentRate: 'ప్రస్తుత రేటు',
    convertToWallet: 'వాలెట్‌కు మార్చండి',
    withdrawToBank: 'బ్యాంకుకు విత్‌డ్రా చేయండి',
    minimumWithdrawal: 'కనీస విత్‌డ్రాల్: ₹10 • ప్రాసెసింగ్ సమయం: 24 గంటలు',
    withdrawMoney: 'డబ్బు విత్‌డ్రా చేయండి',
    recentTransactions: 'ఇటీవలి లావాదేవీలు',
    noTransactionsYet: 'ఇంకా లావాదేవీలు లేవు',
    redeemYourPoints: 'మీ పాయింట్లను రిడీమ్ చేయండి',
    yourReferralCode: 'మీ రెఫరల్ కోడ్',
    shareCode: 'కోడ్ షేర్ చేయండి',
    friendsInvited: 'ఆహ్వానించిన స్నేహితులు',
    recentPointsActivity: 'ఇటీవలి పాయింట్స్ కార్యకలాపాలు',
    noPointsActivity: 'ఇంకా పాయింట్స్ కార్యకలాపాలు లేవు',
    
    // Profile
    myProfile: 'నా ప్రొఫైల్',
    manageAccount: 'మీ ఖాతా మరియు ప్రాధాన్యతలను నిర్వహించండి',
    preferences: 'ప్రాధాన్యతలు',
    pushNotifications: 'పుష్ నోటిఫికేషన్లు',
    language: 'భాష',
    darkMode: 'డార్క్ మోడ్',
    supportSettings: 'మద్దతు & సెట్టింగ్స్',
    privacySecurity: 'గోప్యత & భద్రత',
    helpSupport: 'సహాయం & మద్దతు',
    whatsappSupport: 'వాట్సాప్ మద్దతు',
    appSettings: 'యాప్ సెట్టింగ్స్',
    accountInformation: 'ఖాతా సమాచారం',
    memberSince: 'సభ్యుడు అయిన తేదీ',
    userId: 'యూజర్ ID',
    referralCode: 'రెఫరల్ కోడ్',
    signOut: 'సైన్ అవుట్',
    signingOut: 'సైన్ అవుట్ అవుతోంది...',
    addresses: 'చిరునామాలు',
    payments: 'చెల్లింపులు',
    
    // Product Detail
    productDetails: 'ఉత్పాదన వివరాలు',
    freshPure: 'తాజా & స్వచ్ఛమైన',
    dailyDelivery: 'రోజువారీ డెలివరీ',
    expiresIn: 'గడువు',
    days: 'రోజులు',
    orderType: 'ఆర్డర్ రకం',
    oneTime: 'ఒకసారి',
    subscribeAndSave: 'సబ్‌స్క్రైబ్ & సేవ్',
    deliveryFrequency: 'డెలివరీ ఫ్రీక్వెన్సీ',
    daily: 'రోజువారీ',
    weekly: 'వారానికి',
    monthly: 'నెలవారీ',
    selectDays: 'రోజులను ఎంచుకోండి',
    daysSelected: 'రోజులు ఎంచుకోబడ్డాయి',
    daySelected: 'రోజు ఎంచుకోబడింది',
    planComparison: 'ప్లాన్ పోలిక',
    perMonth: 'నెలకు',
    bestValue: 'అత్యుత్తమ విలువ',
    volume: 'వాల్యూమ్',
    quantity: 'పరిమాణం',
    priceSummary: 'ధర సారాంశం',
    per: 'ప్రతి',
    deliveries: 'డెలివరీలు',
    discount: 'తగ్గింపు',
    price: 'ధర',
    addToCart: 'కార్ట్‌కు జోడించు',
    
    // Common Messages
    accountCreated: 'ఖాతా సృష్టించబడింది!',
    welcomeToGovupalu: 'గోవుపాలులో స్వాగతం! మీరు 200 బోనస్ పాయింట్లు పొందారు.',
    continue: 'కొనసాగించు',
    addedToCart: 'కార్ట్‌కు జోడించబడింది!',
    productAddedToCart: 'ఉత్పాదనం మీ కార్ట్‌కు జోడించబడింది.',
    continueShopping: 'షాపింగ్ కొనసాగించు',
    viewCart: 'కార్ట్ చూడండి',
    
    // Days
    monday: 'సోమవారం',
    tuesday: 'మంగళవారం',
    wednesday: 'బుధవారం',
    thursday: 'గురువారం',
    friday: 'శుక్రవారం',
    saturday: 'శనివారం',
    sunday: 'ఆదివారం',
    mon: 'సోమ',
    tue: 'మంగళ',
    wed: 'బుధ',
    thu: 'గురు',
    fri: 'శుక్ర',
    sat: 'శని',
    sun: 'ఆది',
    
    // Categories
    all: 'అన్నీ',
    milk: 'పాలు',
    organic: 'ఆర్గానిక్',
    a2: 'A2',
    flavored: 'రుచిగల',
  }
};

interface AppContextType {
  language: 'en' | 'te';
  isDarkMode: boolean;
  setLanguage: (lang: 'en' | 'te') => void;
  setIsDarkMode: (dark: boolean) => void;
  t: (key: string) => string;
  colors: any;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

// Light theme colors
const lightColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  primary: '#2563EB',
  secondary: '#059669',
  accent: '#F59E0B',
  text: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  borderLight: '#F1F5F9',
  error: '#EF4444',
  success: '#059669',
  warning: '#F59E0B',
  info: '#2563EB',
  card: '#FFFFFF',
  input: '#F9FAFB',
  placeholder: '#9CA3AF',
};

// Dark theme colors
const darkColors = {
  background: '#0F172A',
  surface: '#1E293B',
  primary: '#3B82F6',
  secondary: '#10B981',
  accent: '#F59E0B',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  border: '#334155',
  borderLight: '#475569',
  error: '#F87171',
  success: '#10B981',
  warning: '#FBBF24',
  info: '#3B82F6',
  card: '#1E293B',
  input: '#334155',
  placeholder: '#64748B',
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [language, setLanguageState] = useState<'en' | 'te'>('en');
  const [isDarkMode, setIsDarkModeState] = useState(false);

  // Load saved preferences
  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem('app_language');
      const savedDarkMode = await AsyncStorage.getItem('app_dark_mode');
      
      if (savedLanguage) {
        setLanguageState(savedLanguage as 'en' | 'te');
      }
      if (savedDarkMode) {
        setIsDarkModeState(JSON.parse(savedDarkMode));
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const setLanguage = useCallback(async (lang: 'en' | 'te') => {
    try {
      setLanguageState(lang);
      await AsyncStorage.setItem('app_language', lang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  }, []);

  const setIsDarkMode = useCallback(async (dark: boolean) => {
    try {
      setIsDarkModeState(dark);
      await AsyncStorage.setItem('app_dark_mode', JSON.stringify(dark));
    } catch (error) {
      console.error('Error saving dark mode:', error);
    }
  }, []);

  const t = useMemo(() => (key: string): string => {
    return translations[language][key] || key;
  }, [language]);

  const colors = useMemo(() => isDarkMode ? darkColors : lightColors, [isDarkMode]);

  const value: AppContextType = useMemo(() => ({
    language,
    isDarkMode,
    setLanguage,
    setIsDarkMode,
    t,
    colors,
  }), [language, isDarkMode, setLanguage, setIsDarkMode, t, colors]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};