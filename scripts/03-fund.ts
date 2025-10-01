import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const DEAL = process.env.DEAL!;
  const deal = await ethers.getContractAt("EscrowDeal", DEAL);

  const price: bigint = await deal.priceCbtc();
  console.log("Funding deal with native cBTC:", price.toString(), "wei");

  console.log("Funding deal...");
  await (await deal.fund({ value: price })).wait();
  console.log("Funded.");
}
main().catch((e)=>{console.error(e); process.exit(1);});
