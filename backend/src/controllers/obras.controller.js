import * as obrasService from "../services/obras.service.js";
import { toObraDTO } from "../dtos/obra.dto.js";

const comEnvelope = ({ data, meta }) => ({ data: data.map(toObraDTO), meta });

export async function createObra(req, res) {
  const obra = await obrasService.createObra(req.body);
  res.status(201).json(toObraDTO(obra));
}

export async function listObras(req, res) {
  res.json(comEnvelope(await obrasService.findAll(req.query)));
}

export async function listFavoritas(req, res) {
  res.json(comEnvelope(await obrasService.findFavoritas(req.query)));
}

export async function getObra(req, res) {
  const obra = await obrasService.findById(req.params.id);
  res.json(toObraDTO(obra));
}

export async function updateObra(req, res) {
  const obra = await obrasService.updateObra(req.params.id, req.body);
  res.json(toObraDTO(obra));
}

export async function deleteObra(req, res) {
  await obrasService.removeObra(req.params.id, req.query.force === 'true');
  res.status(204).end();
};