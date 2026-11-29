import { Injectable, NotFoundException } from '@nestjs/common';
import { TournamentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LiveEventsService } from '../live-events/live-events.service';
import { CreateOlympicRankingDto } from './dto/create-olympic-ranking.dto';
import { UpdateOlympicRankingDto } from './dto/update-olympic-ranking.dto';

@Injectable()
export class OlympicRankingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveEvents: LiveEventsService,
  ) {}

  // Avisa a home (SSE) que a classificação mudou, para ela recarregar sem o usuário dar F5
  private notify<T extends { tournamentId: number }>(ranking: T) {
    this.liveEvents.emit('ranking-update', {
      tournamentId: ranking.tournamentId,
    });
    return ranking;
  }

  // Sem tournamentId: usa o torneio em andamento (ou o mais recente), que é o que a home exibe
  async findCurrent() {
    const tournament =
      (await this.prisma.tournament.findFirst({
        where: { deletedAt: null, status: TournamentStatus.IN_PROGRESS },
        orderBy: { startDate: 'desc' },
      })) ??
      (await this.prisma.tournament.findFirst({
        where: { deletedAt: null },
        orderBy: { startDate: 'desc' },
      }));
    if (!tournament) return [];
    return this.findByTournament(tournament.id);
  }

  async upsert(dto: CreateOlympicRankingDto) {
    const {
      tournamentId,
      athleticsId,
      totalPoints = 0,
      goldCount = 0,
      silverCount = 0,
      bronzeCount = 0,
    } = dto;

    const ranking = await this.prisma.olympicRanking.upsert({
      where: {
        tournamentId_athleticsId: {
          tournamentId,
          athleticsId,
        },
      },
      update: {
        totalPoints,
        goldCount,
        silverCount,
        bronzeCount,
        deletedAt: null,
      },
      create: {
        tournament: { connect: { id: tournamentId } },
        athletics: { connect: { id: athleticsId } },
        totalPoints,
        goldCount,
        silverCount,
        bronzeCount,
      },
      include: {
        athletics: true,
        tournament: true,
      },
    });
    return this.notify(ranking);
  }

  findByTournament(tournamentId: number) {
    return this.prisma.olympicRanking.findMany({
      where: { tournamentId, deletedAt: null },
      include: { athletics: true },
      orderBy: [
        { totalPoints: 'desc' },
        { goldCount: 'desc' },
        { silverCount: 'desc' },
        { bronzeCount: 'desc' },
      ],
    });
  }

  async findOne(id: number) {
    const ranking = await this.prisma.olympicRanking.findFirst({
      where: { id, deletedAt: null },
      include: { athletics: true, tournament: true },
    });

    if (!ranking) {
      throw new NotFoundException(
        `Registro de ranking com ID ${id} não encontrado.`,
      );
    }

    return ranking;
  }

  async update(id: number, updateOlympicRankingDto: UpdateOlympicRankingDto) {
    await this.findOne(id);

    return this.notify(
      await this.prisma.olympicRanking.update({
        where: { id },
        data: updateOlympicRankingDto,
        include: { athletics: true },
      }),
    );
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.notify(
      await this.prisma.olympicRanking.update({
        where: { id },
        data: { deletedAt: new Date() },
      }),
    );
  }
}
