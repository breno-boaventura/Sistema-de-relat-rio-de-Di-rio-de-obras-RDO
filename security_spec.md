# Security Specification — RDO Cloud Sync (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/preferences/{prefId}`, `/users/{userId}/rdos/{rdoId}`, and `/users/{userId}/rdos/{rdoId}/fotos/{fotoId}` belongs exclusively to `userId == request.auth.uid` with `email_verified == true`.
2. **Master Gate & Anti-Orphan Invariant**:
   - An `UserPreferences` or `RDOReport` document cannot be created unless `/users/{userId}` exists (`exists(...) || existsAfter(...)`).
   - An `RDOFoto` document cannot be created unless its parent `/users/{userId}/rdos/{rdoId}` exists (`exists(...) || existsAfter(...)`), and its `rdoId` matches the path `{rdoId}` and `ownerId` matches `request.auth.uid`.
3. **Immutability & Temporal Integrity**:
   - `uid` / `ownerId` / `id` / `rdoId` / `createdAt` are immutable after creation.
   - `createdAt` and `updatedAt` MUST equal `request.time` on creation; `updatedAt` MUST equal `request.time` on update.
4. **Volumetric & Schema Strictness**:
   - All document keys are strictly checked with `hasAll` + `hasOnly` on write and `affectedKeys().hasOnly(...)` on update.
   - Bounded arrays (`efetivo <= 50`, `efetivoPadrao <= 50`, `recurringActivities <= 100`, `recurringSectors <= 50`) and strict `.size()` limits on all strings prevent Denial-of-Wallet and 1 MiB overflow attacks.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Cross-User Read (`GET` / `LIST`)**: User B tries to read or list `/users/{userA}/rdos` or `/users/{userA}/rdos/{rdoId}/fotos`.
2. **Cross-User Write / Identity Spoofing**: User B creates `/users/{userB}/rdos/rdo_1` with `ownerId: "{userA}"`.
3. **Unverified Email Bypass**: Authenticated request where `request.auth.token.email_verified == false` attempts to write an RDO.
4. **Ghost / Shadow Field Injection**: Authenticated owner creates an RDO with extra field `isAdmin: true` or `verified: true`.
5. **Orphaned RDO Creation**: Authenticated owner creates `/users/{userA}/rdos/rdo_1` without parent `/users/{userA}` existing.
6. **Orphaned Foto Creation**: Authenticated owner creates `/users/{userA}/rdos/missing_rdo/fotos/foto_1` when parent RDO does not exist.
7. **ID Poisoning**: Authenticated owner creates `/users/{userA}/rdos/{1500_char_junk_id}` or path with invalid characters (`foo$bar`).
8. **Client Timestamp Forgery**: Authenticated owner creates or updates an RDO with a backdated `createdAt` or `updatedAt != request.time`.
9. **Immutable Field Tampering**: Authenticated owner updates an RDO attempting to alter `ownerId`, `id`, or `createdAt`.
10. **Value Poisoning on Allowed Update Key**: Authenticated owner updates RDO setting `data: "not-a-date"` (fails YYYY-MM-DD regex) or `fotoCount: 999`.
11. **Unbounded Array / Payload Exhaustion**: Authenticated owner sends `efetivo` with 51+ items or `atividades` > 15,000 chars or `src` > 900,000 chars.
12. **Unprotected / Arbitrary Collection Probe**: Any user attempts read/write on `/test/connection` or `/unknown/doc` (caught by global deny-all).
