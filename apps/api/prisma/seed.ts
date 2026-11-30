/**
 * Demo data for local development: `npm run db:seed`.
 * Every account uses the password below, so this must never run against a shared database.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../src/auth/password.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

// Deliberately not a common password: Chrome blocks the page with a "change your password"
// warning after signing in with one that appears in breach lists (e.g. `password123`).
const LOCAL_PASSWORD = 'Mezbon-demo-7Q4x';
const PASSWORD = process.env['SEED_PASSWORD'] || LOCAL_PASSWORD;

// The local password is published in the README. On a deployed demo the seed
// only runs with a private one, or anyone could sign in as the demo admin.
if (process.env['NODE_ENV'] === 'production' && !process.env['SEED_PASSWORD']) {
  throw new Error('In production the seed needs SEED_PASSWORD: it refuses to create accounts with the published demo password.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }) });

type Level = 'BASIC' | 'CONVERSATIONAL' | 'FLUENT' | 'NATIVE';

interface HostSeed {
  email: string;
  firstName: string;
  lastName: string;
  gender: 'MALE' | 'FEMALE';
  birthYear: number;
  city: string;
  bio: string;
  interests: string[];
  languages: [string, Level][];
  status?: 'APPROVED' | 'PENDING';
  /** A demo portrait from the web app's public/images/hosts. Real hosts upload their own. */
  photo: string;
  /**
   * A made-up track record, so a demo profile shows a rating, a response time
   * and "active now". The first real review replaces the rating with the real one.
   */
  demo?: { rating: number; reviews: number; respondsInMinutes: number; activeNow?: boolean };
}

const HOSTS: HostSeed[] = [
  {
    email: 'aziz@mezbon.local',
    demo: { rating: 4.92, reviews: 41, respondsInMinutes: 8, activeNow: true },
    photo: '/images/hosts/host-dilshod.webp',
    firstName: 'Aziz',
    lastName: 'Karimov',
    gender: 'MALE',
    birthYear: 1998,
    city: 'samarkand',
    bio: 'Architecture student, born two streets from the Registan. I will show you the courtyards and bakeries tour groups walk past.',
    interests: ['architecture', 'street food', 'photography'],
    languages: [['uz', 'NATIVE'], ['ru', 'FLUENT'], ['en', 'FLUENT']],
  },
  {
    email: 'dilnoza@mezbon.local',
    demo: { rating: 5, reviews: 27, respondsInMinutes: 12 },
    photo: '/images/hosts/host-aziza.webp',
    firstName: 'Dilnoza',
    lastName: 'Rashidova',
    gender: 'FEMALE',
    birthYear: 1996,
    city: 'samarkand',
    bio: 'I teach French and love the Siab bazaar. We can taste our way through it and finish with tea at my favourite chaikhana.',
    interests: ['bazaars', 'cooking', 'textiles'],
    languages: [['uz', 'NATIVE'], ['fr', 'FLUENT'], ['en', 'CONVERSATIONAL']],
  },
  {
    email: 'jamshid@mezbon.local',
    demo: { rating: 4.8, reviews: 15, respondsInMinutes: 25, activeNow: true },
    photo: '/images/hosts/host-berdaq.webp',
    firstName: 'Jamshid',
    lastName: 'Toshev',
    gender: 'MALE',
    birthYear: 1992,
    city: 'bukhara',
    bio: 'Third-generation coppersmith. Come and see the workshops of the old city, and try the hammer yourself if you like.',
    interests: ['crafts', 'history', 'tea'],
    languages: [['uz', 'NATIVE'], ['tg', 'NATIVE'], ['ru', 'FLUENT'], ['en', 'CONVERSATIONAL']],
  },
  {
    email: 'malika@mezbon.local',
    demo: { rating: 4.67, reviews: 9, respondsInMinutes: 40 },
    photo: '/images/hosts/host-madina.webp',
    firstName: 'Malika',
    lastName: 'Yusupova',
    gender: 'FEMALE',
    birthYear: 2001,
    city: 'tashkent',
    bio: 'Design student and metro enthusiast: Soviet mosaics, the Chorsu dome, new coffee places and the best plov in town.',
    interests: ['metro', 'modern art', 'coffee'],
    languages: [['uz', 'NATIVE'], ['ru', 'NATIVE'], ['en', 'FLUENT'], ['ko', 'BASIC']],
  },
  {
    email: 'sardor@mezbon.local',
    photo: '/images/hosts/host-sardor.webp',
    firstName: 'Sardor',
    lastName: 'Matyakubov',
    gender: 'MALE',
    birthYear: 1994,
    city: 'khiva',
    bio: 'I grew up inside Ichan-Kala. Sunrise from the walls, the quiet lanes behind the minarets, and dinner with my family if you wish.',
    interests: ['history', 'sunrise walks', 'family dinner'],
    languages: [['uz', 'NATIVE'], ['ru', 'FLUENT'], ['de', 'CONVERSATIONAL']],
  },
  {
    email: 'nodira@mezbon.local',
    photo: '/images/hosts/host-nodira.webp',
    firstName: 'Nodira',
    lastName: 'Ismoilova',
    gender: 'FEMALE',
    birthYear: 1999,
    city: 'bukhara',
    bio: 'Waiting for moderation: I guide friends of friends around the Jewish quarter and would love to do it for more people.',
    interests: ['hidden streets', 'music'],
    languages: [['uz', 'NATIVE'], ['en', 'FLUENT']],
    status: 'PENDING',
  },
];

async function main(): Promise<void> {
  const passwordHash = await hashPassword(PASSWORD);
  const now = new Date();

  await prisma.user.upsert({
    where: { email: 'admin@mezbon.local' },
    update: { passwordHash },
    create: { email: 'admin@mezbon.local', passwordHash, role: 'ADMIN', firstName: 'Admin', gender: 'MALE' },
  });
  await prisma.user.upsert({
    where: { email: 'guest@mezbon.local' },
    update: { passwordHash },
    create: {
      email: 'guest@mezbon.local',
      passwordHash,
      role: 'GUEST',
      firstName: 'Emma',
      gender: 'FEMALE',
      languages: { create: [{ code: 'en', level: 'NATIVE' }, { code: 'de', level: 'CONVERSATIONAL' }] },
    },
  });

  for (const [i, host] of HOSTS.entries()) {
    const profile = {
      bio: host.bio,
      interests: host.interests,
      city: host.city,
      telegram: host.firstName.toLowerCase(),
      verificationStatus: host.status ?? 'APPROVED',
      payoutCardToken: 'mock_card_seed',
      payoutCardLast4: String(1000 + i),
    } as const;
    const demo = host.demo;
    const record = {
      ratingAvg: demo?.rating ?? 0,
      ratingCount: demo?.reviews ?? 0,
      responseCount: demo ? demo.reviews : 0,
      responseTotalMinutes: demo ? demo.reviews * demo.respondsInMinutes : 0,
      // "Active now" normally lasts a few hours; a demo host stays active for a month after each seeding.
      activeNowUntil: demo?.activeNow ? new Date(now.getTime() + 30 * 24 * 3_600_000) : null,
    };

    await prisma.user.upsert({
      where: { email: host.email },
      update: { passwordHash, photoUrl: host.photo, hostProfile: { update: record } },
      create: {
        email: host.email,
        passwordHash,
        role: 'HOST',
        firstName: host.firstName,
        lastName: host.lastName,
        gender: host.gender,
        birthYear: host.birthYear,
        phone: `+99890555${String(1000 + i)}`,
        phoneVerifiedAt: now,
        photoUrl: host.photo,
        languages: { create: host.languages.map(([code, level]) => ({ code, level })) },
        hostProfile: { create: { ...profile, ...record } },
      },
    });
  }

  const shown = PASSWORD === LOCAL_PASSWORD ? PASSWORD : 'the value of SEED_PASSWORD';
  console.log(`Seeded 1 admin, 1 guest and ${HOSTS.length} hosts. Password for all of them: ${shown}`);
  console.log('  admin@mezbon.local · guest@mezbon.local · aziz@mezbon.local (host)');
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
