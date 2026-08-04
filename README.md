# Suzhi Pay v1.0.0-beta

Welcome to the **Suzhi Pay** ecosystem wallet. This repository contains the complete frontend Flutter application and backend Node.js API that powers the Suzhi Ecosystem's financial engine.

## Overview

Suzhi Pay is a fast, highly secure internal wallet designed to seamlessly abstract blockchain technology (Sui) from the end user. It features a robust Payment Intent architecture, Role-Based Access Control (RBAC), biometric security, and offline support.

## Architecture

### Backend (Node.js/Express)

Located in `backend/src/`.

- **Payment Intents:** 2-step execution model preventing duplicate payments.
- **RBAC Security:** Custom middleware controlling access to Merchant features.
- **Logging & Monitoring:** Global interceptors generating UUIDs (`X-Request-ID`) and masking sensitive secrets (OTPs, PINs) before logging to `production.log`.

### Frontend (Flutter)

Located in `suzhi_pay_app/lib/`.

- **State Management:** Riverpod (FutureProviders)
- **Networking:** Dio (configured with Offline Interceptors and theoretical Certificate Pinning)
- **UI:** Custom Deep Indigo design system, Shimmer loaders, and Haptic micro-interactions.

## Setup Instructions

### 1. Environment Variables

You must create a `.env` file in the `backend/` directory containing:

```
PORT=3000
JWT_SECRET=your_super_secret_key
SUI_RPC_URL=https://fullnode.mainnet.sui.io:443
TREASURY_GAS_KEY=0x...
```

### 2. Backend Setup

```bash
cd backend
npm install
npm run start
```

### 3. Flutter Setup

```bash
cd suzhi_pay_app
flutter pub get
flutter run
```

## Security Posture

- **Never commit `.env` or Keystores.**
- **Biometrics:** Enable FaceID/TouchID via the Profile tab.
- **Offline Mode:** Payments are strictly disabled if the client loses connection to the backend.

## Roadmap

- `v1.0.0-beta`: Current release (Consumer Core).
- `v2.0`: Merchant Ecosystem (Dashboards, Dynamic QRs).
- `v3.0`: Ecosystem Expansion (Marketplace, Transport).
