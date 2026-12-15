/**
 * seed-clubs.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Idempotent seed script to populate core campus & universal clubs in KAMPUS.
 *
 * Usage:
 *   npx tsx scripts/seed-clubs.ts
 */

import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { Club } from '../src/models/club.model';
import { Dept } from '../src/models/dept.model';
import { User } from '../src/models/user.model';

const CLUB_SEEDS = [
  {
    code: 'GDSC',
    name: 'Google Developer Student Clubs (GDSC)',
    deptCodes: ['CSE', 'IT', 'CSIT'],
    description: 'Peer-to-peer developer community for Google technologies, web, cloud, and Android.',
  },
  {
    code: 'AWS',
    name: 'AWS Cloud Club',
    deptCodes: ['CSE', 'IT', 'CSIT'],
    description: 'Student-led cloud computing club focused on AWS architecture, DevOps, and serverless.',
  },
  {
    code: 'ACM',
    name: 'ACM Student Chapter',
    deptCodes: ['CSE', 'CSIT', 'IT'],
    description: 'Competitive programming, algorithms, research talks, and computing workshops.',
  },
  {
    code: 'ISM',
    name: 'ISM Innovation & Student Mentorship',
    deptCodes: ['CSE', 'ECE', 'ADMIN'],
    description: 'Interdisciplinary student mentorship, project incubation, and technical sessions.',
  },
  {
    code: 'ROTARACT',
    name: 'Rotaract Club',
    deptCodes: ['ADMIN', 'CSE'],
    description: 'Universal leadership, community service, and social impact club.',
  },
  {
    code: 'NSS',
    name: 'National Service Scheme (NSS)',
    deptCodes: ['ADMIN', 'CSE'],
    description: 'Universal campus volunteering, civic engagement, and outreach initiatives.',
  },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing in .env');

  await mongoose.connect(uri);

  const depts = await Dept.find({}).lean();
  if (depts.length === 0) throw new Error('No departments found in DB.');

  const staffUsers = await User.find({
    role: { $in: ['faculty', 'dept_head', 'admin'] },
    status: 'active',
  })
    .select('_id name role department')
    .lean();

  if (staffUsers.length === 0) {
    throw new Error('No active faculty/dept_head/admin users found in DB.');
  }

  for (const seed of CLUB_SEEDS) {
    const matchedDept =
      seed.deptCodes
        .map((c) => depts.find((d) => d.code.toUpperCase() === c))
        .find(Boolean) ?? depts[0]!;

    const matchedFaculty =
      staffUsers.find(
        (u) => u.role === 'faculty' && u.department?.toString() === matchedDept._id.toString(),
      ) ??
      staffUsers.find((u) => u.role === 'faculty') ??
      staffUsers[0]!;

    const res = await Club.findOneAndUpdate(
      { code: seed.code },
      {
        $setOnInsert: {
          name: seed.name,
          code: seed.code,
          department: matchedDept._id,
          facultyCoordinatorId: matchedFaculty._id,
          description: seed.description,
          isActive: true,
        },
      },
      { upsert: true, new: true },
    ).lean();

    console.log(
      `✓ ${res.code} (${res.name}) → Dept: ${matchedDept.code}, Coordinator: ${matchedFaculty.name}`,
    );
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Failed to seed clubs:', err);
  process.exit(1);
});
