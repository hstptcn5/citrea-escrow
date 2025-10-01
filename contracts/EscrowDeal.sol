// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import { IERC721Receiver } from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import { IERC1155Receiver } from "@openzeppelin/contracts/token/ERC1155/IERC1155Receiver.sol";
import { IERC721 } from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import { IERC1155 } from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "./lib/Types.sol";
import "./lib/Errors.sol";

interface IVault {
    function pullFromBuyer(address token, address buyer, uint256 amount) external;
    function payout(address token, address to, uint256 amount) external;
}

contract EscrowDeal is ReentrancyGuard, IERC721Receiver, IERC1155Receiver {
    // -------- Immutable (save DA/state writes) --------
    address public immutable factory;
    IVault  public immutable vault;
    address public immutable feeCollector;
    address public immutable cbtc;
    DealMode public immutable mode;
    address public immutable seller;
    address public immutable arbiter; // reserved
    uint64  public immutable priceCbtc;
    uint16  public immutable feeBps;
    uint32  public immutable fundDeadline;
    uint32  public immutable settleDeadline;

    SideAsset public sellerAsset;

    // -------- Storage (packed via small types) --------
    address public buyer;
    // stateFlags: [0..2] DealState, [3]=sellerDeposited, [4]=buyerFunded
    uint8   private stateFlags;

    // -------- Events --------
    event SellerDeposited();
    event BuyerFunded(address indexed buyer);
    event Settled(address indexed seller, address indexed buyer, uint256 gross, uint256 fee);
    event Refunded(address indexed buyer, uint256 amount);
    event Canceled();

    constructor(CreateParams memory p) {
        if (p.seller == address(0) || p.vault == address(0) || p.feeCollector == address(0)) {
            revert ZeroAddress();
        }
        // cBTC can be address(0) for native token
        if (p.settleDeadline <= p.fundDeadline) revert InvalidParam();

        factory = msg.sender;
        vault = IVault(p.vault);
        feeCollector = p.feeCollector;
        cbtc = p.cbtc;
        mode = p.mode;
        seller = p.seller;
        if (p.mode == DealMode.P2P) buyer = p.buyerIfP2P;
        priceCbtc = p.priceCbtc;
        feeBps = p.feeBps;
        fundDeadline = p.fundDeadline;
        settleDeadline = p.settleDeadline;
        arbiter = p.arbiter;
        sellerAsset = p.sellerAsset;
        stateFlags = uint8(DealState.Created);
    }

    // ---------- internal helpers ----------
    function _state() internal view returns (DealState) { return DealState(uint8(stateFlags & 0x07)); }
    function _setState(DealState s) internal { stateFlags = uint8((stateFlags & ~uint8(0x07)) | uint8(s)); }
    function sellerDeposited() public view returns (bool){ return (stateFlags & 0x08) != 0; }
    function buyerFunded()    public view returns (bool){ return (stateFlags & 0x10) != 0; }
    function isReady() public view returns (bool){ return sellerDeposited() && buyerFunded(); }

    // ---------- Seller deposit on-chain asset ----------
    function depositSellerAsset() external nonReentrant {
        if (msg.sender != seller) revert NotSeller();
        if (sellerDeposited()) revert AlreadyDeposited();

        if (sellerAsset.kind == AssetKind.ERC20) {
            IERC20(sellerAsset.token).transferFrom(msg.sender, address(this), sellerAsset.idOrAmount);
        } else if (sellerAsset.kind == AssetKind.ERC721) {
            IERC721(sellerAsset.token).safeTransferFrom(msg.sender, address(this), sellerAsset.idOrAmount);
        } else {
            IERC1155(sellerAsset.token).safeTransferFrom(msg.sender, address(this), sellerAsset.idOrAmount, sellerAsset.amount1155, "");
        }

        stateFlags |= 0x08; // sellerDeposited
        if (_state()==DealState.Created && buyerFunded()) _setState(DealState.Ready);
        else _setState(DealState.SellerDeposited);

        emit SellerDeposited();
    }

    // ---------- Buyer funds cBTC ----------
    function fund() external payable nonReentrant {
        if (block.timestamp > fundDeadline) revert FundWindowExpired();

        if (mode == DealMode.P2P) {
            if (msg.sender != buyer) revert NotBuyer();
        } else {
            // OPEN
            if (buyer == address(0)) buyer = msg.sender;
            else if (msg.sender != buyer) revert BuyerAlreadySet();
        }

        if (buyerFunded()) revert AlreadyFunded();
        if (msg.value != priceCbtc) revert InvalidParam();
        
        // Native cBTC stays in this contract (no need to transfer to Vault)

        stateFlags |= 0x10; // buyerFunded
        if (_state()==DealState.Created && sellerDeposited()) _setState(DealState.Ready);
        else _setState(DealState.BuyerFunded);

        emit BuyerFunded(buyer);
    }

    // ---------- Atomic settle (swap) ----------
    function settle() external nonReentrant {
        if (block.timestamp > settleDeadline) revert SettleWindowExpired();
        if (!isReady()) revert NotReady();
        if (_state()==DealState.Settled) revert NotReady(); // already settled

        uint256 fee = (uint256(priceCbtc) * feeBps) / 10000;
        uint256 toSeller = uint256(priceCbtc) - fee;

        // pay cBTC to seller (+ fee)
        (bool success1, ) = seller.call{value: toSeller}("");
        if (!success1) revert InvalidParam();
        if (fee > 0) {
            (bool success2, ) = feeCollector.call{value: fee}("");
            if (!success2) revert InvalidParam();
        }

        // deliver asset to buyer
        if (sellerAsset.kind == AssetKind.ERC20) {
            IERC20(sellerAsset.token).transfer(buyer, sellerAsset.idOrAmount);
        } else if (sellerAsset.kind == AssetKind.ERC721) {
            IERC721(sellerAsset.token).safeTransferFrom(address(this), buyer, sellerAsset.idOrAmount);
        } else {
            IERC1155(sellerAsset.token).safeTransferFrom(address(this), buyer, sellerAsset.idOrAmount, sellerAsset.amount1155, "");
        }

        _setState(DealState.Settled);
        emit Settled(seller, buyer, priceCbtc, fee);
    }

    // ---------- Timeouts ----------
    function cancel() external nonReentrant {
        // seller can cancel if buyer didn't fund by fundDeadline
        if (!(msg.sender == seller)) revert NotSeller();
        if (buyerFunded() || block.timestamp <= fundDeadline) revert NotCancelable();
        _reclaimSellerAsset();
        _setState(DealState.Canceled);
        emit Canceled();
    }

    function refund() external nonReentrant {
        // buyer can refund if funded but seller never deposited by settleDeadline
        if (!(msg.sender == buyer)) revert NotBuyer();
        if (!(buyerFunded() && !sellerDeposited() && block.timestamp > settleDeadline)) revert NotRefundable();
        // return cBTC to buyer
        (bool success, ) = buyer.call{value: priceCbtc}("");
        if (!success) revert InvalidParam();
        _setState(DealState.Refunded);
        emit Refunded(buyer, priceCbtc);
    }

    function _reclaimSellerAsset() internal {
        if (!sellerDeposited()) return;
        if (sellerAsset.kind == AssetKind.ERC20) {
            IERC20(sellerAsset.token).transfer(seller, sellerAsset.idOrAmount);
        } else if (sellerAsset.kind == AssetKind.ERC721) {
            IERC721(sellerAsset.token).safeTransferFrom(address(this), seller, sellerAsset.idOrAmount);
        } else {
            IERC1155(sellerAsset.token).safeTransferFrom(address(this), seller, sellerAsset.idOrAmount, sellerAsset.amount1155, "");
        }
    }

    // ---------- ERC721/1155 receiver ----------
    function onERC721Received(address,address,uint256,bytes calldata) external pure override returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }
    function onERC1155Received(address,address,uint256,uint256,bytes calldata) external pure override returns (bytes4) {
        return IERC1155Receiver.onERC1155Received.selector;
    }
    function onERC1155BatchReceived(address,address,uint256[] calldata,uint256[] calldata,bytes calldata) external pure override returns (bytes4) {
        return IERC1155Receiver.onERC1155BatchReceived.selector;
    }
    function supportsInterface(bytes4 iid) external pure override returns (bool) {
        return iid == type(IERC1155Receiver).interfaceId;
    }
}
