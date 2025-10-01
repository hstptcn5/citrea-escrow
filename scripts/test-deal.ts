import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  console.log("🔍 Checking environment variables...");
  
  // Check required variables
  const requiredVars = [
    'FACTORY',
    'SELLER', 
    'ASSET_KIND',
    'ASSET_TOKEN',
    'ASSET_ID_OR_AMOUNT',
    'PRICE_CBTC'
  ];
  
  for (const varName of requiredVars) {
    const value = process.env[varName];
    console.log(`${varName}: ${value}`);
    
    if (!value || value.includes('...') || value.includes('0xYour') || value.includes('0xSeller')) {
      console.error(`❌ ${varName} is not set or contains placeholder value!`);
      console.error(`Please update your .env file with real values.`);
      process.exit(1);
    }
  }
  
  console.log("✅ All environment variables look good!");
  
  // Test connection
  const FACTORY = process.env.FACTORY!;
  console.log(`\n🔗 Connecting to factory: ${FACTORY}`);
  
  try {
    const factory = await ethers.getContractAt("EscrowFactory", FACTORY);
    const vault = await factory.vault();
    console.log(`✅ Factory connection successful!`);
    console.log(`Vault address: ${vault}`);
  } catch (error) {
    console.error(`❌ Failed to connect to factory:`, error);
    process.exit(1);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

