# Citrea cBTC Escrow UI

Modern Web3 interface for the cBTC Escrow system on Citrea.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp env.local.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_RPC=https://rpc.testnet.citrea.xyz
NEXT_PUBLIC_CHAIN_ID=5115
NEXT_PUBLIC_FACTORY=0x7A4CD7653B995B40F340fcA54E6580848a75b96e
```

### 3. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📝 Features

- **Connect Wallet**: MetaMask, WalletConnect
- **Create Deal**: Easy form to create P2P or OPEN deals
- **Interact**: Deposit, fund, settle, cancel, refund
- **Real-time Status**: Live deal state tracking

## 🔧 Usage

### Create a Deal
1. Connect your wallet
2. Fill in deal parameters
3. Click "Create"
4. Approve transaction in wallet

### Interact with Deal
1. Paste deal address
2. Use action buttons to interact
3. Follow wallet prompts

## 🌐 Network Configuration

Add Citrea Testnet to MetaMask:
- **Network Name**: Citrea Testnet
- **RPC URL**: https://rpc.testnet.citrea.xyz
- **Chain ID**: 5115
- **Currency**: cBTC

## 🎨 Tech Stack

- Next.js 14
- React 18
- Wagmi v2
- Viem v2
- TailwindCSS
- TypeScript

## 📚 Resources

- [Citrea Docs](https://docs.citrea.xyz/)
- [Faucet](https://citrea.xyz/faucet)
- [Explorer](https://explorer.testnet.citrea.xyz)
