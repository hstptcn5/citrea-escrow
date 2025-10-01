// ABI definitions - using parseAbi for proper format
import { parseAbi } from 'viem';

export const ABI_FACTORY = parseAbi([
  "function createDeal((uint8,address,address,address,address,address,(uint8,address,uint256,uint256),uint64,uint16,uint32,uint32,address)) external returns (address)",
  "function vault() external view returns (address)",
  "function deals(uint64) external view returns (address)",
  "function nextId() external view returns (uint64)",
  "event DealCreated(uint64 indexed id, address indexed deal, address indexed seller, address buyer, uint8 mode, uint64 priceCbtc, uint8 assetKind, address assetToken)"
]);

export const ABI_DEAL = parseAbi([
  "function depositSellerAsset() external",
  "function fund() external payable", 
  "function settle() external",
  "function cancel() external",
  "function refund() external",
  "function seller() external view returns (address)",
  "function buyer() external view returns (address)",
  "function priceCbtc() external view returns (uint64)",
  "function sellerDeposited() external view returns (bool)",
  "function buyerFunded() external view returns (bool)",
  "function mode() external view returns (uint8)",
  "function sellerAsset() external view returns (uint8 kind, address token, uint256 idOrAmount, uint256 amount1155)"
]);

export const ABI_ERC20 = parseAbi([
  "function approve(address,uint256) external returns (bool)",
  "function balanceOf(address) external view returns (uint256)"
]);

export const ABI_ERC721 = parseAbi([
  "function approve(address,uint256) external",
  "function ownerOf(uint256) external view returns (address)"
]);

export const FACTORY_ADDRESS = process.env.NEXT_PUBLIC_FACTORY!;
// cBTC is native token, no contract address needed
