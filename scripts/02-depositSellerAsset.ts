import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const DEAL = process.env.DEAL!;
  const deal = await ethers.getContractAt("EscrowDeal", DEAL);
  // approve trước tuỳ theo asset
  console.log("Depositing seller asset...");
  const tx = await deal.depositSellerAsset();
  await tx.wait();
  console.log("Done");
}
main().catch((e)=>{console.error(e); process.exit(1);});

