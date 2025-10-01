// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

contract MockERC721 is ERC721 {
    uint256 public _nextId = 1;
    constructor(string memory n, string memory s) ERC721(n, s) {}
    function mint(address to, uint256 id) external { _mint(to, id); }
    function safeMint(address to) external { _mint(to, _nextId++); }
}

