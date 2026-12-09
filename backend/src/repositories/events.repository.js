

export class EventsRepository{
    constructor(prisma)
    {
        this.prisma = prisma;
    }

    async getEventById(id)
    {
        return await this.prisma.domainEvent.findMany({ where: { aggregateId: id} });
    }
}