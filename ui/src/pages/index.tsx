import DealCreateForm from "../components/DealCreateForm";
import DealActions from "../components/DealActions";
import ConnectWallet from "../components/ConnectWallet";
import DealMarketplace from "../components/DealMarketplace";
import ClientOnly from "../components/ClientOnly";
import { useState } from "react";

export default function Home() {
  const [dealAddr, setDealAddr] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"marketplace" | "create" | "interact">("marketplace");

  return (
    <ClientOnly>
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center py-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">cBTC Escrow</h1>
            <p className="text-gray-500">Secure P2P trading on Citrea</p>
          </div>
          <ConnectWallet />
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <div className="text-sm text-gray-500">Network</div>
            <div className="text-lg font-semibold">Citrea Testnet</div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <div className="text-sm text-gray-500">Chain ID</div>
            <div className="text-lg font-semibold">5115</div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <div className="text-sm text-gray-500">Currency</div>
            <div className="text-lg font-semibold">cBTC</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("marketplace")}
            className={`px-6 py-3 font-semibold ${
              activeTab === "marketplace"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            🏪 Marketplace
          </button>
          <button
            onClick={() => setActiveTab("create")}
            className={`px-6 py-3 font-semibold ${
              activeTab === "create"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            ➕ Create Deal
          </button>
          <button
            onClick={() => setActiveTab("interact")}
            className={`px-6 py-3 font-semibold ${
              activeTab === "interact"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            🔧 My Deals
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "marketplace" && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">Open Deals</h2>
            <p className="text-sm text-gray-600 mb-4">
              Browse and interact with open deals from other sellers
            </p>
            <DealMarketplace 
              onSelectDeal={(addr) => {
                setDealAddr(addr);
                setActiveTab("interact");
              }}
            />
          </div>
        )}

        {activeTab === "create" && (
          <div className="bg-white rounded-xl shadow-md p-6 max-w-2xl mx-auto">
            <h2 className="text-xl font-bold mb-4">Create New Deal</h2>
            <p className="text-sm text-gray-600 mb-4">
              Create a new escrow deal to sell your assets for cBTC
            </p>
            <DealCreateForm />
          </div>
        )}

        {activeTab === "interact" && (
          <div className="bg-white rounded-xl shadow-md p-6 max-w-2xl mx-auto">
            <h2 className="text-xl font-bold mb-4">Interact with Deal</h2>
            <p className="text-sm text-gray-600 mb-4">
              Enter a deal address to view details and perform actions
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deal Address
                </label>
                <input 
                  value={dealAddr} 
                  onChange={e=>setDealAddr(e.target.value)} 
                  placeholder="0x... (paste deal address from marketplace or create)" 
                  className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              {dealAddr && <DealActions deal={dealAddr as any} />}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-gray-500 py-4">
          <p>Built on Citrea • Powered by Bitcoin</p>
        </div>
      </div>
    </main>
    </ClientOnly>
  );
}

