import { prisma } from "../config/prisma.js";

function semMongoId({ mongoId, ...obra }) {
  return obra;
}

function comHistorico(dados) {
  const { historico, ...resto } = dados;
  if (historico === undefined) return resto;
  return { ...resto, historico: { set: historico } };
}

export async function findAll() {
  const obras = await prisma.obra.findMany();
  return obras.map(semMongoId);
}

export async function findById(id) {
  const obra = await prisma.obra.findUnique({ where: { id } });
  return obra ? semMongoId(obra) : null;
}

export async function create(payload) {
  const ultima = await prisma.obra.findFirst({
    orderBy: { id: 'desc' },
    select: { id: true }
  });
  const obra = await prisma.obra.create({
    data: comHistorico({ id: ultima ? ultima.id + 1 : 1, ...payload })
  });
  return semMongoId(obra);
}

export async function update(id, payload) {
  const { id: _ignorado, ...dados } = payload;
  const obra = await prisma.obra.update({
    where: { id },
    data: comHistorico(dados)
  });
  return semMongoId(obra);
}

export async function saveAll(lista) {
  const ids = lista.map(obra => obra.id);
  await prisma.$transaction([
    prisma.obra.deleteMany({ where: { id: { notIn: ids } } }),
    ...lista.map(obra => {
      const { id, ...dados } = obra;
      return prisma.obra.upsert({
        where: { id },
        update: comHistorico(dados),
        create: comHistorico(obra)
      });
    })
  ]);
}