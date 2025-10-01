// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { IERC20, SafeERC20 } from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./lib/Errors.sol";

contract Vault {
    using SafeERC20 for IERC20;

    address public immutable factory;
    mapping(address => bool) public isDeal;

    event DealRegistered(address indexed deal);
    event Pulled(address indexed token, address indexed buyer, uint256 amount);
    event Paid(address indexed token, address indexed to, uint256 amount);

    constructor(address _factory) {
        if (_factory == address(0)) revert ZeroAddress();
        factory = _factory;
    }

    modifier onlyDeal() {
        if (!isDeal[msg.sender]) revert NotDeal();
        _;
    }

    function registerDeal(address deal) external {
        if (msg.sender != factory) revert NotFactory();
        isDeal[deal] = true;
        emit DealRegistered(deal);
    }

    function pullFromBuyer(address token, address buyer, uint256 amount) external onlyDeal {
        // For native cBTC, this function is not used
        // Native transfers are handled directly in EscrowDeal
        revert InvalidParam();
    }

    function payout(address token, address to, uint256 amount) external onlyDeal {
        // For native cBTC, this function is not used  
        // Native transfers are handled directly in EscrowDeal
        revert InvalidParam();
    }

    // Receive native cBTC
    receive() external payable {
        // Accept native cBTC transfers
    }
}
