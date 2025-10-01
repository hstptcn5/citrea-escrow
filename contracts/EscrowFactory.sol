// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./lib/Types.sol";
import "./lib/Errors.sol";
import "./EscrowDeal.sol";
import "./Vault.sol";

contract EscrowFactory {
    address public immutable feeCollector;
    uint16  public immutable feeBpsCap;     // e.g., 200 = 2%
    Vault   public immutable vault;

    uint64 public nextId;
    mapping(uint64 => address) public deals;

    event DealCreated(
        uint64 indexed id,
        address indexed deal,
        address indexed seller,
        address buyer,
        DealMode mode,
        uint64 priceCbtc,
        AssetKind assetKind,
        address assetToken
    );

    constructor(address _feeCollector, uint16 _feeBpsCap) {
        if (_feeCollector == address(0)) revert ZeroAddress();
        feeCollector = _feeCollector;
        feeBpsCap = _feeBpsCap;
        vault = new Vault(address(this));
    }

    function createDeal(CreateParams memory p) external returns (address deal) {
        // normalize fixed fields to factory config
        if (p.feeCollector == address(0)) p.feeCollector = feeCollector;
        p.vault = address(vault);

        if (p.seller == address(0)) revert ZeroAddress();
        if (p.sellerAsset.token == address(0)) revert ZeroAddress();
        if (p.feeBps > feeBpsCap) revert FeeTooHigh();
        if (p.settleDeadline <= p.fundDeadline) revert InvalidParam();
        if (p.mode == DealMode.P2P && p.buyerIfP2P == address(0)) revert InvalidParam();

        // define absolute times if user passed relative; (assume user passed absolute for simplicity)

        // deploy deal
        EscrowDeal d = new EscrowDeal(p);
        deal = address(d);

        // register in vault
        vault.registerDeal(deal);

        uint64 id = ++nextId;
        deals[id] = deal;

        emit DealCreated(
            id,
            deal,
            p.seller,
            p.mode == DealMode.P2P ? p.buyerIfP2P : address(0),
            p.mode,
            p.priceCbtc,
            p.sellerAsset.kind,
            p.sellerAsset.token
        );
    }
}
