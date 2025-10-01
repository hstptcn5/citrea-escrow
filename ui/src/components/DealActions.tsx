import { Address } from "viem";
import { useAccount, useReadContract, useWriteContract, usePublicClient } from "wagmi";
import { ABI_DEAL, ABI_FACTORY, FACTORY_ADDRESS, ABI_ERC721 } from "../lib/abi";
import { useEffect, useState } from "react";

export default function DealActions({ deal }: { deal: Address }) {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { data: price } = useReadContract({ address: deal, abi: ABI_DEAL, functionName: "priceCbtc" });
  const { data: buyer } = useReadContract({ address: deal, abi: ABI_DEAL, functionName: "buyer" });
  const { data: seller } = useReadContract({ address: deal, abi: ABI_DEAL, functionName: "seller" });
  const { data: sellerDeposited } = useReadContract({ address: deal, abi: ABI_DEAL, functionName: "sellerDeposited" });
  const { data: buyerFunded } = useReadContract({ address: deal, abi: ABI_DEAL, functionName: "buyerFunded" });
  const { data: sellerAsset } = useReadContract({ address: deal, abi: ABI_DEAL, functionName: "sellerAsset" });
  const { writeContractAsync, isPending } = useWriteContract();

  const [vault, setVault] = useState<Address>();

  // Lấy vault từ factory
  useEffect(() => {
    if (!publicClient) return;
    
    publicClient.readContract({
      address: FACTORY_ADDRESS as Address,
      abi: ABI_FACTORY,
      functionName: 'vault'
    }).then(v => setVault(v as Address));
  }, [publicClient]);

  const fund = async () => {
    if (!price) return alert("Chưa load price");
    // fund with native cBTC
    await writeContractAsync({ 
      address: deal, 
      abi: ABI_DEAL, 
      functionName: "fund",
      value: price as bigint
    });
  };

  const approveAsset = async () => {
    if (!sellerAsset) return alert("Chưa load asset info");
    
    const assetInfo = sellerAsset as any;
    const assetKind = assetInfo[0]; // 0=ERC20, 1=ERC721, 2=ERC1155
    const assetToken = assetInfo[1] as Address;
    const tokenId = assetInfo[2];
    
    try {
      if (assetKind === 1) {
        // ERC721
        await writeContractAsync({
          address: assetToken,
          abi: ABI_ERC721,
          functionName: 'approve',
          args: [deal, tokenId]
        });
        alert('✅ NFT approved! Now you can deposit.');
      } else {
        alert('Approve for ERC20/1155 coming soon. Use console for now.');
      }
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const deposit = async () => {
    try {
      await writeContractAsync({ 
        address: deal, 
        abi: ABI_DEAL, 
        functionName: "depositSellerAsset" 
      });
      alert('✅ Asset deposited successfully!');
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const settle = async () => {
    await writeContractAsync({ address: deal, abi: ABI_DEAL, functionName: "settle" });
  };

  const cancel = async () => {
    await writeContractAsync({ address: deal, abi: ABI_DEAL, functionName: "cancel" });
  };

  const refund = async () => {
    await writeContractAsync({ address: deal, abi: ABI_DEAL, functionName: "refund" });
  };

  const formatPrice = (price: bigint) => {
    return (Number(price) / 1e18).toFixed(6);
  };

  return (
    <div className="space-y-4">
      {/* Deal Info */}
      <div className="bg-gray-50 p-4 rounded-lg space-y-2">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <span className="text-gray-600">Seller:</span>
          <code className="text-xs">{String(seller)?.slice(0,8)}...{String(seller)?.slice(-6)}</code>
          
          <span className="text-gray-600">Buyer:</span>
          <code className="text-xs">{buyer && String(buyer) !== "0x0000000000000000000000000000000000000000" ? `${String(buyer)?.slice(0,8)}...${String(buyer)?.slice(-6)}` : "(OPEN - waiting)"}</code>
          
          <span className="text-gray-600">Price:</span>
          <span className="font-semibold">{price ? formatPrice(BigInt(price)) : '...'} cBTC</span>
        </div>

        <div className="flex gap-2 pt-2 border-t">
          <span className={`px-2 py-1 rounded text-xs ${sellerDeposited ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}>
            {sellerDeposited ? '✓' : '○'} Seller Deposited
          </span>
          <span className={`px-2 py-1 rounded text-xs ${buyerFunded ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}>
            {buyerFunded ? '✓' : '○'} Buyer Funded
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <h4 className="font-semibold text-sm text-gray-700">Actions:</h4>
        
        {/* Seller actions */}
        {address === seller && !sellerDeposited && (
          <div className="space-y-2">
            <button 
              onClick={approveAsset} 
              disabled={isPending} 
              className="w-full px-4 py-2 rounded-lg bg-yellow-500 text-white hover:bg-yellow-600 disabled:bg-gray-300"
            >
              1️⃣ Approve Asset (Seller)
            </button>
            <button 
              onClick={deposit} 
              disabled={isPending} 
              className="w-full px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-300"
            >
              2️⃣ Deposit Asset (Seller)
            </button>
          </div>
        )}

        {/* Buyer actions */}
        {!buyerFunded && (buyer === "0x0000000000000000000000000000000000000000" || address === buyer) && (
          <button 
            onClick={fund} 
            disabled={isPending || !price} 
            className="w-full px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700 disabled:bg-gray-300"
          >
            💰 Fund with {price ? formatPrice(BigInt(price)) : '...'} cBTC (Buyer)
          </button>
        )}

        {/* Settle (anyone can call) */}
        {sellerDeposited && buyerFunded && (
          <button 
            onClick={settle} 
            disabled={isPending} 
            className="w-full px-4 py-3 rounded-lg bg-green-600 text-white font-bold hover:bg-green-700 disabled:bg-gray-300"
          >
            ✅ SETTLE (Complete Deal)
          </button>
        )}

        {/* Timeout actions */}
        <div className="flex gap-2">
          <button 
            onClick={cancel} 
            disabled={isPending} 
            className="flex-1 px-3 py-2 rounded-lg bg-gray-600 text-white text-sm hover:bg-gray-700 disabled:bg-gray-300"
          >
            Cancel
          </button>
          <button 
            onClick={refund} 
            disabled={isPending} 
            className="flex-1 px-3 py-2 rounded-lg bg-gray-600 text-white text-sm hover:bg-gray-700 disabled:bg-gray-300"
          >
            Refund
          </button>
        </div>
      </div>
    </div>
  );
}
