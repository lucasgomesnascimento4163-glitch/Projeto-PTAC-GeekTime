const TIPOS = {
  400: 'validation_error',
  404: 'not_found',
  409: 'conflict'
};

export function erroFormat(status, message, details) {
  const corpo = { type: TIPOS[status] ?? 'internal_error', message };
  if (details !== undefined) corpo.details = details;
  return corpo;
}

export function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json(erroFormat(400, 'JSON inválido: corpo da requisição malformado'));
  }

  const status = err.status || err.statusCode || 500;

  if (status >= 500) {
    console.error(err);
    return res.status(500).json(erroFormat(500, 'Erro interno do servidor'));
  }

  res.status(status).json(erroFormat(status, err.message));
}