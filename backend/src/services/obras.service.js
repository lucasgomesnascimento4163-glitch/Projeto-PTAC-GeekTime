import * as obrasModel from "../models/obras.model.js";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const CAMPOS_ORDENAVEIS = ['titulo', 'tipo', 'totalUnidades', 'progresso', 'favorito', 'nota'];
const LIMITE_PADRAO = 10;
const LIMITE_MAXIMO = 100;

function serviceError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validarProgresso(obra) {
  if (obra.totalUnidades && obra.progresso > obra.totalUnidades) {
    throw serviceError(`progresso não pode passar do total (${obra.totalUnidades})`, 400);
  }
}

async function validarTituloUnico(titulo, idAtual) {
  const obras = await obrasModel.findTitulos();
  const repetido = obras.some(obra =>
    obra.id !== idAtual &&
    obra.titulo.toLowerCase() === titulo.toLowerCase()
  );
  if (repetido) throw serviceError('título já cadastrado', 409);
}

function inteiroPositivo(valor, padrao) {
  const numero = Number.parseInt(valor, 10);
  return Number.isInteger(numero) && numero > 0 ? numero : padrao;
}

function montarOrdenacao(sort) {
  const padrao = [{ id: 'asc' }];
  if (typeof sort !== 'string' || !sort) return padrao;

  const decrescente = sort.startsWith('-');
  const campo = decrescente ? sort.slice(1) : sort;
  if (!CAMPOS_ORDENAVEIS.includes(campo)) return padrao;

  return [{ [campo]: decrescente ? 'desc' : 'asc' }, { id: 'asc' }];
}

async function listar(filtros, query) {
  const page = inteiroPositivo(query.page, 1);
  const limit = Math.min(inteiroPositivo(query.limit, LIMITE_PADRAO), LIMITE_MAXIMO);
  const q = typeof query.q === 'string' ? query.q.trim() : '';

  const { data, total } = await obrasModel.findPage({
    ...filtros,
    q: q || undefined,
    orderBy: montarOrdenacao(query.sort),
    skip: (page - 1) * limit,
    take: limit
  });

  return {
    data,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
  };
}

export async function findAll(query = {}) {
  const tipo = typeof query.tipo === 'string' && query.tipo ? query.tipo : undefined;
  return listar({ tipo }, query);
}

export async function findFavoritas(query = {}) {
  return listar({ favorito: true }, query);
}

export async function findById(id) {
  if (!OBJECT_ID.test(id)) throw serviceError('Obra não encontrada', 404);
  const obra = await obrasModel.findById(id);
  if (!obra || obra.deletedAt) throw serviceError('Obra não encontrada', 404);
  return obra;
}

export async function createObra(payload) {
  await validarTituloUnico(payload.titulo);
  validarProgresso(payload);

  const historico = payload.nota
    ? [{ nota: payload.nota, data: new Date().toISOString() }]
    : [];

  return obrasModel.create({ ...payload, historico });
}

export async function updateObra(id, payload) {
  const obra = await findById(id);

  if (payload.titulo) await validarTituloUnico(payload.titulo, obra.id);
  validarProgresso({ ...obra, ...payload });

  const dados = { ...payload };
  if (payload.nota && payload.nota !== obra.nota) {
    dados.historico = [
      ...(obra.historico ?? []),
      { nota: payload.nota, data: new Date().toISOString() }
    ];
  }

  return obrasModel.update(obra.id, dados);
}

export async function removeObra(id, force = false) {
  const obra = await findById(id);

  if (force) {
    await obrasModel.remove(obra.id);
  } else {
    await obrasModel.softDelete(obra.id);
  }
};