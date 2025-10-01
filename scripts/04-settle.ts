import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const DEAL = process.env.DEAL!;
  const deal = await ethers.getContractAt("EscrowDeal", DEAL);
  console.log("Settling...");
  await (await deal.settle()).wait();
  console.log("Settled.");
}
main().catch((e)=>{console.error(e); process.exit(1);});

