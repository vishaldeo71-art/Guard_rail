# NFT Fraud Registry dashboard

A Next.js App Router starter for a public NFT registry dashboard on Sepolia. Public `/dashboard` and `/check` do not require an account. `/profile` and `/report` require a session. Authentication is wallet-based SIWE, not passwords.

## Stack
Next.js 15, TypeScript, Tailwind CSS v4, wagmi, viem, RainbowKit, `siwe`, Zod, Prisma + SQLite, and **iron-session** for encrypted httpOnly cookie sessions (equivalent to the requested iron-session option).

## Setup
1. Install Node.js 20+.
2. Copy `.env.example` to `.env` and set `SESSION_SECRET` to a random secret of at least 32 characters. Set a WalletConnect project ID from cloud.walletconnect.com for WalletConnect/mobile support.
3. Install dependencies: `npm install`.
4. Generate Prisma client and create the local database: `npx prisma generate && npx prisma db push`.
5. Seed the demo accounts: `npm run db:seed`.
6. Start: `npm run dev`, then open http://localhost:3000.

Demo seed addresses are fixed sample addresses and are not controlled by anyone. To sign in to the app, use a wallet you control and create a Reporter or Partner account.

## Pages and behaviour
- `/login`: RainbowKit wallet connection and SIWE sign-in.
- `/signup`: 3-step onboarding: wallet proof, account type/profile fields, terms acknowledgement.
- `/profile`: protected profile, wallet list/balances, reporter mock NFTs/reports/watchlist or partner preview/API key mock/webhook mock, settings, sign out and account deletion.
- `/report`: protected placeholder.
- `/dashboard` and `/check`: public placeholders for registry data.
- `/api/auth/nonce`, `/api/auth/verify`, `/api/auth/logout`, `/api/me`, `/api/me/wallets`, `/api/me/wallets/[address]`.

## Registry integration
Replace the stub ABI and configure `NEXT_PUBLIC_REGISTRY_ADDRESS` in `lib/registry.ts`. The expected view method is `getStatus(nftContract, tokenId)`. Set `NEXT_PUBLIC_MOCK_NFT_ADDRESS` for your ERC-721 mock contract and `NEXT_PUBLIC_SEPOLIA_RPC_URL` for reads. The current NFT cards, watchlist, reports and dashboard counts are demo placeholders; ERC721 ownership scanning and live registry reads still need to be wired to the actual deployed contracts.

**Important:** registry flags are warnings written only by the oracle. This app never writes registry flags and does not prove that a flagged NFT is stolen. The dashboard and lookup remain public.

## Security notes and assumptions
- SIWE verification checks signature, nonce, domain, chain ID, expiry and address match. Nonces are single-use and expire after five minutes in this single-process demo. For multi-instance production, persist nonce records in a database/Redis so all instances share consumption state.
- Auth routes use an in-memory rate limiter. Replace with Redis or a durable shared limiter in production.
- iron-session cookies are httpOnly, sameSite=lax, secure in production, and eight-hour max age. Set a strong `SESSION_SECRET`.
- Email is profile data only. No email verification or password login is implemented.
- WalletConnect requires a real project ID. MetaMask and Coinbase Wallet are offered through RainbowKit defaults.
- Partner API key generation is currently client-side mock only; it does not yet persist hashed keys. Production implementation must generate and hash keys on the server, store only hash + prefix, and reveal full key once.
- Webhook test is a UI mock and sends no network request.
- Linking a wallet verifies a signature from that wallet. The simple demo message uses a client-generated nonce; production should issue and consume a server-side, one-time nonce for wallet linking as well.
- Primary wallet switching is implemented for already linked wallets. Wallet unlinking prevents removal of the primary and last wallet.
- Report submission and watchlist persistence are placeholders. No registry write transaction is ever submitted.
- A seeded demo user cannot authenticate unless the user controls the sample private key; demo records are for database/UI inspection only.

## Tests
`npm test` runs basic nonce and rate-limit safeguard tests. Add route-level tests with a test database and signed SIWE fixtures before production deployment.
