import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const DEAL = process.env.DEAL!;
  const deal = await ethers.getContractAt("EscrowDeal", DEAL);
  console.log("Cancel...");
  await (await deal.cancel()).wait();
  console.log("Canceled.");
}
main().catch((e)=>{console.error(e); process.exit(1);});

