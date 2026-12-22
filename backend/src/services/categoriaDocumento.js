// Tipo do documento pelo nome do arquivo, para documentos salvos como "Outros".
// (Mesmas regras de frontend/src/format.js.)
/** Tipo do documento pelo nome (para os salvos como "Outros"). null = não deu para saber. */
export function categoriaPeloNome(nome) {
  const t = String(nome ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/fgts|\bcrf\b/.test(t)) return 'fgts';
  if (/trabalhist|\bcndt\b|\bcdt\b/.test(t)) return 'trabalhista';
  if (/falenc|recuperacao judicial/.test(t)) return 'falencia';
  if (/federa|receita|pgfn|uniao/.test(t)) return 'certidao_federal';
  if (/municip|prefeitura/.test(t)) return 'certidao_municipal';
  if (/estadua|sefaz/.test(t)) return 'certidao_estadual';
  if (/cartao cnpj|comprovante.*cnpj|^cnpj\b/.test(t)) return 'cnpj';
  if (/contrato social|ccmei|microempreendedor|requerimento de empresario|ato constitutivo|estatuto social|alteracao contratual|consolidac|junta comercial|certidao simplificada/.test(t)) return 'contrato_social';
  if (/balanco|demonstrac.*contab/.test(t)) return 'balanco';
  if (/atestado|capacidade tecnica/.test(t)) return 'atestado_tecnico';
  if (/alvara|licenca de funcionamento|licenca sanitaria|vigilancia sanitaria/.test(t)) return 'alvara';
  if (/procuracao/.test(t)) return 'procuracao';
  if (/\bcrea\b|\bcrq\b|\bcau\b|conselho regional|anvisa/.test(t)) return 'registro_conselho';
  if (/\brg\b|\bcnh\b|identidade|documentos? (do|dos) socio/.test(t)) return 'documentos_socios';
  return null;
}
