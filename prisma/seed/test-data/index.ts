import type { PrismaClient } from 'generated/prisma/client';

import {
    seedParent,
    seedMember,
    seedStudents,
    seedSkills,
    seedBadges,
    seedLessons,
    seedComments,
    seedActivity,
} from './seeders';

export async function seedTestData(prisma: PrismaClient) {
    console.log('Seeding Yaqin demo data...');

    const parent = await seedParent(prisma);
    const member = await seedMember(prisma);

    const students = await seedStudents(prisma, parent.id);
    const skills = await seedSkills(prisma);
    const badges = await seedBadges(prisma);

    const lessons = await seedLessons(prisma, member.id, skills);

    await seedComments(prisma, students, lessons);
    await seedActivity(prisma, students, lessons, skills, badges);

    console.log('Yaqin demo data seeded successfully.');
}