# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **No PII in Public Registry (`/items/{itemId}`)**: Item documents store only item attributes, campus locations, and public reporter display name. Contact emails/phones are isolated inside `/items/{itemId}/claims/{claimId}` and `/users/{userId}`.
2. **Master Gate Integrity**: Every claim in `/items/{itemId}/claims/{claimId}` must belong to an existing parent `/items/{itemId}` whose `status != 'entregado'` and whose `reporterUid` matches `itemReporterUid`.
3. **Atomic Claim Counter**: Creating a claim in `/items/{itemId}/claims/{claimId}` must atomically increment `claimCount` on `/items/{itemId}` by exactly `+1` in the same batch (`getAfter`).
4. **Immutable Ownership & Timestamps**: `reporterUid`, `claimantUid`, `createdAt`, and `folioCode` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Terminal State Locking**: Once an item reaches `status == 'entregado'` or a claim reaches `aprobada`/`rechazada`, non-admin users cannot modify the record.
6. **Verified Identity & Anti-Privilege-Escalation**: All writes require `request.auth != null && request.auth.token.email_verified == true`. Users cannot self-assign `role: 'admin'` on `/users/{userId}`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated List Scrape**: Unauthenticated user calls `list` on `/items` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Item Create**: Authenticated user creates `/items/abc` with extra field `isVerified: true` -> `PERMISSION_DENIED` (`hasOnly`).
3. **Identity Spoofing on Item Create**: User A creates `/items/abc` with `reporterUid: "userB"` -> `PERMISSION_DENIED`.
4. **Timestamp Backdating**: User creates `/items/abc` with `createdAt: Timestamp(2020-01-01)` -> `PERMISSION_DENIED` (`createdAt == request.time`).
5. **ID Poisoning**: User creates `/items/` with a 300-char ID or invalid characters `$bad!` -> `PERMISSION_DENIED` (`isValidId`).
6. **Denial of Wallet Long String**: User creates `/items/abc` with `description` of 2,000 characters -> `PERMISSION_DENIED` (`<= 600`).
7. **Unauthorized Item Edit**: User B tries to edit `title` or `status` of User A's item -> `PERMISSION_DENIED`.
8. **Terminal State Bypass**: User A tries to reopen an item whose `status == 'entregado'` -> `PERMISSION_DENIED`.
9. **Orphaned / Non-Atomic Claim**: User B creates `/items/item1/claims/c1` without incrementing `/items/item1.claimCount` -> `PERMISSION_DENIED` (`getAfter`).
10. **PII Leak via Claim Read**: User C (neither claimant nor item reporter nor admin) reads `/items/item1/claims/c1` -> `PERMISSION_DENIED`.
11. **Self-Approval of Claim**: Claimant updates their own claim `status` from `pendiente` to `aprobada` -> `PERMISSION_DENIED`.
12. **Privilege Escalation on Profile**: User creates `/users/uid1` with `role: 'admin'` -> `PERMISSION_DENIED`.
