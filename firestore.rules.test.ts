/**
 * Phase 0 Test Runner Specification for Firestore Security Rules
 * Verifies all Dirty Dozen payloads return PERMISSION_DENIED.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Project Creation',
    collectionPath: '/projects/proj-001',
    operation: 'create',
    auth: null,
    payload: { id: 'proj-001', ownerId: 'user-1', projectName: 'Test' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Write Attempt',
    collectionPath: '/projects/proj-001',
    operation: 'create',
    auth: { uid: 'user-1', email_verified: false },
    payload: { id: 'proj-001', ownerId: 'user-1', projectName: 'Test' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity Spoofing (ownerId mismatch)',
    collectionPath: '/projects/proj-001',
    operation: 'create',
    auth: { uid: 'attacker-1', email_verified: true },
    payload: { id: 'proj-001', ownerId: 'victim-1', projectName: 'Spoofed' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Update with Ghost Field',
    collectionPath: '/projects/proj-001',
    operation: 'update',
    auth: { uid: 'user-1', email_verified: true },
    payload: { projectName: 'Valid Name', ghostAdminFlag: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'ID Poisoning via Malformed Document ID',
    collectionPath: '/projects/bad$id*!',
    operation: 'create',
    auth: { uid: 'user-1', email_verified: true },
    payload: { id: 'bad$id*!', ownerId: 'user-1' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Oversized String Resource Exhaustion',
    collectionPath: '/projects/proj-001',
    operation: 'create',
    auth: { uid: 'user-1', email_verified: true },
    payload: { id: 'proj-001', ownerId: 'user-1', projectName: 'A'.repeat(500) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Forged Client Timestamp',
    collectionPath: '/projects/proj-001',
    operation: 'create',
    auth: { uid: 'user-1', email_verified: true },
    payload: { id: 'proj-001', ownerId: 'user-1', createdAt: '1999-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned Equipment Creation on Non-Existent Parent Project',
    collectionPath: '/projects/ghost-proj/equipment/eq-001',
    operation: 'create',
    auth: { uid: 'user-1', email_verified: true },
    payload: { id: 'eq-001', projectId: 'ghost-proj', ownerId: 'user-1' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Bypass on Approved Project',
    collectionPath: '/projects/proj-approved',
    operation: 'update',
    auth: { uid: 'user-1', email_verified: true },
    payload: { projectName: 'Mutated After Approval' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable ownerId Mutation on Update',
    collectionPath: '/projects/proj-001',
    operation: 'update',
    auth: { uid: 'user-1', email_verified: true },
    payload: { ownerId: 'user-2' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning on Document FileType Enum',
    collectionPath: '/projects/proj-001/documents/doc-001',
    operation: 'update',
    auth: { uid: 'user-1', email_verified: true },
    payload: { fileType: 'Executable' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-Tenant Document Read Attempt',
    collectionPath: '/projects/victim-proj/documents/doc-001',
    operation: 'get',
    auth: { uid: 'attacker-1', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
];
