# Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Authentication & Verification Invariant**: Every read and write operation requires a signed-in user (`request.auth != null`) with a verified email (`request.auth.token.email_verified == true`).
2. **Master Gate Invariant**: Sub-resources (`/projects/{projectId}/equipment/{equipmentId}` and `/projects/{projectId}/documents/{documentId}`) cannot be created, read (`get`), updated, or deleted unless the parent `/projects/{projectId}` document exists and its `ownerId` equals `request.auth.uid`.
3. **Identity & Immutability Invariant**: `ownerId` must equal `request.auth.uid` on creation and cannot be changed during updates. Document `id`, `projectId`, and `createdAt` are immutable after creation.
4. **Temporal Integrity Invariant**: `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on every update.
5. **Terminal State Lock Invariant**: Once a `Project` reaches `status == 'Approved'`, no further updates are permitted.
6. **Strict Schema & Size Invariant**: Every entity enforces `hasAll` and `hasOnly` key allowlists, regex ID validation (`^[a-zA-Z0-9_\-]+$`), and strict string `.size()` boundaries.

## 2. The "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Creating `/projects/proj-001` with `auth = null`.
2. **Unverified Email Spoof**: Creating `/projects/proj-001` with `email_verified = false`.
3. **Owner Identity Spoofing**: Creating `/projects/proj-001` where `ownerId = "victim-uid"` while authenticated as `"attacker-uid"`.
4. **Shadow / Ghost Field Injection**: Creating or updating `/projects/proj-001` with an extra key `isAdmin: true`.
5. **Path ID Poisoning**: Creating `/projects/invalid$id!with*bad^chars` that fails `^[a-zA-Z0-9_\-]+$`.
6. **Denial-of-Wallet Oversized String**: Creating `/projects/proj-001` with `projectName` exceeding 200 characters.
7. **Client Timestamp Forgery**: Creating `/projects/proj-001` with a past/future `createdAt` instead of `request.time`.
8. **Orphaned Subcollection Write**: Creating `/projects/non-existent-proj/equipment/eq-001` where parent project does not exist or belongs to another user.
9. **Terminal State Bypass**: Updating `/projects/proj-001` after `existing().status == 'Approved'`.
10. **Immutable Field Mutation**: Updating `/projects/proj-001` to change `ownerId` or `createdAt`.
11. **Value Poisoning on Update**: Updating `/projects/proj-001/documents/doc-001` with `fileType: 'EXE'` (violating `['PDF', 'Word', 'Excel']`).
12. **Blanket List Scraping**: Listing `/projects` without filtering `where('ownerId', '==', request.auth.uid)`.
