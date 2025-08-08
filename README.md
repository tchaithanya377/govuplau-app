# Govupalu Milk Delivery App

A modern, user-friendly mobile application for fresh cow milk delivery services built with React Native and Expo. This app connects customers with local dairy farms to provide fresh cow milk delivery right to their doorstep.

## Features

### Core Functionality
- **User Authentication**: Sign up and login with email/phone or Google Sign-In
- **Product Catalog**: Browse fresh cow milk varieties (fresh, organic, A2, flavored)
- **Delivery Scheduling**: One-time orders or subscription-based deliveries
- **Order Management**: Track orders with real-time status updates
- **Rewards System**: Earn points and redeem rewards
- **Referral Program**: Invite friends and earn points
- **Multi-language Support**: English and Telugu language options

### User Experience
- **Clean Interface**: Modern, intuitive design with smooth animations
- **Quick Orders**: Fast cow milk reordering from home screen
- **Address Management**: Multiple delivery addresses
- **Payment Options**: UPI, cards, wallet, and COD
- **Real-time Tracking**: Live delivery status updates
- **Customer Support**: Integrated WhatsApp support

## Tech Stack

### Frontend
- **React Native**: Cross-platform mobile development
- **Expo**: Development platform and build tools
- **TypeScript**: Type-safe JavaScript
- **Expo Router**: File-based routing system
- **Lucide React Native**: Icon library
- **React Native Reanimated**: Smooth animations

### Backend (Recommended)
- **Firebase**: Authentication, database, and hosting
- **Firestore**: Real-time database
- **Cloud Functions**: Serverless backend logic
- **Firebase Storage**: Image and file storage
- **Push Notifications**: FCM for delivery updates

## Project Structure

```
app/
├── (tabs)/
│   ├── _layout.tsx          # Tab navigation layout
│   ├── index.tsx            # Home screen
│   ├── catalog.tsx          # Product catalog
│   ├── orders.tsx           # Order management
│   ├── rewards.tsx          # Rewards and referrals
│   └── profile.tsx          # User profile
├── _layout.tsx              # Root layout
└── +not-found.tsx           # 404 page

components/
├── ScheduleModal.tsx        # Delivery scheduling modal
└── ProductCard.tsx          # Reusable product card

hooks/
└── useFrameworkReady.ts     # Framework initialization hook
```

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator or Android Emulator

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/govupalu-milk-delivery.git
cd govupalu-milk-delivery
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Run on your device:
- Install Expo Go app on your mobile device
- Scan the QR code displayed in the terminal
- Or use iOS Simulator/Android Emulator

### Environment Setup

1. Copy the example environment file:
```bash
cp env.example .env
```

2. Update the `.env` file with your configuration:

```env
# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef123456

# Google Sign-In Configuration (Optional)
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_web_client_id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your_ios_client_id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your_android_client_id.apps.googleusercontent.com
```

### Google Sign-In Setup (Optional)

To enable Google Sign-In functionality, follow the detailed setup guide in [GOOGLE_SIGNIN_SETUP.md](./GOOGLE_SIGNIN_SETUP.md).

## Key Features Implementation

### 1. Home Screen
- Greeting and address selection
- Upcoming delivery notifications
- Quick order buttons for popular items
- Delivery tracking banner
- Rewards points display

### 2. Product Catalog
- Search and filter functionality
- Category-based filtering
- Product cards with images, ratings, and descriptions
- Add to cart functionality
- Quantity controls

### 3. Order Management
- Ongoing and completed orders
- Real-time status tracking
- Order details and history
- Reorder functionality
- Delivery person contact information

### 4. Rewards System
- Points balance display
- Reward redemption catalog
- Referral code generation and sharing
- Achievement tracking
- Points history

### 5. User Profile
- Personal information management
- Multiple delivery addresses
- Payment methods
- Notification preferences
- Language settings
- Customer support access

## Development Guidelines

### Code Structure
- Use TypeScript for type safety
- Follow React Native best practices
- Implement proper error handling
- Use consistent naming conventions
- Add proper component documentation

### UI/UX Guidelines
- Maintain consistent color scheme
- Use appropriate font sizes and weights
- Implement smooth animations
- Ensure responsive design
- Add loading states and error handling

### Performance Optimization
- Optimize images for mobile devices
- Use lazy loading for large lists
- Implement proper caching strategies
- Monitor app performance metrics

## Building for Production

### Android
```bash
expo build:android
```

### iOS
```bash
expo build:ios
```

### Over-the-Air Updates
Configure CodePush for seamless updates:
```bash
expo install expo-updates
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Email: support@govupalu.com
- WhatsApp: +91 9876543210
- GitHub Issues: [Create an issue](https://github.com/yourusername/govupalu-milk-delivery/issues)

## Roadmap

- [ ] Firebase integration
- [ ] Push notifications
- [ ] Payment gateway integration
- [ ] Advanced scheduling features
- [ ] Dark mode support
- [ ] Offline capability
- [ ] Admin dashboard
- [ ] Analytics integration