export const brl = (v) =>
  v == null ? 'Não informado' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const dataHora = (s) =>
  s ? new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export const data = (s) => (s ? new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('pt-BR') : '—');

export function diasAte(s) {
  if (!s) return null;
  return Math.ceil((new Date(s) - Date.now()) / 86400000);
}

export const cnpj = (c) => String(c ?? '').replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');

export const ETAPAS = [
  { valor: 'triagem', nome: 'Triagem', cor: 'grey-7', icone: 'filter_alt' },
  { valor: 'analise', nome: 'Em análise', cor: 'blue-7', icone: 'manage_search' },
  { valor: 'proposta', nome: 'Proposta', cor: 'indigo-7', icone: 'edit_document' },
  { valor: 'disputa', nome: 'Disputa', cor: 'orange-8', icone: 'gavel' },
  { valor: 'ganho', nome: 'Ganho', cor: 'green-7', icone: 'emoji_events' },
  { valor: 'perdido', nome: 'Perdido', cor: 'red-7', icone: 'block' },
];
export const etapa = (v) => ETAPAS.find((e) => e.valor === v) ?? ETAPAS[0];

// Sites oficiais para emitir de novo, de graça, as certidões que saem pela internet.
export const EMITIR_DOC = {
  certidao_federal: { site: 'Receita Federal', url: 'https://servicos.receitafederal.gov.br/servico/certidoes/#/home' },
  fgts: { site: 'Caixa', url: 'https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf' },
  trabalhista: { site: 'TST', url: 'https://cndt-certidao.tst.jus.br/inicio.faces' },
  cnpj: { site: 'Receita Federal', url: 'https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp' },
};

/** Tipo provável pelo nome do documento (para quem cadastrou como "Outros"), ex.: "CND Fgts" → fgts. */
export function categoriaPeloNome(nome) {
  const t = String(nome ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/fgts|\bcrf\b/.test(t)) return 'fgts';
  if (/trabalhist|\bcndt\b|\bcdt\b/.test(t)) return 'trabalhista';
  if (/federa|receita|pgfn|uniao/.test(t)) return 'certidao_federal';
  if (/municip|prefeitura/.test(t)) return 'certidao_municipal';
  if (/estadua|sefaz/.test(t)) return 'certidao_estadual';
  if (/falenc|recuperacao judicial/.test(t)) return 'falencia';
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

export const CATEGORIAS_DOC = {
  certidao_federal: 'Certidão federal (CND)',
  certidao_estadual: 'Certidão estadual',
  certidao_municipal: 'Certidão municipal',
  fgts: 'Regularidade FGTS (CRF)',
  trabalhista: 'Certidão trabalhista (CNDT)',
  contrato_social: 'Contrato social',
  balanco: 'Balanço patrimonial',
  atestado_tecnico: 'Atestado de capacidade técnica',
  procuracao: 'Procuração',
  falencia: 'Certidão de falência e recuperação judicial',
  cnpj: 'Cartão CNPJ',
  alvara: 'Alvará / licença',
  registro_conselho: 'Registro em conselho (CREA, CRQ...)',
  documentos_socios: 'Documentos dos sócios',
  outros: 'Outros',
};

/** Tipo de órgão (pela esfera e pelo poder que o PNCP informa): filtro em Oportunidades e nos Alertas. */
export const TIPOS_ORGAO = [
  { id: 'prefeitura', nome: 'Prefeituras e órgãos municipais' },
  { id: 'camara', nome: 'Câmaras municipais' },
  { id: 'estadual', nome: 'Governo estadual' },
  { id: 'federal', nome: 'Governo federal' },
  { id: 'distrital', nome: 'Distrito Federal' },
];
