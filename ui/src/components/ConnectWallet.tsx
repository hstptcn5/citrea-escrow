import { useAccount, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";

export default function ConnectWallet() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected) {
    return (
      <div className="flex items-center gap-3">
        <div className="text-sm">
          <div className="text-gray-500">Connected</div>
          <div className="font-mono text-xs">{address?.slice(0, 6)}...{address?.slice(-4)}</div>
        </div>
        <button 
          onClick={() => disconnect()} 
          className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button 
      onClick={() => connect({ connector: injected() })} 
      className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
    >
      Connect Wallet
    </button>
  );
}
