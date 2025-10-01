import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying test tokens with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "cBTC");

  // Deploy MockERC721
  console.log("\n📦 Deploying MockERC721...");
  const ERC721 = await ethers.getContractFactory("contracts/test/MockERC721.sol:MockERC721");
  const nft = await ERC721.deploy("Test NFT", "TNFT");
  await nft.waitForDeployment();
  const nftAddress = await nft.getAddress();
  console.log("✅ MockERC721 deployed to:", nftAddress);

  // Mint NFT #1 to deployer
  console.log("🎨 Minting NFT #1 to deployer...");
  const mintTx = await nft.mint(deployer.address, 1);
  await mintTx.wait();
  console.log("✅ Minted NFT #1");

  // Deploy MockERC20
  console.log("\n💰 Deploying MockERC20...");
  const ERC20 = await ethers.getContractFactory("contracts/test/MockERC20.sol:MockERC20");
  const token = await ERC20.deploy("Test Token", "TTKN", 18);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("✅ MockERC20 deployed to:", tokenAddress);

  // Mint 1000 tokens to deployer
  console.log("💵 Minting 1000 tokens to deployer...");
  const mintTokenTx = await token.mint(deployer.address, ethers.parseEther("1000"));
  await mintTokenTx.wait();
  console.log("✅ Minted 1000 tokens");

  // Deploy MockERC1155
  console.log("\n🎴 Deploying MockERC1155...");
  const ERC1155 = await ethers.getContractFactory("contracts/test/MockERC1155.sol:MockERC1155");
  const multi = await ERC1155.deploy();
  await multi.waitForDeployment();
  const multiAddress = await multi.getAddress();
  console.log("✅ MockERC1155 deployed to:", multiAddress);

  // Mint ERC1155 tokens
  console.log("🎯 Minting ERC1155 tokens (ID: 1, Amount: 100)...");
  const mint1155Tx = await multi.mint(deployer.address, 1, 100);
  await mint1155Tx.wait();
  console.log("✅ Minted ERC1155 tokens");

  console.log("\n" + "=".repeat(60));
  console.log("📝 SAVE THESE ADDRESSES TO YOUR .env FILE:");
  console.log("=".repeat(60));
  console.log(`
# Test Tokens
ERC721_ADDRESS=${nftAddress}
ERC20_ADDRESS=${tokenAddress}
ERC1155_ADDRESS=${multiAddress}

# For creating deals:
# ERC721 Deal:
ASSET_KIND=ERC721
ASSET_TOKEN=${nftAddress}
ASSET_ID_OR_AMOUNT=1
ASSET_AMOUNT1155=0

# OR ERC20 Deal:
# ASSET_KIND=ERC20
# ASSET_TOKEN=${tokenAddress}
# ASSET_ID_OR_AMOUNT=${ethers.parseEther("10")}  # 10 tokens
# ASSET_AMOUNT1155=0

# OR ERC1155 Deal:
# ASSET_KIND=ERC1155
# ASSET_TOKEN=${multiAddress}
# ASSET_ID_OR_AMOUNT=1  # token ID
# ASSET_AMOUNT1155=10   # amount
  `);
  
  console.log("\n✅ All test tokens deployed successfully!");
  console.log(`\n🔗 View on Explorer:`);
  console.log(`NFT: https://explorer.testnet.citrea.xyz/address/${nftAddress}`);
  console.log(`ERC20: https://explorer.testnet.citrea.xyz/address/${tokenAddress}`);
  console.log(`ERC1155: https://explorer.testnet.citrea.xyz/address/${multiAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
