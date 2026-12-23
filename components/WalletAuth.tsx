"use client";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useChainId, useSwitchChain, useSignMessage, useDisconnect } from "wagmi";
import { sepolia } from "wagmi/chains";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function WalletAuth({ mode = "login" }: { mode?: "login" | "signup" }) {
  const { address, isConnected, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { signMessageAsync } = useSignMessage();
  const { disconnect } = useDisconnect();
  const router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function signIn() {
    if (!address) return;
    setBusy(true); setError("");
    try {
      if (chainId !== sepolia.id) await switchChainAsync({ chainId: sepolia.id });
      const nonceRes = await fetch("/api/auth/nonce", { cache: "no-store" });
      if (!nonceRes.ok) throw new Error("Could not request a sign-in nonce.");
      const { nonce } = await nonceRes.json();
      const domain = window.location.host;
      const uri = window.location.origin;
      const issuedAt = new Date().toISOString();
      const message = `${domain} wants you to sign in with your Ethereum account:\n${address}\n\nSign in to NFT Fraud Registry. This is a free authentication message. No gas is used and no funds move.\n\nURI: ${uri}\nVersion: 1\nChain ID: 11155111\nNonce: ${nonce}\nIssued At: ${issuedAt}`;
      const signature = await signMessageAsync({ message });
      const verify = await fetch("/api/auth/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, signature, address }) });
      const result = await verify.json();
      if (!verify.ok) throw new Error(result.error || "Signature verification failed.");
      if (result.needsSignup) router.push("/signup");
      else router.push(mode === "signup" ? "/profile" : "/profile");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Sign-in failed.";
      setError(msg.toLowerCase().includes("reject") ? "You cancelled the signature. No account changes were made." : msg);
    } finally { setBusy(false); }
  }
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-3"><ConnectButton showBalance={false} chainStatus="icon" accountStatus="address" /></div>
    {!isConnected && <p className="text-sm text-slate-600">No wallet? <a className="font-semibold text-indigo-700 underline" href="https://metamask.io/download/" target="_blank" rel="noreferrer">Install MetaMask</a>, or use WalletConnect on mobile.</p>}
    {isConnected && chainId !== sepolia.id && <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">Wrong network. Switch to Sepolia to continue.</div>}
    {isConnected && <button onClick={signIn} disabled={busy} className="btn-primary w-full">{busy ? "Waiting for wallet…" : "Sign in with wallet"}</button>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {isConnected && <button className="text-sm text-slate-600 underline" onClick={() => disconnect()}>Disconnect wallet</button>}
  </div>;
}
