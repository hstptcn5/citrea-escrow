import { useState, useEffect } from "react";
import { usePublicClient } from "wagmi";
import { ABI_FACTORY, ABI_DEAL, FACTORY_ADDRESS } from "../lib/abi";
import { Address, decodeEventLog } from "viem";

interface Deal {
  id: bigint;
  address: Address;
  seller: Address;
  buyer: Address;
  mode: number;
  priceCbtc: bigint;
  assetKind: number;
  assetToken: Address;
  sellerDeposited: boolean;
  buyerFunded: boolean;
}

const ASSET_KINDS = ["ERC20", "ERC721", "ERC1155"];

interface DealMarketplaceProps {
  onSelectDeal?: (dealAddress: Address) => void;
}

export default function DealMarketplace({ onSelectDeal }: DealMarketplaceProps = {}) {
  const publicClient = usePublicClient();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "open" | "active">("open");

  useEffect(() => {
    loadDeals();
  }, [publicClient]);

  const loadDeals = async () => {
    if (!publicClient) return;
    
    try {
      setLoading(true);
      
      // Get total number of deals from Factory
      const nextId = await publicClient.readContract({
        address: FACTORY_ADDRESS as Address,
        abi: ABI_FACTORY,
        functionName: 'nextId'
      }) as bigint;
      
      console.log(`Total deals created: ${nextId}`);
      
      if (nextId === 0n) {
        setDeals([]);
        setLoading(false);
        return;
      }
      
      // Fetch all deal addresses directly from storage
      const dealPromises = [];
      for (let i = 1n; i <= nextId; i++) {
        dealPromises.push(
          publicClient.readContract({
            address: FACTORY_ADDRESS as Address,
            abi: ABI_FACTORY,
            functionName: 'deals',
            args: [i]
          })
        );
      }
      
      const dealAddresses = await Promise.all(dealPromises);
      
      // Fetch details for each deal
      const detailsPromises = dealAddresses.map(async (dealAddress, index) => {
        const addr = dealAddress as Address;

        // Get deal state
        const [seller, buyer, priceCbtc, sellerDeposited, buyerFunded, mode, sellerAsset] = await Promise.all([
          publicClient.readContract({
            address: addr,
            abi: ABI_DEAL,
            functionName: 'seller'
          }),
          publicClient.readContract({
            address: addr,
            abi: ABI_DEAL,
            functionName: 'buyer'
          }),
          publicClient.readContract({
            address: addr,
            abi: ABI_DEAL,
            functionName: 'priceCbtc'
          }),
          publicClient.readContract({
            address: addr,
            abi: ABI_DEAL,
            functionName: 'sellerDeposited'
          }),
          publicClient.readContract({
            address: addr,
            abi: ABI_DEAL,
            functionName: 'buyerFunded'
          }),
          publicClient.readContract({
            address: addr,
            abi: ABI_DEAL,
            functionName: 'mode'
          }),
          publicClient.readContract({
            address: addr,
            abi: ABI_DEAL,
            functionName: 'sellerAsset'
          })
        ]);

        return {
          id: BigInt(index + 1),
          address: addr,
          seller: seller as Address,
          buyer: buyer as Address,
          mode: mode as number,
          priceCbtc: priceCbtc as bigint,
          assetKind: (sellerAsset as any)[0] as number,
          assetToken: (sellerAsset as any)[1] as Address,
          sellerDeposited: sellerDeposited as boolean,
          buyerFunded: buyerFunded as boolean
        };
      });

      const allDeals = await Promise.all(detailsPromises);
      setDeals(allDeals.reverse()); // Most recent first
      
      console.log(`Loaded ${allDeals.length} deals successfully`);
    } catch (error: any) {
      console.error("Error loading deals:", error);
      
      // If still error, try with even smaller range
      if (error.message?.includes("exceeds max block range")) {
        console.log("Retrying with smaller block range (100 blocks)...");
        try {
          const currentBlock = await publicClient!.getBlockNumber();
          const fromBlock = currentBlock > 100n ? currentBlock - 100n : 0n;
          
          const logs = await publicClient!.getLogs({
            address: FACTORY_ADDRESS as Address,
            fromBlock: fromBlock,
            toBlock: currentBlock
          });
          
          console.log(`Found ${logs.length} events in last 100 blocks`);
          // Process logs...
        } catch (retryError) {
          console.error("Retry also failed:", retryError);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredDeals = deals.filter(deal => {
    if (filter === "open") {
      // OPEN mode deals that buyer hasn't funded yet
      return deal.mode === 1 && !deal.buyerFunded;
    } else if (filter === "active") {
      // Deals with seller deposited but not settled
      return deal.sellerDeposited && !deal.buyerFunded;
    }
    return true;
  });

  const formatPrice = (price: bigint) => {
    const eth = Number(price) / 1e18;
    return eth.toFixed(6);
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="mt-2 text-gray-600">Loading deals...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter("all")}
          className={`px-4 py-2 rounded-lg ${filter === "all" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
        >
          All ({deals.length})
        </button>
        <button
          onClick={() => setFilter("open")}
          className={`px-4 py-2 rounded-lg ${filter === "open" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
        >
          Open ({deals.filter(d => d.mode === 1 && !d.buyerFunded).length})
        </button>
        <button
          onClick={() => setFilter("active")}
          className={`px-4 py-2 rounded-lg ${filter === "active" ? "bg-blue-600 text-white" : "bg-gray-200"}`}
        >
          Active ({deals.filter(d => d.sellerDeposited && !d.buyerFunded).length})
        </button>
        <button
          onClick={loadDeals}
          className="ml-auto px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Deals list */}
      {filteredDeals.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No deals found
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDeals.map((deal) => (
            <div key={deal.id.toString()} className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold px-2 py-1 rounded bg-blue-100 text-blue-800">
                      {deal.mode === 0 ? "P2P" : "OPEN"}
                    </span>
                    <span className="text-xs font-semibold px-2 py-1 rounded bg-purple-100 text-purple-800">
                      {ASSET_KINDS[deal.assetKind]}
                    </span>
                    {deal.sellerDeposited && (
                      <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-800">
                        ✓ Deposited
                      </span>
                    )}
                    {deal.buyerFunded && (
                      <span className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-800">
                        ✓ Funded
                      </span>
                    )}
                  </div>
                  
                  <div className="text-sm space-y-1">
                    <div>
                      <span className="text-gray-500">Seller:</span>{" "}
                      <code className="text-xs">{deal.seller.slice(0, 6)}...{deal.seller.slice(-4)}</code>
                    </div>
                    <div>
                      <span className="text-gray-500">Asset:</span>{" "}
                      <code className="text-xs">{deal.assetToken.slice(0, 6)}...{deal.assetToken.slice(-4)}</code>
                    </div>
                    <div>
                      <span className="text-gray-500">Deal:</span>{" "}
                      <code className="text-xs">{deal.address.slice(0, 6)}...{deal.address.slice(-4)}</code>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-600">
                    {formatPrice(deal.priceCbtc)}
                  </div>
                  <div className="text-sm text-gray-500">cBTC</div>
                  <div className="flex flex-col gap-1 mt-2">
                    <button
                      onClick={() => {
                        if (onSelectDeal) {
                          onSelectDeal(deal.address);
                        } else {
                          navigator.clipboard.writeText(deal.address);
                          alert('Deal address copied!');
                        }
                      }}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                    >
                      {onSelectDeal ? 'View Deal →' : 'Copy Address'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
