import { Injectable, NotFoundException } from '@nestjs/common';
import { MatchStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMatchDto } from './dto/create-match.dto';
import { withClock } from './live/match-clock';
import { UpdateMatchDto } from './dto/update-match.dto';
import { MatchLiveService } from './live/match-live.service';

@Injectable()
export class MatchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly matchLive: MatchLiveService,
  ) {}

  async create(createMatchDto: CreateMatchDto) {
    const {
      scheduledAt,
      tournamentSportId,
      homeTeamId,
      awayTeamId,
      winnerTeamId,
      tableOfficialId,
      ...data
    } = createMatchDto;

    return this.prisma.match.create({
      data: {
        ...data,
        scheduledAt: new Date(scheduledAt),
        tournamentSport: { connect: { id: tournamentSportId } },
        ...(homeTeamId && { homeTeam: { connect: { id: homeTeamId } } }),
        ...(awayTeamId && { awayTeam: { connect: { id: awayTeamId } } }),
        ...(winnerTeamId && { winnerTeam: { connect: { id: winnerTeamId } } }),
        ...(tableOfficialId && {
          tableOfficial: { connect: { id: tableOfficialId } },
        }),
      },
      include: {
        tournamentSport: {
          include: {
            sport: true,
            tournament: true,
          },
        },
        homeTeam: { include: { athletics: true } },
        awayTeam: { include: { athletics: true } },
        winnerTeam: { include: { athletics: true } },
      },
    });
  }

  async findAll() {
    const matches = await this.prisma.match.findMany({
      where: { deletedAt: null },
      include: {
        tournamentSport: {
          include: {
            sport: true,
            tournament: true,
          },
        },
        homeTeam: { include: { athletics: true } },
        awayTeam: { include: { athletics: true } },
        winnerTeam: { include: { athletics: true } },
        events: { where: { deletedAt: null } },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    return matches.map(withClock);
  }

  async findOne(id: number) {
    const match = await this.prisma.match.findFirst({
      where: { id, deletedAt: null },
      include: {
        tournamentSport: {
          include: {
            sport: true,
            tournament: true,
          },
        },
        homeTeam: { include: { athletics: true } },
        awayTeam: { include: { athletics: true } },
        winnerTeam: { include: { athletics: true } },
        events: {
          include: {
            user: true,
            team: true,
          },
        },
      },
    });

    if (!match) {
      throw new NotFoundException(`Partida com ID ${id} não encontrada.`);
    }

    return match;
  }

  async update(id: number, updateMatchDto: UpdateMatchDto) {
    const current = await this.findOne(id);
    const {
      scheduledAt,
      tournamentSportId,
      homeTeamId,
      awayTeamId,
      winnerTeamId,
      tableOfficialId,
      ...data
    } = updateMatchDto;

    // Mudou horário ou local de um jogo que ainda não começou: guarda o valor anterior para o aviso no front
    const newDate = scheduledAt ? new Date(scheduledAt) : undefined;
    const dateChanged =
      !!newDate && newDate.getTime() !== current.scheduledAt.getTime();
    const courtChanged =
      data.locationCourt !== undefined &&
      data.locationCourt !== current.locationCourt;
    const scheduleChange =
      (dateChanged || courtChanged) && current.status === MatchStatus.SCHEDULED
        ? {
            previousScheduledAt: current.scheduledAt,
            previousLocationCourt: current.locationCourt,
            scheduleChangedAt: new Date(),
          }
        : {};

    await this.prisma.match.update({
      where: { id },
      data: {
        ...data,
        ...scheduleChange,
        ...(newDate && { scheduledAt: newDate }),
        ...(tournamentSportId && {
          tournamentSport: { connect: { id: tournamentSportId } },
        }),
        ...(homeTeamId && { homeTeam: { connect: { id: homeTeamId } } }),
        ...(awayTeamId && { awayTeam: { connect: { id: awayTeamId } } }),
        ...(winnerTeamId && { winnerTeam: { connect: { id: winnerTeamId } } }),
        ...(tableOfficialId && {
          tableOfficial: { connect: { id: tableOfficialId } },
        }),
      },
    });

    // Avisa na hora todo mundo que está com a home/painel aberto (antes a mudança só aparecia ao recarregar)
    return this.matchLive.publish(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.match.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
