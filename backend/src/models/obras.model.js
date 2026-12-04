import { prisma } from "../config/prisma.js";

const ativas = { deletedAt: null };

function comHistorico(dados) {
  const { historico, ...resto } = dados;
  if (historico === undefined) return resto;
  return { ...resto, historico: { set: historico } };
}

function montarWhere({ tipo, favorito, q }) {
  const where = { ...ativas };
  if (tipo) where.tipo = tipo;
  if (favorito !== undefined) where.favorito = favorito;
  if (q) where.titulo = { contains: q, mode: 'insensitive' };
  return where;
}

export async function findPage({ tipo, favorito, q, orderBy, skip, take }) {
  const where = montarWhere({ tipo, favorito, q });
  const [data, total] = await Promise.all([
    prisma.obra.findMany({ where, orderBy, skip, take }),
    prisma.obra.count({ where })
  ]);
  return { data, total };
}

export async function findTitulos() {
  return prisma.obra.findMany({
    where: ativas,
    select: { id: true, titulo: true }
  });
}

export async function findById(id) {
  return prisma.obra.findUnique({ where: { id } });
}

export async function create(payload) {
  return prisma.obra.create({
    data: comHistorico({ ...payload, deletedAt: null })
  });
}

export async function update(id, dados) {
  return prisma.obra.update({
    where: { id },
    data: comHistorico(dados)
  });
}

export async function softDelete(id) {
  await prisma.obra.update({
    where: { id },
    data: { deletedAt: new Date().toISOString() }
  });
}

export async function remove(id) {
  await prisma.obra.delete({ where: { id } });
}