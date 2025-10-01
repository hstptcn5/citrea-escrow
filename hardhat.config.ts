import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";
dotenv.config();

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 5000 },
      viaIR: false
    }
  },
  networks: {
    citrea: {
      url: process.env.CITREA_RPC as string,
      chainId: Number(process.env.CITREA_CHAIN_ID || "5115"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    }
  }
};

export default config;
