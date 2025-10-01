import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Minting tokens with account:", deployer.address);

  // Addresses from previous deployment
  const NFT_ADDRESS = "0xFFCc01eBBf5B07fbA472AFdeadc5e93A0E44da83";
  const ERC20_ADDRESS = "0x660803544a557db92D59b9Af64fB08879F3C080E";

  try {
    // Mint NFT
    console.log("\n🎨 Minting NFT #1...");
    const nft = await ethers.getContractAt("contracts/test/MockERC721.sol:MockERC721", NFT_ADDRESS);
    const mintNftTx = await nft.mint(deployer.address, 1);
    console.log("Transaction sent:", mintNftTx.hash);
    console.log("Waiting for confirmation...");
    await mintNftTx.wait();
    console.log("✅ Minted NFT #1");
  } catch (error: any) {
    console.log("⚠️ NFT mint error (might already be minted):", error.message);
  }

  try {
    // Mint ERC20
    console.log("\n💵 Minting 1000 tokens...");
    const token = await ethers.getContractAt("contracts/test/MockERC20.sol:MockERC20", ERC20_ADDRESS);
    const mintTokenTx = await token.mint(deployer.address, ethers.parseEther("1000"));
    console.log("Transaction sent:", mintTokenTx.hash);
    console.log("Waiting for confirmation...");
    await mintTokenTx.wait();
    console.log("✅ Minted 1000 tokens");
  } catch (error: any) {
    console.log("⚠️ Token mint error:", error.message);
  }

  console.log("\n" + "=".repeat(60));
  console.log("📝 USE THESE FOR CREATING DEAL:");
  console.log("=".repeat(60));
  console.log(`
Seller: ${deployer.address}
Asset Kind: ERC721
Asset Token: ${NFT_ADDRESS}
Token ID: 1
Price (wei): 100000000000000 (0.0001 cBTC)
Fee (bps): 50
  `);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
