export interface Company {
  id: string;
  nome: string;
  criadoEm: string;
  atualizadoEm: string;
  _count: { usuarios: number; projetos: number };
}

export interface Project {
  id: string;
  empresaId: string;
  nome: string;
  status: "ATIVO" | "ARQUIVADO";
  criadoEm: string;
  atualizadoEm: string;
  _count?: { usuarios: number };
  permissao?: ProjectPermission;
  cliente: Pick<Client, "id" | "nome" | "codigo">;
}

export interface Client {
  id: string;
  empresaId: string;
  nome: string;
  descricao: string | null;
  codigo: string;
  criadoEm: string;
  atualizadoEm: string;
  _count?: { projetos: number };
}

export interface CompanyUser {
  id: string;
  empresaId: string | null;
  nome: string;
  email: string;
  cpfMascarado?: string | null;
  papel: "ADMIN_GLOBAL" | "ADMIN_EMPRESA" | "USUARIO";
  ativo: boolean;
  deveAlterarSenha: boolean;
  criadoEm: string;
  atualizadoEm: string;
  _count?: { projetos: number };
  empresa?: { id: string; nome: string } | null;
}

export interface ProjectUserLink {
  criadoEm: string;
  permissao: ProjectPermission;
  usuario: CompanyUser;
}

export interface Paginated<T> {
  dados: T[];
  paginacao: {
    pagina: number;
    limite: number;
    total: number;
    totalPaginas: number;
  };
}
export type ProjectPermission = "VISUALIZAR" | "EDITAR";

export interface Artist {
  id: string;
  nome: string;
  localNascimento: string | null;
  anoNascimento: number | null;
  localFalecimento: string | null;
  anoFalecimento: number | null;
}

export interface WorkStatus { id: string; nome: string; }

export interface Technique {
  id: string;
  nome: string;
  projetoId: string | null;
  projeto: { id: string; nome: string } | null;
}

export interface LocationNode {
  id: string;
  projetoId: string;
  nome: string;
  paiId: string | null;
  /** Obras e movimentações vinculadas; só exclui com zero e sem filhos. */
  vinculos: number;
  filhos: LocationNode[];
}

export interface WorkRef {
  id: string;
  projetoId: string;
  codigoAcervo: string;
  titulo: string | null;
}

/** Ficha mãe: informativo de um conjunto. Não é obra; as peças apontam para ela. */
export interface WorkSet {
  id: string;
  projetoId: string;
  projeto: { id: string; nome: string };
  codigo: string;
  descricao: string;
  imagemUrl: string | null;
  dimensao: Omit<WorkDimension, "id" | "tipo"> | null;
  totalObras: number;
}

export interface WorkSetDetail extends WorkSet {
  obras: WorkRef[];
}

export interface Work {
  id: string;
  projetoId: string;
  numeroManual: string;
  codigoAcervo: string;
  titulo: string | null;
  tituloExibicao: string;
  edicao: string | null;
  data: string | null;
  grupoObra: boolean;
  quantidadePartes: number | null;
  serie: boolean;
  tituloSerie: string | null;
  fichaMae: { id: string; codigo: string; descricao: string } | null;
  fotoPrincipalUrl: string | null;
  fotoPrincipalCreditos: string | null;
  status: WorkStatus | null;
  tecnica: Pick<Technique, "id" | "nome" | "projetoId"> | null;
  localizacao: { id: string; nome: string; paiId: string | null } | null;
  artistas: Artist[];
  dimensoes: WorkDimension[];
}

export interface WorkImage {
  id: string; imagemUrl: string; creditos: string | null; observacoes: string | null;
  principal: boolean; criadoEm: string; atualizadoEm: string;
}
export interface GallerySignature {
  id: string; imagemUrl: string; criadoEm: string;
  localAssinatura: SignatureLocation;
}
/**
 * `GET .../galeria?pagina=&limite=`: uma página da lista assinaturas + imagens
 * (nessa ordem); `paginacao.total` conta as duas.
 */
export interface WorkGallery {
  imagens: WorkImage[];
  assinaturas: GallerySignature[];
  paginacao: Paginated<WorkImage>["paginacao"];
}
export type AttachmentType = "IMAGEM" | "PDF" | "DOCUMENTO" | "PLANILHA" | "APRESENTACAO" | "AUDIO" | "VIDEO" | "OUTRO";
export interface WorkAttachment {
  id: string; arquivoUrl: string; tipo: AttachmentType; observacoes: string | null;
  extensao: string | null; criadoEm: string; atualizadoEm: string;
}

export interface WorkDimension {
  id: string;
  tipo: "SEM_MOLDURA" | "COM_MOLDURA";
  formato: "NUMERICA" | "VARIAVEL";
  altura: number | null;
  largura: number | null;
  profundidade: number | null;
  unidade: "CM" | "IN" | null;
  descricaoVariavel: string | null;
  conversao?: {
    altura: { valor: number; unidade: "CM" | "IN" };
    largura: { valor: number; unidade: "CM" | "IN" };
    profundidade: { valor: number; unidade: "CM" | "IN" } | null;
  };
}

export interface CatalogCategory { id: string; nome: string; }
export interface CatalogTag { id: string; nome: string; cor: string | null; }
export interface SignatureLocation { id: string; nome: string; }
export interface Cataloging {
  id: string; obraId: string; proveniencia: string | null; observacoes: string | null;
  categoria: CatalogCategory | null; tags: CatalogTag[];
  assinaturas: { id: string; imagemUrl: string | null; localAssinatura: SignatureLocation }[];
  certificados: { id: string; imagemUrl: string; observacoes: string | null }[];
}

export interface WorkResearch {
  curriculos: WorkCurriculum[];
  publicacoes: WorkPublication[];
  pesquisasMuseologicas: MuseumResearch[];
}
export interface WorkCurriculum {
  id: string; obraId: string; nomeExposicao: string | null; instituicao: string | null;
  cidade: string | null; pais: string | null; data: string | null; criadoEm: string; atualizadoEm: string;
}
export interface WorkPublication {
  id: string; obraId: string; titulo: string | null; ano: number | null; autor: string | null;
  editora: string | null; pagina: string | null; criadoEm: string; atualizadoEm: string;
  imagens: { id: string; imagemUrl: string; criadoEm: string }[];
}
export interface MuseumResearch {
  id: string; obraId: string; titulo: string | null; descricao: string | null;
  url: string | null; criadoEm: string; atualizadoEm: string;
}
export type Currency = "BRL" | "USD" | "EUR" | "GBP";
export interface NamedReference { id: string; nome: string; }
export interface FinancialDocument { id: string; imagemUrl: string | null; numero?: string | null; data: string | null; moeda: Currency | null; valor: string | null; comentarios: string | null; }
export interface FinancialOperation { id: string; formaNegociacao: NamedReference | null; formaNegociacaoId: string | null; data: string | null; adquiridoDe?: string | null; vendidoPara?: string | null; moeda: Currency | null; valor: string | null; tipoDesconto: "VALOR_FIXO" | "PERCENTUAL" | null; desconto: string | null; valorFinal: string | null; tipoComissao?: "VALOR_FIXO" | "PERCENTUAL" | null; comissao?: string | null; valorComissao?: string | null; notasFiscais?: FinancialDocument[]; comprovantes: FinancialDocument[]; }
export interface FinancialEvaluation { id: string; data: string | null; moeda: Currency | null; valor: string | null; avaliador: string | null; comentarios: string | null; }
export interface WorkInsurance { id: string; vigencia: string | null; moeda: Currency | null; valor: string | null; modalidadeSeguroId: string | null; modalidadeSeguro: NamedReference | null; observacoes: string | null; }
export interface WorkFinancial { aquisicao: FinancialOperation | null; venda: FinancialOperation | null; avaliacoes: FinancialEvaluation[]; seguros: WorkInsurance[]; }

export type SearchFieldType = "texto" | "numero" | "valor" | "data" | "opcao" | "multipla" | "existe";
export type SearchCombination = "TODAS" | "QUALQUER";
/** Campo do catálogo da busca avançada (`GET .../busca-avancada/campos`). */
export interface SearchFieldDef {
  id: string;
  label: string;
  grupo: string;
  tipo: SearchFieldType;
  operadores: string[];
  opcoes?: { value: string; label: string }[];
}
/** Condição no formato da API: números como "1000.50", datas como "2024-01-31". */
export interface SearchCondition { campo: string; operador: string; valor?: string | string[]; }
export interface AdvancedFilter { combinar: SearchCombination; condicoes: SearchCondition[]; }
export interface SavedSearchFilter extends AdvancedFilter { id: string; nome: string; criadoEm: string; atualizadoEm: string; }
/** Campo da edição em massa (`GET .../edicao-em-massa/campos`). */
export interface BulkEditField {
  id: string;
  label: string;
  grupo: string;
  tipo: "texto" | "inteiro" | "opcao" | "lista";
  opcoes?: { value: string; label: string }[];
}
export interface BulkEditResult { atualizadas: number; ignoradas: number; movimentacoes: number; }
/** Campo exportável (`GET .../exportacao/campos`). */
export interface ExportField { id: string; label: string; grupo: string; }
export interface ExportFieldsResponse { campos: ExportField[]; }
/** Andamento da sincronização do Drive em curso: obras e arquivos feitos e totais. */
export interface DriveSyncProgress {
  obrasTotal: number;
  obrasFeitas: number;
  obraAtual: string | null;
  arquivosTotal: number;
  arquivosFeitos: number;
}
/** Ligação do projeto com uma pasta do Google Drive (`GET .../google-drive`). */
export interface DriveIntegrationStatus {
  disponivel: boolean;
  contaServico: string | null;
  intervaloMinutos: number;
  integracao: {
    pastaId: string;
    pastaNome: string;
    pastaUrl: string;
    sincronizando: boolean;
    /** Andamento da sincronização em curso; null quando não há nenhuma. */
    progresso: DriveSyncProgress | null;
    ultimaSincronizacaoEm: string | null;
    ultimoErro: string | null;
    resumo: { obras: number; arquivosImportados: number; ignorados: number; erros: number };
  } | null;
}
/** Arquivo ou pasta do Drive que não entrou no sistema (`GET .../google-drive/pendencias`). */
export interface DrivePendingItem {
  id: string;
  tipo: "pasta" | "arquivo";
  caminho: string;
  /** AVISO: a obra entrou, mas algo ficou de fora (ex.: artista não encontrado). */
  status: "IGNORADO" | "ERRO" | "AVISO";
  mensagem: string | null;
  atualizadoEm: string;
}
