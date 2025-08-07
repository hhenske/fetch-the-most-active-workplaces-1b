import { PrismaClient } from '@prisma/client';
import { Shift, Workplace } from '@prisma/client';


const prisma = new PrismaClient();

async function main() {
  // Step 1: Fetch all active workplaces
  const activeWorkplaces: { id: number; name: string }[] = await prisma.workplace.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  // Step 2: Group completed shifts by workplace
  type CompletedShiftGroup = {
    workplaceId: number;
    _count: { id: number };
  };

  const completedShiftCounts: CompletedShiftGroup[] = await prisma.shift.groupBy({
    by: ['workplaceId'],
    where: {
      status: 'completed',
      workplaceId: { in: activeWorkplaces.map((w: { id: number }) => w.id) },
    },
    _count: { id: true },
  });

  // Step 3: Map shift counts to workplace names
  const workplaceNameMap: Record<number, string> = Object.fromEntries(
    activeWorkplaces.map((w: { id: number; name: string }) => [w.id, w.name])
  );

  const workplaceStats = completedShiftCounts.map((group: CompletedShiftGroup) => ({
    name: workplaceNameMap[group.workplaceId],
    shifts: group._count.id,
  }));

  // Step 4: Sort and return top 3
  const top3 = workplaceStats
    .sort((a, b) => b.shifts - a.shifts)
    .slice(0, 3);

  console.log(top3);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
