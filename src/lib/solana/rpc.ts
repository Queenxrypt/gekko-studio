import "server-only";

import { getSolanaRpcUrl, MissingServerEnvError } from "@/lib/env/server";
import { CLOCK_SYSVAR, parseTokenState, TokenStateParseError, type TokenState } from "@/lib/trade/token-state";
import { USDC_MINT } from "@/lib/trade/tokens";
import { parseLamports, parseSignatureStatus, parseTokenAccounts, RpcParseError, type SignatureStatus, type TokenAccountsSummary } from "./parse";

/**
 * Server-only Solana JSON-RPC reads for Trade. The endpoint comes from
 * SOLANA_RPC_URL (it may embed a provider key), so it never reaches the
 * browser, logs or error messages. Reads only: transactions are submitted
 * through Jupiter /execute, never through this client.
 */

export type RpcErrorKind = "not-configured" | "rate-limited" | "timeout" | "network" | "rpc-error" | "malformed";

export class RpcError extends Error {
  readonly kind: RpcErrorKind;
  constructor(kind: RpcErrorKind, message: string) {
    super(message);
    this.name = "RpcError";
    this.kind = kind;
  }
}

export type RpcCall = (method: string, params: unknown[]) => Promise<unknown>;

const TIMEOUT_MS = 10_000;

export function createRpcCall(options: { getUrl?: () => string; fetchImpl?: typeof fetch } = {}): RpcCall {
  const getUrl = options.getUrl ?? (() => getSolanaRpcUrl());
  const fetchImpl = options.fetchImpl ?? fetch;
  return async (method, params) => {
    let url: string;
    try {
      url = getUrl();
    } catch (error) {
      if (error instanceof MissingServerEnvError) throw new RpcError("not-configured", "Solana RPC is not configured on the server");
      throw error;
    }
    let response: Response;
    try {
      response = await fetchImpl(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name === "TimeoutError" || name === "AbortError") throw new RpcError("timeout", `Solana RPC ${method} timed out`);
      throw new RpcError("network", `Solana RPC ${method} could not be reached`);
    }
    if (response.status === 429) throw new RpcError("rate-limited", `Solana RPC ${method} rate limited`);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new RpcError("malformed", `Solana RPC ${method} returned invalid JSON`);
    }
    const b = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
    if (b.error !== undefined) {
      const code = typeof b.error === "object" && b.error !== null ? (b.error as { code?: unknown }).code : undefined;
      if (code === 429 || code === -32429) throw new RpcError("rate-limited", `Solana RPC ${method} rate limited`);
      throw new RpcError("rpc-error", `Solana RPC ${method} returned an error`);
    }
    if (!response.ok || !("result" in b)) throw new RpcError("rpc-error", `Solana RPC ${method} responded ${response.status}`);
    return b.result;
  };
}

function wrapParse<T>(fn: () => T, method: string): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof RpcParseError || error instanceof TokenStateParseError) {
      throw new RpcError("malformed", `Solana RPC ${method}: ${error.message}`);
    }
    throw error;
  }
}

export interface SolanaReader {
  readTokenState(mint: string): Promise<TokenState>;
  readWallet(owner: string, productMint: string): Promise<WalletRead>;
  readSignatureStatus(signature: string): Promise<SignatureStatus>;
}

export interface WalletRead {
  solLamports: string;
  usdc: TokenAccountsSummary;
  product: TokenAccountsSummary;
  readAt: string;
}

export function createSolanaReader(rpc: RpcCall, now: () => Date = () => new Date()): SolanaReader {
  return {
    async readTokenState(mint) {
      // Mint and Clock in ONE call so both refer to the same slot.
      const result = await rpc("getMultipleAccounts", [[mint, CLOCK_SYSVAR], { encoding: "jsonParsed", commitment: "confirmed" }]);
      return wrapParse(() => parseTokenState(mint, result, now().toISOString()), "getMultipleAccounts");
    },
    async readWallet(owner, productMint) {
      const config = { encoding: "jsonParsed", commitment: "confirmed" };
      const [balance, usdc, product] = await Promise.all([
        rpc("getBalance", [owner, { commitment: "confirmed" }]),
        rpc("getTokenAccountsByOwner", [owner, { mint: USDC_MINT }, config]),
        rpc("getTokenAccountsByOwner", [owner, { mint: productMint }, config]),
      ]);
      return wrapParse(
        () => ({
          solLamports: parseLamports(balance),
          usdc: parseTokenAccounts(usdc, USDC_MINT),
          product: parseTokenAccounts(product, productMint),
          readAt: now().toISOString(),
        }),
        "wallet read",
      );
    },
    async readSignatureStatus(signature) {
      const result = await rpc("getSignatureStatuses", [[signature], { searchTransactionHistory: true }]);
      return wrapParse(() => parseSignatureStatus(result), "getSignatureStatuses");
    },
  };
}

let defaultReader: SolanaReader | null = null;

export function getSolanaReader(): SolanaReader {
  defaultReader ??= createSolanaReader(createRpcCall());
  return defaultReader;
}

export function describeRpcError(kind: RpcErrorKind): string {
  switch (kind) {
    case "not-configured":
      return "Solana network access is not configured on this server.";
    case "rate-limited":
      return "The Solana network provider is busy (rate limited). Try again shortly.";
    case "timeout":
      return "The Solana network took too long to respond.";
    case "network":
      return "The Solana network provider could not be reached.";
    case "rpc-error":
      return "The Solana network provider returned an error.";
    case "malformed":
      return "Solana returned data in an unexpected format, so it was not used.";
  }
}
