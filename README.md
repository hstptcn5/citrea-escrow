# Citrea cBTC Escrow System

A complete on-chain escrow system for swapping cBTC with ERC20/ERC721/ERC1155 tokens on the Citrea blockchain. This system implements atomic dual-escrow with optimized data availability fees and security features.

## Features

- **On-chain only**: No off-chain dependencies
- **Multi-token support**: ERC20, ERC721, and ERC1155 tokens
- **Dual modes**: P2P (private) and OPEN (public) deals
- **Atomic swaps**: Secure exchange of assets
- **Optimized for Citrea**: Immutable storage, packed data, event-first design
- **Security**: ReentrancyGuard, CEI pattern, Vault separation
- **Timeout protection**: Cancel and refund mechanisms

## Architecture

### Core Contracts

1. **EscrowFactory**: Creates and manages escrow deals
2. **EscrowDeal**: Individual escrow contract for each deal
3. **Vault**: Centralized custody for cBTC payments
4. **Types**: Shared data structures and enums
5. **Errors**: Custom error definitions

### Deal Flow

1. **Create**: Seller creates a deal via Factory
2. **Deposit**: Seller deposits their asset into the deal
3. **Fund**: Buyer funds cBTC into the Vault
4. **Settle**: Atomic swap of assets (anyone can trigger)
5. **Timeout**: Cancel (seller) or Refund (buyer) if deadlines pass

## Project Structure

```
citrea-escrow/
├── contracts/
│   ├── lib/
│   │   ├── Types.sol          # Data structures
│   │   └── Errors.sol         # Custom errors
│   ├── test/
│   │   ├── MockERC20.sol      # Test ERC20
│   │   ├── MockERC721.sol     # Test ERC721
│   │   └── MockERC1155.sol    # Test ERC1155
│   ├── Vault.sol              # cBTC custody
│   ├── EscrowDeal.sol         # Individual deals
│   └── EscrowFactory.sol      # Deal factory
├── scripts/
│   ├── 00-deploy.ts           # Deploy factory
│   ├── 01-createDeal.ts       # Create new deal
│   ├── 02-depositSellerAsset.ts # Deposit seller asset
│   ├── 03-fund.ts             # Fund with cBTC
│   ├── 04-settle.ts           # Execute swap
│   ├── 05-cancel.ts           # Cancel deal
│   └── 06-refund.ts           # Refund buyer
├── test/
│   └── escrow.spec.ts         # Comprehensive tests
├── hardhat.config.ts          # Hardhat configuration
├── package.json               # Dependencies
├── tsconfig.json              # TypeScript config
└── env.example                # Environment variables
```

## Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp env.example .env

# Edit .env with your configuration
```

## Configuration

Edit `.env` file with your Citrea network settings:

```env
CITREA_RPC=https://your-citrea-rpc
CITREA_CHAIN_ID=5115
PRIVATE_KEY=0x... # Your deployer private key
FEE_COLLECTOR=0x... # Platform fee receiver
FEE_BPS_CAP=200 # Maximum fee in basis points (2%)
# Note: cBTC is native token, no contract address needed
```

## Usage

### Compile Contracts

```bash
npm run build
```

### Deploy Factory

```bash
npm run deploy
```

### Create a Deal

Set environment variables for your deal:

```env
SELLER=0x... # Seller address
BUYER=0x... # Buyer address (for P2P mode)
MODE=OPEN # P2P or OPEN
ASSET_KIND=ERC721 # ERC20, ERC721, or ERC1155
ASSET_TOKEN=0x... # Asset contract address
ASSET_ID_OR_AMOUNT=1 # Token ID or amount
PRICE_CBTC=1000000000000000 # Price in wei (0.001 cBTC)
FEE_BPS=50 # Fee in basis points (0.5%)
```

Then run:

```bash
npm run create
```

### Complete Deal Flow

```bash
# 1. Create deal
npm run create

# 2. Deposit seller asset (seller must approve first)
npm run deposit

# 3. Fund with cBTC (buyer must approve Vault first)
npm run fund

# 4. Settle the deal
npm run settle
```

### Timeout Scenarios

```bash
# Seller cancels if buyer doesn't fund by deadline
npm run cancel

# Buyer refunds if seller doesn't deposit by deadline
npm run refund
```

## Testing

```bash
# Run all tests
npm test

# Run specific test
npx hardhat test test/escrow.spec.ts
```

## Security Features

- **ReentrancyGuard**: Prevents reentrancy attacks
- **CEI Pattern**: Checks-Effects-Interactions
- **Vault Separation**: Centralized custody reduces attack surface
- **Immutable Storage**: Reduces data availability costs
- **Packed Storage**: Optimizes gas usage
- **Event-First Design**: Reduces storage writes

## Gas Optimization

- **Immutable variables**: Set once in constructor
- **Packed storage**: Multiple flags in single uint8
- **Event indexing**: Query history via events
- **Minimal storage**: Only essential state changes

## Network Configuration

The system is configured for Citrea testnet:

- **Chain ID**: 13371
- **Native Token**: cBTC (wrapped BTC)
- **RPC**: Configure in `.env`

## Development

### Adding New Features

1. Extend `Types.sol` for new data structures
2. Add errors to `Errors.sol`
3. Implement logic in contracts
4. Add tests in `test/`
5. Create scripts in `scripts/`

### Best Practices

- Use immutable for configuration
- Pack related data in storage
- Emit events for indexing
- Follow CEI pattern
- Test all edge cases

## License

MIT License - see LICENSE file for details.

## UI Development

A Next.js UI is included in the `ui/` directory for easy interaction with the escrow system.

### Setup UI

```bash
cd ui
npm install
cp env.local.example .env.local
# Edit .env.local with your configuration
```

### Run UI

```bash
npm run dev
# Open http://localhost:3000
```

### UI Features

- **Deal Creation**: Create new escrow deals
- **Asset Management**: Deposit and manage assets
- **Deal Interaction**: Fund, settle, cancel, refund
- **Real-time Status**: View deal state and deadlines
- **Wallet Integration**: Connect with wagmi/viem

## Support

- [Citrea Documentation](https://docs.citrea.xyz/)
- [Discord Community](https://discord.gg/citrea)
- [Twitter](https://x.com/citrea_xyz)
