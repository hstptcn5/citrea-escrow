import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const feeCollector = process.env.FEE_COLLECTOR!;
  const feeBpsCap = Number(process.env.FEE_BPS_CAP || "200");

  console.log("Deploying EscrowFactory...");
  console.log("Fee Collector:", feeCollector);
  console.log("Fee BPS Cap:", feeBpsCap);

  const Factory = await ethers.getContractFactory("EscrowFactory");
  const factory = await Factory.deploy(feeCollector, feeBpsCap);
  
  console.log("Waiting for deployment...");
  await factory.waitForDeployment();

  const addr = await factory.getAddress();
  const vault = await factory.vault();

  console.log("✅ Deployment successful!");
  console.log("EscrowFactory:", addr);
  console.log("Vault:", vault);
  console.log("\n📝 Save these addresses to your .env file:");
  console.log(`FACTORY=${addr}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
