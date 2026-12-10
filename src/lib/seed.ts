import type {
  Cardapio,
  Categoria,
  CategoriaComplemento,
  Complemento,
  Config,
  Item,
  Sabor,
  Tamanho,
} from '@/types'

export const configInicial: Config = {
  nome: 'Casa do Sorvete',
  slogan: 'Sorvetes artesanais, milkshakes cremosos e os melhores potes para levar.',
  instagram: '__casadosorvete',
  whatsapp: '84921696049',
  endereco: 'Tv. Nossa Senhora de Fátima, 68 - Zona Norte',
  horario: 'Das 17h às 23h30',
  logo: '/capa-perfil.jpg',
  imagemCapa: '/capa-perfil.jpg',
  textoBotao: 'Ver o cardápio',
  corDestaque: '#c2255c',
}

export const categoriasIniciais: Categoria[] = [
  {
    id: 'cat-sorvetes',
    nome: 'Sorvetes gourmet',
    emoji: '🍨',
    descricao: 'Escolha o tamanho e depois os sabores.',
    visivel: true,
    regra: 'principal',
  },
  {
    id: 'cat-acai',
    nome: 'Açaí e cremes',
    emoji: '🍧',
    descricao: 'Açaí e cremes no tamanho que você quiser.',
    visivel: true,
    regra: 'principal',
  },
  {
    id: 'cat-picoles',
    nome: 'Picolés',
    emoji: '🍭',
    descricao: 'Unidade por R$ 1,00. Promoção: 6 por R$ 5,00.',
    visivel: true,
    regra: 'combo',
  },
  {
    id: 'cat-cremosinhos',
    nome: 'Cremosinhos',
    emoji: '🍦',
    descricao: 'Unidade por R$ 2,50. Promoção: 7 por R$ 14,00.',
    visivel: true,
    regra: 'combo',
  },
]

/** [nome, preço, frase de efeito, complementos, caldas/coberturas] */
function tamanhos(lista: [string, number, string, number, number][]): Tamanho[] {
  return lista.map(([nome, preco, frase, maxComplementos, maxCaldas], indice) => ({
    id: `tam-${indice + 1}`,
    nome,
    preco,
    precoPromocional: 0,
    frase,
    maxComplementos,
    maxCaldas,
  }))
}

function sabores(nomes: string[]): Sabor[] {
  return nomes.map((nome, indice) => ({
    id: `sab-${indice + 1}`,
    nome,
    descricao: '',
    preco: 0,
    imagem: '',
    disponivel: true,
  }))
}

const TAMANHOS_ACAI = tamanhos([
  ['200 ml', 9, 'Pequeno no tamanho e grande na realidade.', 3, 1],
  ['300 ml', 12, 'O tamanho certo para matar a vontade.', 4, 1],
  ['500 ml', 16, 'Para dividir com alguém especial... ou não.', 5, 1],
  ['1000 ml', 29.9, 'Para a família inteira, ou só para você.', 6, 1],
])

const TAMANHOS_SORVETE = tamanhos([
  ['200 ml', 8.9, 'Pequeno no tamanho e grande na realidade.', 3, 1],
  ['300 ml', 12.9, 'O tamanho certo para matar a vontade.', 4, 1],
  ['500 ml', 14.9, 'Para dividir com alguém especial... ou não.', 5, 1],
  ['1000 ml', 26.9, 'Para a família inteira, ou só para você.', 6, 1],
])

function opcoes(prefixo: string, lista: [string, number][]): Complemento[] {
  return lista.map(([nome, preco], indice) => ({
    id: `${prefixo}-${indice + 1}`,
    nome,
    descricao: '',
    preco,
    imagem: '',
    disponivel: true,
  }))
}

/** Categorias de complementos e coberturas: criadas uma vez e vinculadas a vários produtos. */
export const categoriasComplementosIniciais: CategoriaComplemento[] = [
  {
    id: 'cc-caldas',
    nome: 'Caldas e coberturas',
    descricao: 'Para colocar por cima do seu pedido.',
    tipo: 'calda',
    opcoes: opcoes('caldas', [
      ['Calda de chocolate', 0],
      ['Calda de morango', 0],
      ['Calda de caramelo', 0],
      ['Leite condensado', 0],
      ['Granulado', 0],
      ['Leite em pó', 0],
    ]),
  },
  {
    id: 'cc-frutas',
    nome: 'Frutas e complementos',
    descricao: 'Complementos para deixar do seu jeito.',
    tipo: 'complemento',
    opcoes: opcoes('frutas', [
      ['Granola', 0],
      ['Banana', 0],
      ['Morango', 3],
      ['Paçoca', 0],
      ['Castanha', 2],
    ]),
  },
]

const CATEGORIAS_PADRAO = ['cc-caldas', 'cc-frutas']

const PROMOCAO_PICOLE = { quantidade: 6, preco: 5 }
const PROMOCAO_CREMOSINHO = { quantidade: 7, preco: 14 }

function simples(
  id: string,
  categoriaId: string,
  nome: string,
  preco: number,
  promocao: { quantidade: number; preco: number },
  minimo: number,
): Item {
  return {
    id,
    categoriaId,
    nome,
    descricao: '',
    preco,
    precoPromocional: 0,
    imagem: '',
    tags: [],
    disponivel: true,
    tamanhos: [],
    sabores: [],
    complementoCategoriaIds: [],
    complementos: [],
    promocao,
    minimo,
  }
}

export const itensIniciais: Item[] = [
  {
    id: 'itm-sorvete',
    categoriaId: 'cat-sorvetes',
    nome: 'Sorvete gourmet',
    descricao: 'Sorvete cremoso, preparado na hora. Escolha o tamanho e os sabores.',
    preco: 8.9,
    precoPromocional: 0,
    imagem: '',
    tags: [],
    disponivel: true,
    tamanhos: TAMANHOS_SORVETE,
    sabores: sabores([
      'Chocolate',
      'Morango',
      'Creme',
      'Flocos',
      'Pistache',
      'Leite ninho',
    ]),
    complementoCategoriaIds: CATEGORIAS_PADRAO,
    complementos: [],
    promocao: null,
    minimo: 1,
  },
  {
    id: 'itm-acai',
    categoriaId: 'cat-acai',
    nome: 'Açaí',
    descricao: 'Açaí cremoso. Escolha o tamanho e os sabores.',
    preco: 9,
    precoPromocional: 0,
    imagem: '',
    tags: [],
    disponivel: true,
    tamanhos: TAMANHOS_ACAI,
    sabores: sabores(['Açaí tradicional', 'Açaí com morango', 'Açaí com banana']),
    complementoCategoriaIds: CATEGORIAS_PADRAO,
    complementos: [],
    promocao: null,
    minimo: 1,
  },
  {
    id: 'itm-creme',
    categoriaId: 'cat-acai',
    nome: 'Cremes',
    descricao: 'Cremes gelados e macios. Escolha o tamanho e os sabores.',
    preco: 9,
    precoPromocional: 0,
    imagem: '',
    tags: [],
    disponivel: true,
    tamanhos: TAMANHOS_ACAI,
    sabores: sabores(['Creme de ninho', 'Creme de morango', 'Creme de chocolate']),
    complementoCategoriaIds: CATEGORIAS_PADRAO,
    complementos: [],
    promocao: null,
    minimo: 1,
  },
  simples('itm-picole-chocolate', 'cat-picoles', 'Picolé de chocolate', 1, PROMOCAO_PICOLE, 10),
  simples('itm-picole-morango', 'cat-picoles', 'Picolé de morango', 1, PROMOCAO_PICOLE, 10),
  simples('itm-picole-creme', 'cat-picoles', 'Picolé de creme', 1, PROMOCAO_PICOLE, 10),
  simples('itm-picole-uva', 'cat-picoles', 'Picolé de uva', 1, PROMOCAO_PICOLE, 10),
  simples(
    'itm-cremosinho-chocolate',
    'cat-cremosinhos',
    'Cremosinho de chocolate',
    2.5,
    PROMOCAO_CREMOSINHO,
    5,
  ),
  simples(
    'itm-cremosinho-morango',
    'cat-cremosinhos',
    'Cremosinho de morango',
    2.5,
    PROMOCAO_CREMOSINHO,
    5,
  ),
  simples(
    'itm-cremosinho-creme',
    'cat-cremosinhos',
    'Cremosinho de creme',
    2.5,
    PROMOCAO_CREMOSINHO,
    5,
  ),
  simples(
    'itm-cremosinho-uva',
    'cat-cremosinhos',
    'Cremosinho de uva',
    2.5,
    PROMOCAO_CREMOSINHO,
    5,
  ),
]

export const cardapioInicial: Cardapio = {
  categorias: categoriasIniciais,
  itens: itensIniciais,
  categoriasComplementos: categoriasComplementosIniciais,
  config: configInicial,
}
