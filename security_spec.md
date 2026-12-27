# Security Specification — Gita Darshan Firestore Rules

## 1. Data Invariants
- Every user profile document at `/users/{userId}` can only be read, created, or updated by its authenticated, email-verified owner (`request.auth.uid == userId`).
- PII (`email`) lives inside `/users/{userId}` and is never readable by any other authenticated user or unauthenticated caller.
- Every progress document at `/users/{userId}/progress/{verseId}` and bookmark document at `/users/{userId}/bookmarks/{verseId}` requires a matching parent `/users/{userId}` document (`exists(...)` Master Gate) and enforces `userId == request.auth.uid`.
- All `list` queries on subcollections explicitly check `resource.data.userId == request.auth.uid`.
- Immutable fields (`uid`, `createdAt`, `userId`, `verseId`, `chapter`, `verse`, `savedAt`) cannot change during updates.
- All timestamps (`createdAt`, `updatedAt`, `readAt`, `savedAt`) must equal `request.time`.
- All string IDs and text fields carry strict `.size()` and regex bounds matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user profile read**: User B calls `get /users/userA` (PII leak attempt).
2. **Cross-user profile write**: User B calls `create /users/userA` with `uid: "userB"`.
3. **Unverified email spoofing**: Caller with `email_verified: false` tries to create `/users/userA`.
4. **Shadow field injection on profile create**: Owner sends `isAdmin: true` along with valid `UserProfile` fields.
5. **Shadow field injection on bookmark update**: Owner updates bookmark note with extra field `role: "admin"`.
6. **Immutable field mutation**: Owner tries to change `createdAt` or `uid` on `/users/userA`.
7. **Forged client timestamp**: Owner creates progress with `readAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **Invalid verse chapter range**: Owner creates `/users/userA/progress/19_1` with `chapter: 19`.
9. **ID poisoning attack**: Owner tries to write `/users/userA/bookmarks/` + 500-char random ID.
10. **Value poisoning on bookmark note**: Owner updates `note` with a 2,000-character string (> 500 maxLength).
11. **Orphaned subcollection write**: User tries to create `/users/userA/progress/1_1` before `/users/userA` exists.
12. **Blanket list query**: User B runs `list /users/userA/bookmarks` without owning `userA`.
