// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

enum DealMode { P2P, OPEN }
enum DealState { Created, SellerDeposited, BuyerFunded, Ready, Settled, Refunded, Canceled }
enum AssetKind { ERC20, ERC721, ERC1155 }

struct SideAsset {
    AssetKind kind;
    address token;
    uint256 idOrAmount;   // ERC20 amount (18d), ERC721 tokenId, ERC1155 id
    uint256 amount1155;   // only for ERC1155
}

struct CreateParams {
    DealMode mode;
    address seller;
    address buyerIfP2P;     // ignored if OPEN
    address cbtc;           // cBTC token address
    address feeCollector;   // platform fee receiver
    address vault;          // Vault address
    SideAsset sellerAsset;  // on-chain asset seller will deposit
    uint64  priceCbtc;      // 18 decimals, fits most cases
    uint16  feeBps;         // <= feeBpsCap
    uint32  fundDeadline;   // unix seconds (block.timestamp based)
    uint32  settleDeadline; // unix seconds
    address arbiter;        // optional (not used in MVP)
}

