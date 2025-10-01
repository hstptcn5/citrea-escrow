import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, usePublicClient } from "wagmi";
import { ABI_FACTORY, FACTORY_ADDRESS, ABI_ERC721, ABI_ERC20 } from "../lib/abi";
import { Address, decodeEventLog, parseAbi } from "viem";
import { CITREA_CHAIN_ID, addCitreaNetwork } from "../lib/network";

type Mode = "P2P" | "OPEN";
type Kind = "ERC20" | "ERC721" | "ERC1155";

export default function DealCreateForm() {
  const { address, chainId } = useAccount();
  const { writeContractAsync, isPending } = useWriteContract();
  const publicClient = usePublicClient();
  const [txHash, setTxHash] = useState<Address | undefined>();
  const [dealAddress, setDealAddress] = useState<Address | undefined>();
  const [mode, setMode] = useState<Mode>("OPEN");
  const [seller, setSeller] = useState<Address | "">("");
  const [buyerIfP2P, setBuyerIfP2P] = useState<Address | "">("");
  const [assetKind, setAssetKind] = useState<Kind>("ERC721");
  const [assetToken, setAssetToken] = useState<Address | "">("");
  const [idOrAmount, setIdOrAmount] = useState<string>("1");
  const [amount1155, setAmount1155] = useState<string>("0");
  const [priceCbtc, setPriceCbtc] = useState<string>("100000000000000"); // 0.0001
  const [feeBps, setFeeBps] = useState<string>("50");
  const [fundSecs, setFundSecs] = useState<string>("3600");
  const [settleSecs, setSettleSecs] = useState<string>("7200");
  const [autoApprove, setAutoApprove] = useState(true);
  const [autoDeposit, setAutoDeposit] = useState(true);

  const formatPrice = (price: bigint) => {
    return (Number(price) / 1e18).toFixed(6);
  };

  // Auto-fill seller address when wallet connects
  useEffect(() => {
    if (address && !seller) {
      setSeller(address);
    }
  }, [address, seller]);

  const create = async () => {
    if (!address) {
      return alert("Vui lòng kết nối ví!");
    }

    // Check and switch to Citrea network
    if (chainId !== CITREA_CHAIN_ID) {
      try {
        await addCitreaNetwork();
        // Wait a bit for network switch to complete
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error: any) {
        alert("Không thể chuyển mạng. Vui lòng thêm Citrea Testnet thủ công vào MetaMask");
        return;
      }
    }

    if (!seller || !assetToken) return alert("Thiếu tham số");

    try {
      const now = BigInt(Math.floor(Date.now()/1000));
      const fundDeadline = now + BigInt(parseInt(fundSecs||"3600"));
      const settleDeadline = now + BigInt(parseInt(settleSecs||"7200"));

      const sellerAsset = {
        kind: (assetKind==="ERC20"?0:assetKind==="ERC721"?1:2),
        token: assetToken as Address,
        idOrAmount: BigInt(idOrAmount || "0"),
        amount1155: BigInt(amount1155 || "0")
      };

      const params = {
        mode: (mode==="P2P"?0:1),
        seller: seller as Address,
        buyerIfP2P: (mode==="P2P" && buyerIfP2P ? (buyerIfP2P as Address) : "0x0000000000000000000000000000000000000000" as Address),
        cbtc: "0x0000000000000000000000000000000000000000" as Address,
        feeCollector: "0x0000000000000000000000000000000000000000" as Address,
        vault: "0x0000000000000000000000000000000000000000" as Address,
        sellerAsset,
        priceCbtc: BigInt(priceCbtc || "0"),
        feeBps: parseInt(feeBps || "0"),
        fundDeadline: Number(fundDeadline),
        settleDeadline: Number(settleDeadline),
        arbiter: "0x0000000000000000000000000000000000000000" as Address
      };

      console.log("Creating deal with params:", {
        ...params,
        priceCbtc: priceCbtc,
        fundDeadline: fundDeadline.toString(),
        settleDeadline: settleDeadline.toString()
      });

      // Convert to tuple format for Solidity
      const dealParams = [
        params.mode,
        params.seller,
        params.buyerIfP2P,
        params.cbtc,
        params.feeCollector,
        params.vault,
        [
          params.sellerAsset.kind,
          params.sellerAsset.token,
          params.sellerAsset.idOrAmount,
          params.sellerAsset.amount1155
        ],
        params.priceCbtc,
        params.feeBps,
        params.fundDeadline,
        params.settleDeadline,
        params.arbiter
      ] as const;

      console.log("Sending deal params as tuple:", dealParams);

      const hash = await writeContractAsync({
        address: FACTORY_ADDRESS as Address,
        abi: ABI_FACTORY,
        functionName: "createDeal",
        args: [dealParams] // Wrap in array - function expects 1 struct param
      });

      setTxHash(hash);
      const explorerUrl = `https://explorer.testnet.citrea.xyz/tx/${hash}`;
      console.log("Transaction submitted:", hash);
      
      // Wait for transaction to be mined
      console.log("Waiting for transaction receipt...");
      const receipt = await publicClient?.waitForTransactionReceipt({ hash });
      
      if (receipt) {
        // Parse logs to find DealCreated event
        for (const log of receipt.logs) {
          try {
            const decoded = decodeEventLog({
              abi: ABI_FACTORY,
              data: log.data,
              topics: log.topics
            });
            
            if (decoded.eventName === 'DealCreated') {
              const deal = (decoded.args as any).deal as Address;
              setDealAddress(deal);
              
                      // Show success with deal address
              console.log(`✅ Deal created at: ${deal}`);
              
              // Auto approve and deposit if enabled
              if (autoApprove || autoDeposit) {
                let approveSuccess = false;
                let depositSuccess = false;
                
                try {
                  // Step 1: Approve asset
                  if (autoApprove) {
                    console.log("Step 2/3: Auto-approving asset...");
                    alert("Step 2/3: Please approve the asset in your wallet");
                    
                    if (assetKind === "ERC721") {
                      const approveHash = await writeContractAsync({
                        address: assetToken as Address,
                        abi: ABI_ERC721,
                        functionName: 'approve',
                        args: [deal, BigInt(idOrAmount)]
                      });
                      console.log("Waiting for approve confirmation...");
                      await publicClient?.waitForTransactionReceipt({ hash: approveHash });
                      console.log("✅ Asset approved");
                      approveSuccess = true;
                    } else if (assetKind === "ERC20") {
                      const approveHash = await writeContractAsync({
                        address: assetToken as Address,
                        abi: ABI_ERC20,
                        functionName: 'approve',
                        args: [deal, BigInt(idOrAmount)]
                      });
                      await publicClient?.waitForTransactionReceipt({ hash: approveHash });
                      console.log("✅ Asset approved");
                      approveSuccess = true;
                    }
                  }
                  
                  // Step 2: Deposit asset
                  if (autoDeposit && (approveSuccess || !autoApprove)) {
                    console.log("Step 3/3: Auto-depositing asset...");
                    alert("Step 3/3: Please confirm deposit in your wallet");
                    
                    const depositHash = await writeContractAsync({
                      address: deal,
                      abi: parseAbi(["function depositSellerAsset() external"]),
                      functionName: 'depositSellerAsset'
                    });
                    console.log("Waiting for deposit confirmation...");
                    await publicClient?.waitForTransactionReceipt({ hash: depositHash });
                    console.log("✅ Asset deposited");
                    depositSuccess = true;
                  }
                  
                  if (depositSuccess) {
                    alert(`🎉 Success! Deal is ready for buyer!\n\nDeal: ${deal}\n\n✅ Asset approved\n✅ Asset deposited\n\nNow waiting for buyer to fund ${formatPrice(BigInt(priceCbtc))} cBTC`);
                  } else if (approveSuccess) {
                    alert(`✅ Deal created & approved!\n\nDeal: ${deal}\n\nAsset approved. Please deposit next.`);
                  }
                } catch (approveError: any) {
                  console.error("Auto-approve/deposit error:", approveError);
                  alert(`✅ Deal created: ${deal}\n\n⚠️ Auto step failed: ${approveError.message}\n\nPlease continue manually in "My Deals" tab.`);
                }
              } else {
                alert(`✅ Deal created!\n\nDeal: ${deal}\n\nRemember to approve and deposit your asset in "My Deals" tab.`);
              }
              
              if (confirm('View deal on explorer?')) {
                window.open(`https://explorer.testnet.citrea.xyz/address/${deal}`, '_blank');
              }
              break;
            }
          } catch (e) {
            // Skip logs that don't match
          }
        }
      }
    } catch (error: any) {
      console.error("Error creating deal:", error);
      alert(`Error: ${error.message || error}`);
    }
  };

  const handleSwitchNetwork = async () => {
    try {
      await addCitreaNetwork();
    } catch (error: any) {
      alert("Lỗi: " + (error.message || "Không thể chuyển mạng"));
    }
  };

  return (
    <div className="space-y-4">
      {chainId && chainId !== CITREA_CHAIN_ID && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded flex items-center justify-between">
          <span>⚠️ Sai mạng! Vui lòng chuyển sang Citrea Testnet</span>
          <button 
            onClick={handleSwitchNetwork}
            className="px-3 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 text-sm font-medium"
          >
            Chuyển mạng
          </button>
        </div>
      )}

      {dealAddress && (
        <div className="bg-green-50 border border-green-400 p-4 rounded-lg">
          <h4 className="font-semibold text-green-800 mb-2">✅ Deal Created!</h4>
          <div className="space-y-2">
            <div>
              <label className="text-sm text-gray-600">Deal Address:</label>
              <div className="flex items-center gap-2">
                <code className="text-sm bg-white px-3 py-1 rounded border flex-1 font-mono">
                  {dealAddress}
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(dealAddress);
                    alert('Copied!');
                  }}
                  className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                >
                  Copy
                </button>
              </div>
            </div>
            <p className="text-sm text-gray-600">
              📋 Copy this address and paste it into "Interact with Deal" section →
            </p>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-medium">Mode</label>
        <select value={mode} onChange={e=>setMode(e.target.value as Mode)} className="border rounded p-2">
          <option>OPEN</option><option>P2P</option>
        </select>
        
        <label className="text-sm font-medium">Seller</label>
        <input 
          value={seller} 
          onChange={e=>setSeller(e.target.value as any)} 
          placeholder="Auto-filled from wallet"
          className="border rounded p-2 font-mono text-sm"
        />
        {mode==="P2P" && <>
          <label>Buyer (P2P)</label>
          <input value={buyerIfP2P} onChange={e=>setBuyerIfP2P(e.target.value as any)} placeholder="0xBuyer"/>
        </>}
        <label>Asset Kind</label>
        <select value={assetKind} onChange={e=>setAssetKind(e.target.value as Kind)}>
          <option>ERC20</option><option>ERC721</option><option>ERC1155</option>
        </select>
        <label>Asset Token</label>
        <input value={assetToken} onChange={e=>setAssetToken(e.target.value as any)} placeholder="0xAsset"/>
        <label>{assetKind==="ERC20"?"Amount(18d)":"TokenId"}</label>
        <input value={idOrAmount} onChange={e=>setIdOrAmount(e.target.value)} />
        {assetKind==="ERC1155" && <>
          <label>Amount (1155)</label>
          <input value={amount1155} onChange={e=>setAmount1155(e.target.value)} />
        </>}
        <label>Price (wei)</label>
        <input value={priceCbtc} onChange={e=>setPriceCbtc(e.target.value)} />
        <label>Fee (bps)</label>
        <input value={feeBps} onChange={e=>setFeeBps(e.target.value)} />
        <label>Fund + Settle (secs)</label>
        <div className="flex gap-2">
          <input value={fundSecs} onChange={e=>setFundSecs(e.target.value)} className="w-24" />
          <input value={settleSecs} onChange={e=>setSettleSecs(e.target.value)} className="w-24" />
        </div>
      </div>

      {/* Auto options */}
      <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg space-y-2">
        <div className="font-semibold text-sm text-blue-800">⚡ Quick Setup (Recommended)</div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input 
            type="checkbox" 
            checked={autoApprove} 
            onChange={(e) => setAutoApprove(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="text-sm">Auto-approve asset after creating deal</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input 
            type="checkbox" 
            checked={autoDeposit} 
            onChange={(e) => setAutoDeposit(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="text-sm">Auto-deposit asset after approving</span>
        </label>
        <p className="text-xs text-gray-600 mt-1">
          💡 Enable both to complete deal setup in one flow (3 transactions)
        </p>
      </div>
      <button 
        onClick={create} 
        disabled={isPending || !address || (chainId !== CITREA_CHAIN_ID)} 
        className="w-full px-4 py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {!address ? "Connect Wallet First" : 
         chainId !== CITREA_CHAIN_ID ? "Wrong Network" :
         isPending ? "Creating..." : "Create Deal"}
      </button>
    </div>
  );
}

