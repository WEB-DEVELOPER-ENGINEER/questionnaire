import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Add it to .env before seeding.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const samples = [
    {
      submissionId: `seed-${Date.now()}-1`,
      formData: JSON.stringify({
        firm_name: "Smith & Partners",
        primary_contact: "Jane Smith",
        practice_areas: ["personal_injury", "family_law"],
      }),
    },
    {
      submissionId: `seed-${Date.now()}-2`,
      formData: JSON.stringify({
        firm_name: "Doe Legal Group",
        primary_contact: "John Doe",
        practice_areas: ["corporate_law", "litigation"],
      }),
    },
    {
      submissionId: `seed-${Date.now()}-3`,
      formData: JSON.stringify({
        firm_name: "Acme Law",
        primary_contact: "Alex Johnson",
        practice_areas: ["immigration_law"],
      }),
    },
  ];

  for (const sample of samples) {
    const created = await prisma.submission.upsert({
      where: { submissionId: sample.submissionId },
      update: {},
      create: sample,
    });
    console.log(`Seeded submission ${created.submissionId}`);
  }

  const total = await prisma.submission.count();
  console.log(`Submissions in database: ${total}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
