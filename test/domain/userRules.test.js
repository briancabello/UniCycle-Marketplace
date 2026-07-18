import assert from 'node:assert/strict';
import test from 'node:test';
import {
    STAFF_PERMISSIONS,
    STAFF_ROLES,
    effectiveStaffRole,
    hasStaffPermission,
    isCampusEmailAddress
} from '../../src/domain/users/userRules.js';

test('campus email classification accepts only well-formed addresses ending in .edu', () => {
    assert.equal(isCampusEmailAddress('student@university.edu'), true);
    assert.equal(isCampusEmailAddress(' Student@dept.university.edu '), true);

    assert.equal(isCampusEmailAddress('student@campus.local'), false);
    assert.equal(isCampusEmailAddress('student@company.com'), false);
    assert.equal(isCampusEmailAddress('student@university.edu.example.com'), false);
    assert.equal(isCampusEmailAddress('not-an-email.edu'), false);
    assert.equal(isCampusEmailAddress('student@.edu'), false);
    assert.equal(isCampusEmailAddress('student@university..edu'), false);
    assert.equal(isCampusEmailAddress(null), false);
});

test('staff classifications enforce least privilege below the existing admin role', () => {
    const supportAgent = { role: 'admin', staffRole: STAFF_ROLES.SUPPORT_AGENT };
    const moderator = { role: 'admin', staffRole: STAFF_ROLES.MODERATOR };
    const senior = { role: 'admin', staffRole: STAFF_ROLES.SENIOR_MODERATOR };

    assert.equal(hasStaffPermission(supportAgent, STAFF_PERMISSIONS.MANAGE_SUPPORT), true);
    assert.equal(hasStaffPermission(supportAgent, STAFF_PERMISSIONS.VIEW_REPORTS), false);
    assert.equal(hasStaffPermission(moderator, STAFF_PERMISSIONS.ENFORCE_REVERSIBLE), true);
    assert.equal(hasStaffPermission(moderator, STAFF_PERMISSIONS.ENFORCE_PERMANENT), false);
    assert.equal(hasStaffPermission(senior, STAFF_PERMISSIONS.REVIEW_APPEALS), true);
    assert.equal(hasStaffPermission(senior, STAFF_PERMISSIONS.MANAGE_CATEGORIES), false);
    assert.equal(hasStaffPermission({ role: 'student' }, STAFF_PERMISSIONS.VIEW_SUPPORT), false);
});

test('legacy admins safely backfill to administrator behavior', () => {
    const legacyAdmin = { role: 'admin', staffRole: null };
    assert.equal(effectiveStaffRole(legacyAdmin), STAFF_ROLES.ADMINISTRATOR);
    assert.equal(hasStaffPermission(legacyAdmin, STAFF_PERMISSIONS.MANAGE_STAFF), true);
    assert.equal(hasStaffPermission(legacyAdmin, STAFF_PERMISSIONS.MANAGE_CATEGORIES), true);
});
