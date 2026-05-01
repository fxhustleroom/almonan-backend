"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new client_1.PrismaClient();
async function main() {
    const adminEmail = 'admin@almonan.edu';
    const adminPass = 'Admin@12345';
    const adminPasswordHash = await bcrypt.hash("Admin123@", 10);
    const admin = await prisma.user.upsert({
        where: { email: adminEmail },
        create: { fullName: 'Almonan Admin', email: adminEmail, phone: '+2348000000000', passwordHash: adminPasswordHash, role: client_1.UserRole.ADMIN },
        update: {},
    });
    const staffEmail = 'lecturer@almonan.edu';
    const staffHash = await bcrypt.hash('Lecturer@12345', 10);
    const staffUser = await prisma.user.upsert({
        where: { email: staffEmail },
        create: { fullName: 'Dr. Amina Yusuf', email: staffEmail, phone: '+2348000000001', passwordHash: staffHash, role: client_1.UserRole.STAFF },
        update: {},
    });
    const staffProfile = await prisma.staffProfile.upsert({
        where: { userId: staffUser.id },
        create: { userId: staffUser.id, staffRole: 'LECTURER', isActive: true },
        update: {},
    });
    const studentEmail = 'student@almonan.edu';
    const studentHash = await bcrypt.hash('Student@12345', 10);
    const student = await prisma.user.upsert({
        where: { email: studentEmail },
        create: { fullName: 'Kelechi Okafor', email: studentEmail, phone: '+2348000000002', passwordHash: studentHash, role: client_1.UserRole.STUDENT_ONLINE },
        update: {},
    });
    const course = await prisma.course.create({
        data: {
            title: 'Introduction to Web Development',
            description: 'Learn HTML, CSS, JavaScript and build your first portfolio website.',
            category: 'Technology',
            level: 'Beginner',
            price: 5000,
            currency: 'NGN',
            isFree: false,
            published: true,
            instructorId: staffProfile.id,
            modules: {
                create: [
                    {
                        title: 'Getting Started',
                        order: 1,
                        lessons: {
                            create: [
                                { title: 'Welcome & Setup', type: 'VIDEO', contentUrl: 'https://cdn.example.com/lesson/welcome.mp4', durationMinutes: 10, published: true, order: 1 },
                                { title: 'HTML Basics', type: 'PDF', contentUrl: 'https://cdn.example.com/lesson/html.pdf', published: true, order: 2 },
                            ],
                        },
                    },
                    {
                        title: 'Build Project',
                        order: 2,
                        lessons: {
                            create: [
                                { title: 'CSS Layouts', type: 'TEXT', contentUrl: 'https://cdn.example.com/lesson/css.html', published: true, order: 1 },
                            ],
                        },
                    },
                ],
            },
        },
    });
    const mod1 = await prisma.module.findFirstOrThrow({ where: { courseId: course.id, order: 1 } });
    await prisma.quiz.create({
        data: {
            moduleId: mod1.id,
            title: 'Module 1 Quiz',
            timeLimitMinutes: 10,
            attemptsAllowed: 2,
            passMarkPercent: 60,
            questions: {
                create: [
                    { text: 'HTML stands for?', type: 'MCQ', options: ['HyperText Markup Language', 'HighText Machine Language', 'Home Tool Markup Language'], correctAnswer: 'HyperText Markup Language', order: 1 },
                    { text: 'CSS is used for?', type: 'MCQ', options: ['Styling', 'Database', 'Networking'], correctAnswer: 'Styling', order: 2 },
                ],
            },
        },
    });
    await prisma.libraryBook.create({
        data: {
            title: 'Beginner Web Handbook',
            author: 'Almonan Library',
            type: 'free',
            visibility: 'library',
            fileUrl: 'https://cdn.example.com/books/web-handbook.pdf',
            coverUrl: 'https://cdn.example.com/books/web-handbook.png',
            published: true,
        },
    });
    await prisma.storeProduct.create({
        data: {
            title: 'JavaScript Practice Workbook',
            author: 'Almonan Press',
            description: 'Exercises and projects for JavaScript learners.',
            price: 2500,
            currency: 'NGN',
            fileUrl: 'https://cdn.example.com/store/js-workbook.pdf',
            coverUrl: 'https://cdn.example.com/store/js-workbook.png',
            active: true,
        },
    });
    console.log('Seed complete.');
    console.log('Admin login:', adminEmail, adminPass);
    console.log('Staff login:', staffEmail, 'Lecturer@12345');
    console.log('Student login:', studentEmail, 'Student@12345');
}
main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
//# sourceMappingURL=seed.js.map