export type RegraCategoria = 'livre' | 'principal' | 'combo'

export type Categoria = {
  id: string
  nome: string
  emoji: string
  descricao: string
  visivel: boolean
  /** principal: açaí, sorvete e cremes. combo: picolés e cremosinhos (têm mínimo). */
  regra: RegraCategoria
}

export type Tamanho = {
  id: string
  nome: string
  preco: number
  /** 0 = sem promoção. */
  precoPromocional: number
  /** Frase de efeito da caixa do tamanho. */
  frase?: string
  /** Quantidade de complementos que o cliente pode escolher. */
  maxComplementos?: number
  /** Quantidade de caldas/coberturas que o cliente pode escolher. */
  maxCaldas?: number
}

export type Sabor = {
  id: string
  nome: string
  descricao: string
  /** Valor extra somado ao tamanho. */
  preco: number
  imagem: string
  disponivel: boolean
}

/** Ex.: 6 unidades por R$ 5,00. */
/** Complementos e coberturas que o cliente escolhe antes de finalizar. */
export type Complemento = {
  id: string
  nome: string
  descricao: string
  /** Valor extra somado ao item. */
  preco: number
  imagem: string
  disponivel: boolean
}

/** Categoria de complementos e coberturas (ex.: Caldas, Frutas), reutilizada em vários produtos. */
export type CategoriaComplemento = {
  id: string
  nome: string
  descricao: string
  /** calda: conta no limite de caldas/coberturas. complemento: conta no limite de complementos. */
  tipo?: 'complemento' | 'calda'
  opcoes: Complemento[]
}

export type Promocao = {
  quantidade: number
  preco: number
}

export type Item = {
  id: string
  categoriaId: string
  nome: string
  descricao: string
  preco: number
  /** 0 = sem promoção. */
  precoPromocional: number
  imagem: string
  tags: string[]
  disponivel: boolean
  tamanhos: Tamanho[]
  sabores: Sabor[]
  /** Categorias de complementos e coberturas vinculadas a este produto. */
  complementoCategoriaIds: string[]
  /** Opções resolvidas a partir das categorias vinculadas (preenchido pelo armazenamento). */
  complementos: Complemento[]
  promocao: Promocao | null
  /** Quantidade mínima para vender o item. 1 = sem mínimo. */
  minimo: number
}

export type Config = {
  nome: string
  slogan: string
  instagram: string
  whatsapp: string
  endereco: string
  horario: string
  logo: string
  imagemCapa: string
  textoBotao: string
  corDestaque: string
}

export type Cardapio = {
  categorias: Categoria[]
  itens: Item[]
  categoriasComplementos: CategoriaComplemento[]
  config: Config
}

export type LinhaCarrinho = {
  chave: string
  itemId: string
  quantidade: number
  tamanhoId: string
  saborIds: string[]
  complementoIds: string[]
  usarPromocao: boolean
  /** Linha da promoção (ex.: 6 por R$ 5,00), separada da linha do valor normal. */
  promocao?: boolean
}
