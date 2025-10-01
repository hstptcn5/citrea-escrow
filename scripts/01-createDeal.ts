import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

function parseMode(s?: string){ return s==="P2P" ? 0 : 1; }

async function main() {
  const factoryAddr = (await (await ethers.getSigners())[0].getAddress()); // NOT factory; we need deployed address
  // better: pass as arg or store after 00-deploy
  const FACTORY = process.env.FACTORY!; // set this env after deploy
  const factory = await ethers.getContractAt("EscrowFactory", FACTORY);

  const now = (await ethers.provider.getBlock("latest"))!.timestamp;

  const params = {
    mode: parseMode(process.env.MODE),
    seller: process.env.SELLER!,
    buyerIfP2P: process.env.MODE==="P2P" ? process.env.BUYER! : ethers.ZeroAddress,
    cbtc: ethers.ZeroAddress, // Native cBTC, no contract address needed
    feeCollector: process.env.FEE_COLLECTOR!,
    vault: ethers.ZeroAddress,
    sellerAsset: {
      kind: ["ERC20","ERC721","ERC1155"].indexOf(process.env.ASSET_KIND!) as any,
      token: process.env.ASSET_TOKEN!,
      idOrAmount: BigInt(process.env.ASSET_ID_OR_AMOUNT!),
      amount1155: BigInt(process.env.ASSET_AMOUNT1155 || "0")
    },
    priceCbtc: BigInt(process.env.PRICE_CBTC!),
    feeBps: Number(process.env.FEE_BPS || "0"),
    fundDeadline: BigInt(now + Number(process.env.FUND_DEADLINE_SECS || "3600")),
    settleDeadline: BigInt(now + Number(process.env.SETTLE_DEADLINE_SECS || "7200")),
    arbiter: ethers.ZeroAddress
  };

  const tx = await factory.createDeal(params);
  const rc = await tx.wait();
  const ev = rc!.logs.find((l:any)=> l.fragment?.name==="DealCreated");
  console.log("Deal:", ev?.args?.deal, "Id:", ev?.args?.id);
}
main().catch((e)=>{console.error(e); process.exit(1);});
