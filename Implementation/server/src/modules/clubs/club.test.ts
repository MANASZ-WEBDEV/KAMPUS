/**
 * KAMPUS Option A Integration Tests — Clubs, Positions & Two-Mode Faculty Event Approval
 *
 * Uses mongodb-memory-server + supertest — zero external dependencies.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import jwt from 'jsonwebtoken';
import { createApp } from '@/app';
import { Dept } from '@/models/dept.model';
import { User } from '@/models/user.model';
import { Club } from '@/models/club.model';
import { ClubMembership } from '@/models/clubMembership.model';
import { Event } from '@/models/event.model';
import { flushFeedCache } from '@/modules/events/event.service';
import { hashPassword } from '@/shared/utils';

let mongod: MongoMemoryServer;
const app = createApp();

const JWT_SECRET = process.env['JWT_SECRET'] ?? 'test-secret-32-chars-minimum-here!';

let deptId: string;
let adminToken: string;
let studentId: string;
let studentToken: string;
let seekerToken: string;
let coordFacultyId: string;
let coordFacultyToken: string;
let otherFacultyId: string;
let otherFacultyToken: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const dept = await Dept.create({
    code: 'CSE',
    name: 'Computer Science & Engineering',
    studentStrength: 200,
  });
  deptId = dept._id.toString();

  const passwordHash = await hashPassword('Pass@1234');

  const [admin, student, seeker, coordFaculty, otherFaculty] = await User.create([
    {
      enrollmentNo: 'ADM001',
      collegeId: 'COL-ADM1',
      name: 'Admin User',
      email: 'admin@test.edu',
      passwordHash,
      role: 'admin',
      department: deptId,
      status: 'active',
      emailVerified: true,
    },
    {
      enrollmentNo: 'STU001',
      collegeId: 'COL-STU1',
      name: 'Alice Student',
      email: 'alice@test.edu',
      passwordHash,
      role: 'student',
      department: deptId,
      year: 3,
      skills: ['React', 'TypeScript'],
      status: 'active',
      emailVerified: true,
    },
    {
      enrollmentNo: 'STU002',
      collegeId: 'COL-STU2',
      name: 'Bob Student',
      email: 'bob@test.edu',
      passwordHash,
      role: 'student',
      department: deptId,
      year: 3,
      status: 'active',
      emailVerified: true,
    },
    {
      enrollmentNo: 'FAC001',
      collegeId: 'COL-FAC1',
      name: 'Dr. Coordinator',
      email: 'coord@test.edu',
      passwordHash,
      role: 'faculty',
      department: deptId,
      status: 'active',
      emailVerified: true,
    },
    {
      enrollmentNo: 'FAC002',
      collegeId: 'COL-FAC2',
      name: 'Dr. Other',
      email: 'other@test.edu',
      passwordHash,
      role: 'faculty',
      department: deptId,
      status: 'active',
      emailVerified: true,
    },
  ]);

  studentId = student._id.toString();
  coordFacultyId = coordFaculty._id.toString();
  otherFacultyId = otherFaculty._id.toString();

  const makeToken = (user: { _id: mongoose.Types.ObjectId; role: string; name: string }) =>
    jwt.sign(
      { id: user._id.toString(), role: user.role, department: deptId, name: user.name, status: 'active' },
      JWT_SECRET,
      { expiresIn: '1h' },
    );

  adminToken = makeToken(admin);
  studentToken = makeToken(student);
  seekerToken = makeToken(seeker);
  coordFacultyToken = makeToken(coordFaculty);
  otherFacultyToken = makeToken(otherFaculty);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

afterEach(async () => {
  flushFeedCache();
  await Club.deleteMany({});
  await ClubMembership.deleteMany({});
  await Event.deleteMany({});
});

function futureIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe('Clubs, Multi-Club Positions & Two-Mode Event Approval (Option A)', () => {
  it('allows admin to create clubs and student to join multiple clubs verified by each club faculty coordinator', async () => {
    // Non-admin cannot create a club
    const nonAdminRes = await request(app)
      .post('/api/v1/clubs')
      .set('Authorization', `Bearer ${coordFacultyToken}`)
      .send({ name: 'ACM', code: 'ACM', departmentId: deptId, facultyCoordinatorId: coordFacultyId });
    expect(nonAdminRes.status).toBe(403);

    // Admin creates 2 clubs with different coordinators
    const club1Res = await request(app)
      .post('/api/v1/clubs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'ACM Student Chapter', code: 'ACM', departmentId: deptId, facultyCoordinatorId: coordFacultyId });
    expect(club1Res.status).toBe(201);

    const club2Res = await request(app)
      .post('/api/v1/clubs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Robotics Club', code: 'ROBO', departmentId: deptId, facultyCoordinatorId: otherFacultyId });
    expect(club2Res.status).toBe(201);

    const club1Id = club1Res.body.data._id;
    const club2Id = club2Res.body.data._id;

    // Student joins both clubs with distinct positions
    const join1 = await request(app)
      .post(`/api/v1/clubs/${club1Id}/memberships`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ position: 'Technical Lead', session: '2026-27' });
    expect(join1.status).toBe(201);
    expect(join1.body.data.status).toBe('pending');

    const join2 = await request(app)
      .post(`/api/v1/clubs/${club2Id}/memberships`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ position: 'Member', session: '2026-27' });
    expect(join2.status).toBe(201);

    // Wrong faculty cannot verify club1 membership
    const wrongVerify = await request(app)
      .patch(`/api/v1/clubs/memberships/${join1.body.data._id}/verify`)
      .set('Authorization', `Bearer ${otherFacultyToken}`)
      .send({ verdict: 'verified' });
    expect(wrongVerify.status).toBe(403);

    // Assigned coordinator verifies club1; otherFaculty verifies club2
    const ok1 = await request(app)
      .patch(`/api/v1/clubs/memberships/${join1.body.data._id}/verify`)
      .set('Authorization', `Bearer ${coordFacultyToken}`)
      .send({ verdict: 'verified' });
    expect(ok1.status).toBe(200);
    expect(ok1.body.data.status).toBe('verified');

    const ok2 = await request(app)
      .patch(`/api/v1/clubs/memberships/${join2.body.data._id}/verify`)
      .set('Authorization', `Bearer ${otherFacultyToken}`)
      .send({ verdict: 'verified' });
    expect(ok2.status).toBe(200);

    // Verified clubs appear on GET /users/me, GET /users/:id, and GET /people
    const meRes = await request(app).get('/api/v1/users/me').set('Authorization', `Bearer ${studentToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.verifiedClubs).toHaveLength(2);

    const pubRes = await request(app).get(`/api/v1/users/${studentId}`).set('Authorization', `Bearer ${seekerToken}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.verifiedClubs).toHaveLength(2);

    const peopleRes = await request(app).get('/api/v1/people?name=Alice').set('Authorization', `Bearer ${seekerToken}`);
    expect(peopleRes.status).toBe(200);
    expect(peopleRes.body.data.items[0].verifiedClubs).toHaveLength(2);
  });

  it('enforces club verification and two-mode faculty approval for student-posted club events with zero points', async () => {
    const clubRes = await request(app)
      .post('/api/v1/clubs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'ACM Student Chapter', code: 'ACM', departmentId: deptId, facultyCoordinatorId: coordFacultyId });
    const clubId = clubRes.body.data._id;

    // Unverified student cannot post a club event
    const unverifiedCreate = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'ACM Coding Sprint',
        type: 'hackathon',
        clubId,
        deadline: futureIso(5),
      });
    expect(unverifiedCreate.status).toBe(403);

    // Student joins and gets verified by coordinator
    const joinRes = await request(app)
      .post(`/api/v1/clubs/${clubId}/memberships`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ position: 'President' });
    await request(app)
      .patch(`/api/v1/clubs/memberships/${joinRes.body.data._id}/verify`)
      .set('Authorization', `Bearer ${coordFacultyToken}`)
      .send({ verdict: 'verified' });

    // Verified student creates event -> forced pending_approval
    const ev1Res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'ACM Winter Hack',
        type: 'hackathon',
        clubId,
        deadline: futureIso(7),
      });
    expect(ev1Res.status).toBe(201);
    expect(ev1Res.body.data.status).toBe('pending_approval');

    // Student cannot self-publish before faculty approval
    const selfPub = await request(app)
      .patch(`/api/v1/events/${ev1Res.body.data.id}/publish`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(selfPub.status).toBe(403);

    // Wrong faculty cannot approve
    const wrongApprove = await request(app)
      .patch(`/api/v1/events/${ev1Res.body.data.id}/approve`)
      .set('Authorization', `Bearer ${otherFacultyToken}`)
      .send({ mode: 'publish_now' });
    expect(wrongApprove.status).toBe(403);

    // Mode 1: Coordinator approves and publishes immediately
    const pubNowRes = await request(app)
      .patch(`/api/v1/events/${ev1Res.body.data.id}/approve`)
      .set('Authorization', `Bearer ${coordFacultyToken}`)
      .send({ mode: 'publish_now' });
    expect(pubNowRes.status).toBe(200);
    expect(pubNowRes.body.data.status).toBe('published');

    // Mode 2: Student submits second event -> faculty approves for student to publish -> student publishes
    const ev2Res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'ACM Workshop',
        type: 'workshop',
        clubId,
        deadline: futureIso(10),
      });
    expect(ev2Res.status).toBe(201);

    const allowPubRes = await request(app)
      .patch(`/api/v1/events/${ev2Res.body.data.id}/approve`)
      .set('Authorization', `Bearer ${coordFacultyToken}`)
      .send({ mode: 'allow_student_publish' });
    expect(allowPubRes.status).toBe(200);
    expect(allowPubRes.body.data.status).toBe('approved');

    const studentPubRes = await request(app)
      .patch(`/api/v1/events/${ev2Res.body.data.id}/publish`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentPubRes.status).toBe(200);
    expect(studentPubRes.body.data.status).toBe('published');

    // Option A: Analytics points for student remain 0 (no points from club memberships or student-posted events)
    const ptsRes = await request(app)
      .get('/api/v1/analytics/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(ptsRes.status).toBe(200);
    expect(ptsRes.body.data.totalPoints).toBe(0);
  });
});
