import { prisma } from '../src/config/prisma.js';

const h = (nota, data) => ({ nota, data });

const obras = [
  { titulo: 'Frieren', tipo: 'anime', totalUnidades: 28, progresso: 12, favorito: true, nota: 9,
    historico: [h(8, '2026-10-10T20:00:00.000Z'), h(9, '2026-10-20T22:10:00.000Z')] },
  { titulo: 'Vagabond', tipo: 'manga', totalUnidades: 327, progresso: 150, favorito: false, nota: null,
    historico: [] },
  { titulo: 'Attack On Titan', tipo: 'anime', totalUnidades: 97, progresso: 83, favorito: true, nota: 10,
    historico: [h(10, '2026-11-06T12:15:39.321Z')] },
  { titulo: 'Dragon Ball Z', tipo: 'anime', totalUnidades: 100, progresso: 50, favorito: false, nota: 8,
    historico: [h(8, '2026-11-06T12:24:53.482Z')] },
  { titulo: 'Naruto', tipo: 'anime', totalUnidades: 220, progresso: 10, favorito: false, nota: null,
    historico: [] },
  { titulo: 'Death Note', tipo: 'anime', totalUnidades: 37, progresso: 37, favorito: true, nota: 10,
    historico: [h(9, '2026-09-02T18:30:00.000Z'), h(10, '2026-09-15T21:00:00.000Z')] },
  { titulo: 'Fullmetal Alchemist: Brotherhood', tipo: 'anime', totalUnidades: 64, progresso: 20, favorito: false, nota: 9,
    historico: [h(9, '2026-10-01T19:45:00.000Z')] },
  { titulo: 'Cowboy Bebop', tipo: 'anime', totalUnidades: 26, progresso: 26, favorito: false, nota: 8,
    historico: [h(8, '2026-08-12T22:00:00.000Z')] },
  { titulo: 'One Piece', tipo: 'manga', totalUnidades: null, progresso: 420, favorito: false, nota: 9,
    historico: [h(9, '2026-07-21T14:20:00.000Z')] },
  { titulo: 'Berserk', tipo: 'manga', totalUnidades: 364, progresso: 120, favorito: true, nota: 10,
    historico: [h(10, '2026-10-30T23:10:00.000Z')] },
  { titulo: 'Chainsaw Man', tipo: 'manga', totalUnidades: null, progresso: 95, favorito: false, nota: null,
    historico: [] },
  { titulo: 'Monster', tipo: 'manga', totalUnidades: 162, progresso: 40, favorito: false, nota: 9,
    historico: [h(9, '2026-11-10T16:05:00.000Z')] },
];

try {
  await prisma.obra.deleteMany();
  for (const obra of obras) {
    await prisma.obra.create({ data: { ...obra, deletedAt: null } });
  }
  console.log(`Seed concluído: ${obras.length} obras inseridas.`);
} catch (erro) {
  console.error(`Falha no seed: ${erro.message}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}