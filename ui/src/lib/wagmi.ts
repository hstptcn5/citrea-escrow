import { createConfig, http } from "wagmi";
import { createStorage, cookieStorage } from "wagmi";
import { Chain } from "viem";

export const citreaChain: Chain = {
  id: Number(process.env.NEXT_PUBLIC_CHAIN_ID || "5115"),
  name: "Citrea Testnet",
  nativeCurrency: { name: "cBTC", symbol: "cBTC", decimals: 18 },
  rpcUrls: { default: { http: [process.env.NEXT_PUBLIC_RPC!] } }
};

export const config = createConfig({
  chains: [citreaChain],
  transports: { [citreaChain.id]: http() },
  storage: createStorage({ storage: cookieStorage }),
});
