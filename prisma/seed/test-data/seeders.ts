import type { PrismaClient } from 'generated/prisma/client';
import { fakerAR as faker } from '@faker-js/faker';

import { TEST_ASSETS, parentData, studentsData, skillsData, badgesData, lessonDefinitions, learningScenarios } from './data';
import { generateUnit, generateLesson, generateQuestions } from './generators';

export async function seedParent(prisma: PrismaClient) {
    const parentUser = await prisma.user.upsert({
        where: { email: parentData.email },
        update: {
            name: parentData.name,
            role: 'PARENT',
            isVerified: true,
        },
        create: {
            ...parentData,
            role: 'PARENT',
            isVerified: true,
        },
    });

    return prisma.parent.upsert({
        where: { userId: parentUser.id },
        update: {},
        create: {
            userId: parentUser.id,
        },
    });
}

export async function seedMember(prisma: PrismaClient) {
    const memberUser = await prisma.user.upsert({
        where: { email: 'author@test.com' },
        update: {
            name: 'Yaqin Content Author',
            role: 'MEMBER',
            isVerified: true,
        },
        create: {
            name: 'Yaqin Content Author',
            email: 'author@test.com',
            password: 'taha2005',
            role: 'MEMBER',
            isVerified: true,
        },
    });
    //
    return prisma.member.upsert({
        where: { userId: memberUser.id },
        update: {
            target: 'General Education',
        },
        create: {
            userId: memberUser.id,
            target: 'General Education',
        },
    });
}

export async function seedStudents(prisma: PrismaClient, parentId: string) {
    const students = [];

    for (const data of studentsData) {
        const student = await prisma.student.upsert({
            where: { code: data.code },
            update: {
                parentId,
                fullName: data.name,
                gradeCode: data.gradeCode,
                semester: 1,
                wilaya: data.wilaya,
                schoolName: data.schoolName,
                dateOfBirth: data.dateOfBirth,
                imagePath: TEST_ASSETS.studentPfp,
            },
            create: {
                code: data.code,
                parentId,
                fullName: data.name,
                gradeCode: data.gradeCode,
                semester: 1,
                wilaya: data.wilaya,
                schoolName: data.schoolName,
                dateOfBirth: data.dateOfBirth,
                imagePath: TEST_ASSETS.studentPfp,
            },
        });

        students.push(student);
    }

    return students;
}

export async function seedSkills(prisma: PrismaClient) {
    const skills = new Map<string, string>();

    for (const data of skillsData) {
        const skill = await prisma.skill.upsert({
            where: {
                name_target: {
                    name: data.name,
                    target: data.target,
                },
            },
            update: {
                description: data.description,
                status: 'PUBLISHED',
            },
            create: {
                name: data.name,
                target: data.target,
                description: data.description,
                status: 'PUBLISHED',
            },
        });

        skills.set(skill.name, skill.id);
    }

    return skills;
}

export async function seedBadges(prisma: PrismaClient) {
    const badges = new Map<string, string>();

    for (const data of badgesData) {
        const badge = await prisma.badge.upsert({
            where: { name: data.name },
            update: {
                description: data.description,
                xpReward: data.xpReward,
            },
            create: {
                name: data.name,
                description: data.description,
                xpReward: data.xpReward,
            },
        });

        badges.set(badge.name, badge.id);
    }

    return badges;
}

export async function seedLessons(prisma: PrismaClient, memberId: string, skills: Map<string, string>) {
    const createdLessons = [];

    for (const definition of lessonDefinitions) {
        const module = await prisma.module.findUniqueOrThrow({
            where: { code: definition.moduleCode },
        });

        const unitData = generateUnit();

        const unit = await prisma.unit.upsert({
            where: {
                gradeCode_moduleCode_semester_order: {
                    gradeCode: '4AP',
                    moduleCode: definition.moduleCode,
                    semester: 1,
                    order: definition.unitOrder,
                },
            },
            update: {
                title: unitData.title,
                description: unitData.description,
            },
            create: {
                gradeCode: '4AP',
                moduleCode: definition.moduleCode,
                semester: 1,
                order: definition.unitOrder,
                title: unitData.title,
                description: unitData.description,
            },
        });

        const lessonData = generateLesson();

        const lesson = await prisma.lesson.upsert({
            where: {
                unitId_order: {
                    unitId: unit.id,
                    order: definition.lessonOrder,
                },
            },
            update: {
                memberId,
                title: lessonData.title,
                description: lessonData.description,
                content: lessonData.content,
                difficulty: lessonData.difficulty,
                xp: lessonData.xp,
                minPresent: lessonData.minPresent,
                status: 'PUBLISHED',
            },
            create: {
                unitId: unit.id,
                memberId,
                title: lessonData.title,
                description: lessonData.description,
                content: lessonData.content,
                difficulty: lessonData.difficulty,
                xp: lessonData.xp,
                minPresent: lessonData.minPresent,
                status: 'PUBLISHED',
                order: definition.lessonOrder,
            },
        });

        createdLessons.push(lesson);

        const skillId = skills.get(definition.skillName);

        if (!skillId) {
            throw new Error(`Skill not found: ${definition.skillName}`);
        }

        await prisma.lessonSkill.upsert({
            where: {
                lessonId_skillId: {
                    lessonId: lesson.id,
                    skillId,
                },
            },
            update: {},
            create: {
                lessonId: lesson.id,
                skillId,
            },
        });

        const questionsData = generateQuestions(5);

        for (const questionData of questionsData) {
            const question = await prisma.question.upsert({
                where: {
                    lessonId_order: {
                        lessonId: lesson.id,
                        order: questionData.order,
                    },
                },
                update: {
                    type: 'SINGLE_CHOICE',
                    question: questionData.question,
                    explanation: questionData.explanation,
                    correctAnswer: questionData.correctAnswer,
                },
                create: {
                    lessonId: lesson.id,
                    type: 'SINGLE_CHOICE',
                    question: questionData.question,
                    explanation: questionData.explanation,
                    correctAnswer: questionData.correctAnswer,
                    order: questionData.order,
                },
            });

            for (const [index, optionText] of questionData.options.entries()) {
                await prisma.questionOption.upsert({
                    where: {
                        questionId_order: {
                            questionId: question.id,
                            order: index + 1,
                        },
                    },
                    update: {
                        text: optionText,
                        isCorrect: optionText === questionData.correctAnswer,
                    },
                    create: {
                        questionId: question.id,
                        text: optionText,
                        isCorrect: optionText === questionData.correctAnswer,
                        order: index + 1,
                    },
                });
            }
        }

        // Attach the same demo resource key to each lesson.
        const existingResource = await prisma.lessonResource.findFirst({
            where: {
                lessonId: lesson.id,
                key: TEST_ASSETS.lessonResource,
            },
        });

        if (existingResource) {
            await prisma.lessonResource.update({
                where: { id: existingResource.id },
                data: { type: 'DOCUMENT' },
            });
        } else {
            await prisma.lessonResource.create({
                data: {
                    lessonId: lesson.id,
                    type: 'DOCUMENT',
                    key: TEST_ASSETS.lessonResource,
                },
            });
        }

        console.log(`Created: ${module.name} / ${lesson.title}`);
    }

    return createdLessons;
}

export async function seedComments(prisma: PrismaClient, students: { code: string }[], lessons: { id: string }[]) {
    for (const student of students) {
        for (const lesson of lessons) {
            const existing = await prisma.comment.findFirst({
                where: {
                    studentCode: student.code,
                    lessonId: lesson.id,
                },
            });

            if (!existing) {
                await prisma.comment.create({
                    data: {
                        studentCode: student.code,
                        lessonId: lesson.id,
                        content: faker.lorem.sentences(2),
                    },
                });
            }
        }
    }
}

export async function seedActivity(prisma: PrismaClient, students: { code: string }[], lessons: { id: string; xp: number }[],
    skills: Map<string, string>, badges: Map<string, string>,
) {
    for (const student of students) {
        const scenarios = learningScenarios[student.code];

        if (!scenarios) {
            throw new Error(`Missing learning scenario for ${student.code}`);
        }

        for (let index = 0; index < lessons.length; index++) {
            const lesson = lessons[index]!;
            const scenario = scenarios[index]!;

            if (scenario === 'NOT_STARTED') continue;

            const isCompleted = scenario === 'COMPLETED';
            const isFailed = scenario === 'FAILED';

            const completedAt = isCompleted || isFailed
                ? new Date(Date.now() - (index + 1) * 86400000)
                : null;

            const attempt = await prisma.quizAttempt.upsert({
                where: {
                    studentCode_lessonId: {
                        studentCode: student.code,
                        lessonId: lesson.id,
                    },
                },
                update: {
                    status: isCompleted || isFailed
                        ? 'COMPLETED'
                        : 'IN_PROGRESS',
                    completedAt,
                },
                create: {
                    studentCode: student.code,
                    lessonId: lesson.id,
                    status: isCompleted || isFailed
                        ? 'COMPLETED'
                        : 'IN_PROGRESS',
                    completedAt,
                },
            });

            const questions = await prisma.question.findMany({
                where: { lessonId: lesson.id },
                include: { options: true },
                orderBy: { order: 'asc' },
            });

            for (let q = 0; q < questions.length; q++) {
                const question = questions[q]!;

                if (scenario === 'IN_PROGRESS' && q >= 2) continue;

                const correctOption = question.options.find(
                    option => option.isCorrect,
                );

                const incorrectOption = question.options.find(
                    option => !option.isCorrect,
                );

                if (!correctOption || !incorrectOption) {
                    throw new Error(`Invalid options for question ${question.id}`);
                }

                const shouldBeCorrect = isCompleted ? true : q === 0;
                const selectedOption = shouldBeCorrect
                    ? correctOption
                    : incorrectOption;

                await prisma.quizAnswer.upsert({
                    where: {
                        attemptId_questionId: {
                            attemptId: attempt.id,
                            questionId: question.id,
                        },
                    },
                    update: {
                        optionId: selectedOption.id,
                        isCorrect: selectedOption.isCorrect,
                    },
                    create: {
                        attemptId: attempt.id,
                        questionId: question.id,
                        optionId: selectedOption.id,
                        isCorrect: selectedOption.isCorrect,
                    },
                });
            }

            const progress = isCompleted ? 100 : isFailed ? 40 : 35;
            const progressStatus = isCompleted
                ? 'COMPLETED'
                : isFailed
                    ? 'FAILED'
                    : 'NOT_STARTED';

            await prisma.studentProgress.upsert({
                where: {
                    studentCode_lessonId: {
                        studentCode: student.code,
                        lessonId: lesson.id,
                    },
                },
                update: {
                    attemptId: attempt.id,
                    status: progressStatus,
                    progress,
                    completedAt,
                },
                create: {
                    studentCode: student.code,
                    lessonId: lesson.id,
                    attemptId: attempt.id,
                    status: progressStatus,
                    progress,
                    completedAt,
                },
            });

            if (isCompleted) {
                const existing = await prisma.xpTransaction.findFirst({
                    where: {
                        studentCode: student.code,
                        source: 'LESSON_COMPLETED',
                        referenceId: lesson.id,
                    },
                });

                if (!existing) {
                    await prisma.xpTransaction.create({
                        data: {
                            studentCode: student.code,
                            amount: lesson.xp,
                            source: 'LESSON_COMPLETED',
                            referenceId: lesson.id,
                        },
                    });
                }
            }
        }

        // Student skills
        for (let index = 0; index < lessonDefinitions.length; index++) {
            const definition = lessonDefinitions[index]!;
            const skillId = skills.get(definition.skillName);

            if (!skillId) continue;

            const scenario = scenarios[index];
            const completed = scenario === 'COMPLETED';
            const inProgress = scenario === 'IN_PROGRESS';

            await prisma.studentSkill.upsert({
                where: {
                    studentCode_skillId: {
                        studentCode: student.code,
                        skillId,
                    },
                },
                update: {
                    progress: completed ? 100 : inProgress ? 35 : 0,
                    totalLessons: 1,
                    remainingLessons: completed ? 0 : 1,
                },
                create: {
                    studentCode: student.code,
                    skillId,
                    progress: completed ? 100 : inProgress ? 35 : 0,
                    totalLessons: 1,
                    remainingLessons: completed ? 0 : 1,
                },
            });
        }

        // Student badges
        const completedCount = scenarios.filter(
            status => status === 'COMPLETED',
        ).length;

        const completedArabic = scenarios[0] === 'COMPLETED';

        for (const badgeData of badgesData) {
            if (completedCount < badgeData.requiredCompleted) continue;

            if (
                'requiresArabic' in badgeData &&
                badgeData.requiresArabic &&
                !completedArabic
            ) {
                continue;
            }

            const badgeId = badges.get(badgeData.name);
            if (!badgeId) continue;

            await prisma.studentBadge.upsert({
                where: {
                    studentCode_badgeId: {
                        studentCode: student.code,
                        badgeId,
                    },
                },
                update: {},
                create: {
                    studentCode: student.code,
                    badgeId,
                },
            });

            const existingReward = await prisma.xpTransaction.findFirst({
                where: {
                    studentCode: student.code,
                    source: 'BADGE_EARNED',
                    referenceId: badgeId,
                },
            });

            if (!existingReward) {
                await prisma.xpTransaction.create({
                    data: {
                        studentCode: student.code,
                        amount: badgeData.xpReward,
                        source: 'BADGE_EARNED',
                        referenceId: badgeId,
                    },
                });
            }
        }

        // Recalculate XP
        const xpResult = await prisma.xpTransaction.aggregate({
            where: { studentCode: student.code },
            _sum: { amount: true },
        });

        await prisma.student.update({
            where: { code: student.code },
            data: { xp: xpResult._sum.amount ?? 0 },
        });
    }
}