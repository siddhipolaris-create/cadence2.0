# Cadence Security Specification

## 1. Data Invariants
- All user data is strictly partitioned under `/users/{userId}/...`.
- Only the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may read, list, create, update, or delete records in their own subtree.
- Every document stores `ownerId` matching both the `{userId}` path wildcard and `request.auth.uid`, and `ownerId` is immutable on update.
- `createdAt` must equal `request.time` on create and remain unchanged on update; `updatedAt` must equal `request.time` on both create and update.
- Every string field enforces a strict `.size()` boundary matching `firebase-blueprint.json`.
- Document IDs must satisfy `^[a-zA-Z0-9_\-]+$` and `size() <= 128`.
- `list` queries explicitly validate `resource.data.ownerId == request.auth.uid`.
- No shadow/unknown fields are permitted on create (`keys().hasOnly(...)`) or update (`affectedKeys().hasOnly(...)`).
- Goal `milestones` array is strictly bounded (`size() <= 15`) with element type checks on the first item.
- All financial amounts and goal progress numbers are bounded (`>= 0 && <= 100000000`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-user read/write**: User B attempts to read `/users/{userA}/goals/g1` -> DENIED.
2. **Unverified email write**: Token has `email_verified: false` creating `/users/{uid}/routineBlocks/b1` -> DENIED.
3. **Identity spoofing (`ownerId`)**: User A sets `ownerId: "userB"` on `/users/{userA}/incomes/inc1` -> DENIED.
4. **Shadow field injection**: Create expense with extra `{ isAdmin: true }` -> DENIED.
5. **Immutable `createdAt` tampering**: Update routineBlock changing `createdAt` -> DENIED.
6. **Client-forged `updatedAt`**: Update goal with `updatedAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED.
7. **ID Poisoning**: Document ID of length 200 or containing `/` / `$` -> DENIED.
8. **Negative financial amount**: Create income with `amount: -5000` -> DENIED.
9. **Oversized string DoW**: Journal `passage` with 50,000 characters -> DENIED.
10. **Invalid enum value**: RoutineBlock with `priority: "P99"` -> DENIED.
11. **Unbounded milestones array**: Goal with 100 milestone objects -> DENIED.
12. **Blanket unauthenticated list**: Anonymous client lists `/users/{userA}/expenses` -> DENIED.
