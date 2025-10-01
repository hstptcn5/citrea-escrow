export const CITREA_CHAIN_ID = 5115;
export const CITREA_CHAIN_ID_HEX = '0x13FB'; // 5115 in hex

export const citreaNetworkConfig = {
  chainId: CITREA_CHAIN_ID_HEX,
  chainName: 'Citrea Testnet',
  nativeCurrency: {
    name: 'cBTC',
    symbol: 'cBTC',
    decimals: 18
  },
  rpcUrls: ['https://rpc.testnet.citrea.xyz'],
  blockExplorerUrls: ['https://explorer.testnet.citrea.xyz']
};

export async function addCitreaNetwork() {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('MetaMask not installed');
  }

  try {
    // Try to switch to Citrea network
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: CITREA_CHAIN_ID_HEX }],
    });
    return true;
  } catch (switchError: any) {
    // Network not added yet, add it
    if (switchError.code === 4902) {
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [citreaNetworkConfig],
        });
        return true;
      } catch (addError) {
        console.error('Failed to add Citrea network:', addError);
        throw addError;
      }
    } else {
      console.error('Failed to switch to Citrea network:', switchError);
      throw switchError;
    }
  }
}

// Extend window type
declare global {
  interface Window {
    ethereum?: any;
  }
}
