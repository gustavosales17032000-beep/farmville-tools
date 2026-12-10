import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { cardapioInicial, configInicial } from '@/lib/seed'
import { descreverLinha, totalLinha } from '@/lib/format'
import type {
  Cardapio,
  Categoria,
  CategoriaComplemento,
  Complemento,
  Config,
  Item,
  LinhaCarrinho,
  Promocao,
  RegraCategoria,
  Sabor,
  Tamanho,
} from '@/types'

const CHAVE_CARDAPIO = 'casa-do-sorvete:cardapio:v6'
const CHAVE_CARRINHO = 'casa-do-sorvete:carrinho:v3'
const CHAVE_PIN = 'casa-do-sorvete:pin:v2'
const CHAVE_SESSAO = 'casa-do-sorvete:destravado:v1'
export const PIN_PADRAO = '170305'

const REGRAS: RegraCategoria[] = ['livre', 'principal', 'combo']

export function novoId(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function numero(valor: unknown, padrao = 0): number {
  const convertido = Number(valor)
  return Number.isFinite(convertido) && convertido >= 0 ? convertido : padrao
}

function normalizarCategoria(bruto: Partial<Categoria>): Categoria {
  const regra = REGRAS.includes(bruto.regra as RegraCategoria)
    ? (bruto.regra as RegraCategoria)
    : 'livre'
  return {
    id: String(bruto.id ?? novoId('cat')),
    nome: String(bruto.nome ?? 'Nova coluna'),
    emoji: String(bruto.emoji ?? '🍦'),
    descricao: String(bruto.descricao ?? ''),
    visivel: bruto.visivel !== false,
    regra,
  }
}

/** Frase e limites padrão dos tamanhos, para cardápios salvos antes destes campos. */
const REGRAS_TAMANHO = [
  { frase: 'Pequeno no tamanho e grande na realidade.', maxComplementos: 3, maxCaldas: 1 },
  { frase: 'O tamanho certo para matar a vontade.', maxComplementos: 4, maxCaldas: 1 },
  { frase: 'Para dividir com alguém especial... ou não.', maxComplementos: 5, maxCaldas: 1 },
  { frase: 'Para a família inteira, ou só para você.', maxComplementos: 6, maxCaldas: 1 },
]

export function regraPadraoTamanho(nome: string, indice: number) {
  const porNome: Record<string, number> = { '200': 0, '300': 1, '500': 2, '1000': 3 }
  const posicao = porNome[nome.replace(/\D/g, '')] ?? indice
  return REGRAS_TAMANHO[posicao]
}

function normalizarTamanho(bruto: Partial<Tamanho>, indice: number): Tamanho {
  const padrao = regraPadraoTamanho(String(bruto.nome ?? ''), indice)
  return {
    id: String(bruto.id ?? novoId('tam')),
    nome: String(bruto.nome ?? 'Tamanho'),
    preco: numero(bruto.preco),
    precoPromocional: numero(bruto.precoPromocional),
    frase: bruto.frase === undefined ? (padrao?.frase ?? '') : String(bruto.frase),
    maxComplementos:
      bruto.maxComplementos === undefined
        ? (padrao?.maxComplementos ?? 0)
        : Math.round(numero(bruto.maxComplementos)),
    maxCaldas:
      bruto.maxCaldas === undefined
        ? (padrao?.maxCaldas ?? 0)
        : Math.round(numero(bruto.maxCaldas)),
  }
}

function normalizarSabor(bruto: Partial<Sabor>): Sabor {
  return {
    id: String(bruto.id ?? novoId('sab')),
    nome: String(bruto.nome ?? 'Sabor'),
    descricao: String(bruto.descricao ?? ''),
    preco: numero(bruto.preco),
    imagem: String(bruto.imagem ?? ''),
    disponivel: bruto.disponivel !== false,
  }
}

function normalizarComplemento(bruto: Partial<Complemento>): Complemento {
  return {
    id: String(bruto.id ?? novoId('cmp')),
    nome: String(bruto.nome ?? 'Complemento'),
    descricao: String(bruto.descricao ?? ''),
    preco: numero(bruto.preco),
    imagem: String(bruto.imagem ?? ''),
    disponivel: bruto.disponivel !== false,
  }
}

function normalizarPromocao(bruto: unknown): Promocao | null {
  if (!bruto || typeof bruto !== 'object') return null
  const dados = bruto as Partial<Promocao>
  const quantidade = numero(dados.quantidade)
  const preco = numero(dados.preco)
  if (quantidade <= 0 || preco <= 0) return null
  return { quantidade, preco }
}

function normalizarCategoriaComplemento(bruto: Partial<CategoriaComplemento>): CategoriaComplemento {
  return {
    id: String(bruto.id ?? novoId('cc')),
    nome: String(bruto.nome ?? 'Nova categoria'),
    descricao: String(bruto.descricao ?? ''),
    tipo:
      bruto.tipo === 'calda' || bruto.tipo === 'complemento'
        ? bruto.tipo
        : /calda|cobertura/i.test(String(bruto.nome ?? ''))
          ? 'calda'
          : 'complemento',
    opcoes: Array.isArray(bruto.opcoes) ? bruto.opcoes.map(normalizarComplemento) : [],
  }
}

/** Categorias de complementos e coberturas vinculadas a um produto, na ordem escolhida. */
export function gruposComplementos(cardapio: Cardapio, item: Item): CategoriaComplemento[] {
  return item.complementoCategoriaIds
    .map((id) => cardapio.categoriasComplementos.find((c) => c.id === id))
    .filter((categoria): categoria is CategoriaComplemento => Boolean(categoria))
}

/** Preenche a lista de opções de cada produto a partir das categorias vinculadas. */
function resolverCardapio(bruto: Cardapio): Cardapio {
  return {
    ...bruto,
    itens: bruto.itens.map((item) => {
      const opcoes: Complemento[] = []
      const vistos = new Set<string>()
      for (const grupo of gruposComplementos(bruto, item)) {
        for (const opcao of grupo.opcoes) {
          if (vistos.has(opcao.id)) continue
          vistos.add(opcao.id)
          opcoes.push(opcao)
        }
      }
      return { ...item, complementos: opcoes }
    }),
  }
}

function normalizarItem(bruto: Partial<Item>): Item {
  return {
    id: String(bruto.id ?? novoId('itm')),
    categoriaId: String(bruto.categoriaId ?? ''),
    nome: String(bruto.nome ?? 'Novo item'),
    descricao: String(bruto.descricao ?? ''),
    preco: numero(bruto.preco),
    precoPromocional: numero(bruto.precoPromocional),
    imagem: String(bruto.imagem ?? ''),
    tags: Array.isArray(bruto.tags) ? bruto.tags.map((t) => String(t)) : [],
    disponivel: bruto.disponivel !== false,
    tamanhos: Array.isArray(bruto.tamanhos)
      ? bruto.tamanhos.map((tamanho, indice) => normalizarTamanho(tamanho, indice))
      : [],
    sabores: Array.isArray(bruto.sabores) ? bruto.sabores.map(normalizarSabor) : [],
    complementoCategoriaIds: Array.isArray(bruto.complementoCategoriaIds)
      ? bruto.complementoCategoriaIds.map((id) => String(id))
      : [],
    complementos: [],
    promocao: normalizarPromocao(bruto.promocao),
    minimo: Math.max(1, Math.round(numero(bruto.minimo, 1))),
  }
}

function normalizarCardapio(bruto: unknown): Cardapio | null {
  if (!bruto || typeof bruto !== 'object') return null
  const dados = bruto as Partial<Cardapio>
  if (!Array.isArray(dados.categorias) || !Array.isArray(dados.itens)) return null
  return {
    categorias: dados.categorias.map(normalizarCategoria),
    itens: dados.itens.map(normalizarItem),
    categoriasComplementos: Array.isArray(dados.categoriasComplementos)
      ? dados.categoriasComplementos.map(normalizarCategoriaComplemento)
      : [],
    config: { ...configInicial, ...(dados.config ?? {}) } as Config,
  }
}

function lerCardapio(): Cardapio {
  if (typeof window === 'undefined') return cardapioInicial
  try {
    const bruto = window.localStorage.getItem(CHAVE_CARDAPIO)
    if (!bruto) return cardapioInicial
    return normalizarCardapio(JSON.parse(bruto)) ?? cardapioInicial
  } catch {
    return cardapioInicial
  }
}

export function montarChave(
  itemId: string,
  tamanhoId: string,
  saborIds: string[],
  promocao = false,
): string {
  const base = [itemId, tamanhoId, [...saborIds].sort().join('+')].join('|')
  return promocao ? `${base}|promo` : base
}

function lerCarrinho(): LinhaCarrinho[] {
  if (typeof window === 'undefined') return []
  try {
    const bruto = window.localStorage.getItem(CHAVE_CARRINHO)
    if (!bruto) return []
    const dados = JSON.parse(bruto) as Partial<LinhaCarrinho>[]
    if (!Array.isArray(dados)) return []
    return dados
      .filter((linha) => linha && typeof linha.itemId === 'string')
      .map((linha) => {
        const tamanhoId = String(linha.tamanhoId ?? '')
        const saborIds = Array.isArray(linha.saborIds) ? linha.saborIds.map(String) : []
        const promocao = linha.promocao === true
        return {
          chave: montarChave(String(linha.itemId), tamanhoId, saborIds, promocao),
          itemId: String(linha.itemId),
          quantidade: Math.max(1, Math.round(numero(linha.quantidade, 1))),
          tamanhoId,
          saborIds,
          promocao,
          complementoIds: Array.isArray(linha.complementoIds)
            ? linha.complementoIds.map(String)
            : [],
          usarPromocao: linha.usarPromocao !== false,
        }
      })
  } catch {
    return []
  }
}

export type LinhaMontada = {
  linha: LinhaCarrinho
  item: Item
  descricao: string
  total: number
  minimo: number
  maximo: number
  abaixoDoMinimo: boolean
}

type NovaLinha = {
  itemId: string
  tamanhoId?: string
  saborIds?: string[]
  quantidade?: number
  usarPromocao?: boolean
  /** true = linha da promoção, com a quantidade de unidades da oferta. */
  promocao?: boolean
}

type Contexto = {
  cardapio: Cardapio
  atualizarConfig: (patch: Partial<Config>) => void
  adicionarCategoria: (dados: Omit<Categoria, 'id'>) => void
  atualizarCategoria: (id: string, patch: Partial<Categoria>) => void
  removerCategoria: (id: string) => void
  moverCategoria: (id: string, direcao: -1 | 1) => void
  adicionarItem: (dados: Omit<Item, 'id'>) => void
  atualizarItem: (id: string, patch: Partial<Item>) => void
  removerItem: (id: string) => void
  moverItem: (id: string, direcao: -1 | 1) => void
  adicionarCategoriaComplemento: (dados: Omit<CategoriaComplemento, 'id'>) => void
  atualizarCategoriaComplemento: (id: string, patch: Partial<CategoriaComplemento>) => void
  removerCategoriaComplemento: (id: string) => void
  restaurar: () => void
  importar: (conteudo: string) => boolean
  reverter: (conteudo: string) => boolean
  carrinho: LinhaCarrinho[]
  adicionarLinha: (dados: NovaLinha) => void
  definirQuantidade: (chave: string, quantidade: number) => void
  alternarPromocao: (chave: string) => void
  definirComplementos: (chave: string, complementoIds: string[]) => void
  limparCarrinho: () => void
  totalCarrinho: number
  quantidadeCarrinho: number
  linhasCarrinho: LinhaMontada[]
  temPrincipal: boolean
  limites: (itemId: string, promocao?: boolean) => { minimo: number; maximo: number }
  problemas: string[]
}

const CardapioContexto = createContext<Contexto | null>(null)

export function CardapioProvider({ children }: { children: ReactNode }) {
  const [cardapio, setCardapio] = useState<Cardapio>(lerCardapio)
  const [carrinho, setCarrinho] = useState<LinhaCarrinho[]>(lerCarrinho)

  useEffect(() => {
    window.localStorage.setItem(CHAVE_CARDAPIO, JSON.stringify(cardapio))
  }, [cardapio])

  useEffect(() => {
    window.localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinho))
  }, [carrinho])

  const atualizarConfig = useCallback((patch: Partial<Config>) => {
    setCardapio((atual) => ({ ...atual, config: { ...atual.config, ...patch } }))
  }, [])

  const adicionarCategoria = useCallback((dados: Omit<Categoria, 'id'>) => {
    setCardapio((atual) => ({
      ...atual,
      categorias: [...atual.categorias, normalizarCategoria({ ...dados, id: novoId('cat') })],
    }))
  }, [])

  const atualizarCategoria = useCallback((id: string, patch: Partial<Categoria>) => {
    setCardapio((atual) => ({
      ...atual,
      categorias: atual.categorias.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }))
  }, [])

  const removerCategoria = useCallback(
    (id: string) => {
      const removidos = new Set(
        cardapio.itens.filter((item) => item.categoriaId === id).map((item) => item.id),
      )
      setCardapio((atual) => ({
        ...atual,
        categorias: atual.categorias.filter((c) => c.id !== id),
        itens: atual.itens.filter((i) => i.categoriaId !== id),
      }))
      setCarrinho((atual) => atual.filter((linha) => !removidos.has(linha.itemId)))
    },
    [cardapio.itens],
  )

  const moverCategoria = useCallback((id: string, direcao: -1 | 1) => {
    setCardapio((atual) => {
      const lista = [...atual.categorias]
      const posicao = lista.findIndex((c) => c.id === id)
      const destino = posicao + direcao
      if (posicao < 0 || destino < 0 || destino >= lista.length) return atual
      const trocado = lista[posicao]
      lista[posicao] = lista[destino]
      lista[destino] = trocado
      return { ...atual, categorias: lista }
    })
  }, [])

  const adicionarItem = useCallback((dados: Omit<Item, 'id'>) => {
    setCardapio((atual) => ({
      ...atual,
      itens: [...atual.itens, normalizarItem({ ...dados, id: novoId('itm') })],
    }))
  }, [])

  const atualizarItem = useCallback((id: string, patch: Partial<Item>) => {
    setCardapio((atual) => ({
      ...atual,
      itens: atual.itens.map((i) => (i.id === id ? normalizarItem({ ...i, ...patch }) : i)),
    }))
  }, [])

  const removerItem = useCallback((id: string) => {
    setCardapio((atual) => ({ ...atual, itens: atual.itens.filter((i) => i.id !== id) }))
    setCarrinho((atual) => atual.filter((l) => l.itemId !== id))
  }, [])

  const moverItem = useCallback((id: string, direcao: -1 | 1) => {
    setCardapio((atual) => {
      const lista = [...atual.itens]
      const posicao = lista.findIndex((i) => i.id === id)
      if (posicao < 0) return atual
      const categoriaId = lista[posicao].categoriaId
      const irmaos = lista
        .map((item, indice) => ({ item, indice }))
        .filter((entrada) => entrada.item.categoriaId === categoriaId)
      const posicaoIrmao = irmaos.findIndex((entrada) => entrada.indice === posicao)
      const destinoIrmao = posicaoIrmao + direcao
      if (destinoIrmao < 0 || destinoIrmao >= irmaos.length) return atual
      const origem = irmaos[posicaoIrmao].indice
      const destino = irmaos[destinoIrmao].indice
      const trocado = lista[origem]
      lista[origem] = lista[destino]
      lista[destino] = trocado
      return { ...atual, itens: lista }
    })
  }, [])

  const adicionarCategoriaComplemento = useCallback((dados: Omit<CategoriaComplemento, 'id'>) => {
    setCardapio((atual) => ({
      ...atual,
      categoriasComplementos: [
        ...atual.categoriasComplementos,
        normalizarCategoriaComplemento({ ...dados, id: novoId('cc') }),
      ],
    }))
  }, [])

  const atualizarCategoriaComplemento = useCallback(
    (id: string, patch: Partial<CategoriaComplemento>) => {
      setCardapio((atual) => ({
        ...atual,
        categoriasComplementos: atual.categoriasComplementos.map((c) =>
          c.id === id ? normalizarCategoriaComplemento({ ...c, ...patch }) : c,
        ),
      }))
    },
    [],
  )

  const removerCategoriaComplemento = useCallback(
    (id: string) => {
      const validos = new Set(
        cardapio.categoriasComplementos
          .filter((c) => c.id !== id)
          .flatMap((c) => c.opcoes.map((opcao) => opcao.id)),
      )
      setCardapio((atual) => ({
        ...atual,
        categoriasComplementos: atual.categoriasComplementos.filter((c) => c.id !== id),
        itens: atual.itens.map((item) => ({
          ...item,
          complementoCategoriaIds: item.complementoCategoriaIds.filter((cid) => cid !== id),
        })),
      }))
      setCarrinho((atual) =>
        atual.map((linha) => ({
          ...linha,
          complementoIds: (linha.complementoIds ?? []).filter((cid) => validos.has(cid)),
        })),
      )
    },
    [cardapio.categoriasComplementos],
  )

  /** Volta o cardápio para um estado anterior, sem mexer na sacola além dos itens que deixam de existir. */
  const reverter = useCallback((conteudo: string) => {
    try {
      const anterior = normalizarCardapio(JSON.parse(conteudo))
      if (!anterior) return false
      const validos = new Set(anterior.itens.map((item) => item.id))
      setCardapio(anterior)
      setCarrinho((atual) => atual.filter((linha) => validos.has(linha.itemId)))
      return true
    } catch {
      return false
    }
  }, [])

  const restaurar = useCallback(() => {
    setCardapio(cardapioInicial)
    setCarrinho([])
  }, [])

  const importar = useCallback((conteudo: string) => {
    try {
      const normalizado = normalizarCardapio(JSON.parse(conteudo))
      if (!normalizado) return false
      setCardapio(normalizado)
      setCarrinho([])
      return true
    } catch {
      return false
    }
  }, [])

  const regraDe = useCallback(
    (item: Item): RegraCategoria =>
      cardapio.categorias.find((c) => c.id === item.categoriaId)?.regra ?? 'livre',
    [cardapio.categorias],
  )

  const temPrincipal = useMemo(
    () =>
      carrinho.some((linha) => {
        const item = cardapio.itens.find((i) => i.id === linha.itemId)
        return item ? regraDe(item) === 'principal' : false
      }),
    [carrinho, cardapio.itens, regraDe],
  )

  /**
   * Picolés e cremosinhos têm mínimo; com um sorvete, açaí ou creme na sacola, vale 1 unidade de cada.
   * A linha da promoção é separada: vende em pacotes da oferta (ex.: 6 unidades) e, com um principal
   * na sacola, vale 1 pacote por produto.
   */
  const limites = useCallback(
    (itemId: string, promocao = false) => {
      const item = cardapio.itens.find((i) => i.id === itemId)
      if (!item) return { minimo: 1, maximo: 99 }
      if (promocao && item.promocao) {
        const pacote = Math.max(1, Math.round(item.promocao.quantidade))
        return { minimo: pacote, maximo: temPrincipal ? pacote : 99 }
      }
      if (regraDe(item) !== 'combo' || item.minimo <= 1) return { minimo: 1, maximo: 99 }
      if (temPrincipal) return { minimo: 1, maximo: 1 }
      return { minimo: item.minimo, maximo: 99 }
    },
    [cardapio.itens, regraDe, temPrincipal],
  )

  const adicionarLinha = useCallback(
    (dados: NovaLinha) => {
      const tamanhoId = dados.tamanhoId ?? ''
      const saborIds = dados.saborIds ?? []
      const promocao = dados.promocao === true
      const chave = montarChave(dados.itemId, tamanhoId, saborIds, promocao)
      const { minimo, maximo } = limites(dados.itemId, promocao)
      setCarrinho((atual) => {
        const existente = atual.find((l) => l.chave === chave)
        if (existente) {
          const nova = Math.min(existente.quantidade + (dados.quantidade ?? 1), maximo)
          return atual.map((l) => (l.chave === chave ? { ...l, quantidade: nova } : l))
        }
        const quantidade = Math.min(Math.max(dados.quantidade ?? 1, minimo), maximo)
        return [
          ...atual,
          {
            chave,
            itemId: dados.itemId,
            quantidade,
            tamanhoId,
            saborIds,
            complementoIds: [],
            usarPromocao: dados.usarPromocao !== false,
            promocao,
          },
        ]
      })
    },
    [limites],
  )

  const definirQuantidade = useCallback(
    (chave: string, quantidade: number) => {
      setCarrinho((atual) => {
        const alvo = atual.find((l) => l.chave === chave)
        if (!alvo) return atual
        if (quantidade <= 0) return atual.filter((l) => l.chave !== chave)
        const { minimo, maximo } = limites(alvo.itemId, alvo.promocao === true)
        return atual.map((l) =>
          l.chave === chave ? { ...l, quantidade: Math.min(Math.max(quantidade, minimo), maximo) } : l,
        )
      })
    },
    [limites],
  )

  const alternarPromocao = useCallback((chave: string) => {
    setCarrinho((atual) =>
      atual.map((l) => (l.chave === chave ? { ...l, usarPromocao: !l.usarPromocao } : l)),
    )
  }, [])

  const definirComplementos = useCallback((chave: string, complementoIds: string[]) => {
    setCarrinho((atual) =>
      atual.map((l) => (l.chave === chave ? { ...l, complementoIds } : l)),
    )
  }, [])

  const limparCarrinho = useCallback(() => setCarrinho([]), [])

  const linhasCarrinho = useMemo<LinhaMontada[]>(
    () =>
      carrinho
        .map((linha) => {
          const item = cardapio.itens.find((i) => i.id === linha.itemId)
          if (!item) return null
          const { minimo, maximo } = limites(item.id, linha.promocao === true)
          return {
            linha,
            item,
            descricao: descreverLinha(item, linha),
            total: totalLinha(item, linha),
            minimo,
            maximo,
            abaixoDoMinimo: linha.quantidade < minimo,
          }
        })
        .filter((linha): linha is LinhaMontada => linha !== null),
    [carrinho, cardapio.itens, limites],
  )

  const totalCarrinho = useMemo(
    () => linhasCarrinho.reduce((total, entrada) => total + entrada.total, 0),
    [linhasCarrinho],
  )

  const quantidadeCarrinho = useMemo(
    () => linhasCarrinho.reduce((total, entrada) => total + entrada.linha.quantidade, 0),
    [linhasCarrinho],
  )

  const problemas = useMemo(
    () =>
      linhasCarrinho
        .filter((entrada) => entrada.abaixoDoMinimo)
        .map(
          (entrada) =>
            `${entrada.item.nome}: mínimo de ${entrada.minimo} unidades (ou leve também um sorvete, açaí ou creme)`,
        ),
    [linhasCarrinho],
  )

  const cardapioResolvido = useMemo(() => resolverCardapio(cardapio), [cardapio])

  const valor: Contexto = {
    cardapio: cardapioResolvido,
    atualizarConfig,
    adicionarCategoria,
    atualizarCategoria,
    removerCategoria,
    moverCategoria,
    adicionarItem,
    atualizarItem,
    removerItem,
    moverItem,
    adicionarCategoriaComplemento,
    atualizarCategoriaComplemento,
    removerCategoriaComplemento,
    restaurar,
    importar,
    reverter,
    carrinho,
    adicionarLinha,
    definirQuantidade,
    alternarPromocao,
    definirComplementos,
    limparCarrinho,
    totalCarrinho,
    quantidadeCarrinho,
    linhasCarrinho,
    temPrincipal,
    limites,
    problemas,
  }

  return <CardapioContexto.Provider value={valor}>{children}</CardapioContexto.Provider>
}

export function useCardapio(): Contexto {
  const contexto = useContext(CardapioContexto)
  if (!contexto) throw new Error('useCardapio precisa estar dentro de CardapioProvider')
  return contexto
}

export function usarPin(): { pin: string; definirPin: (valor: string) => void } {
  const [pin, setPin] = useState(() => {
    if (typeof window === 'undefined') return PIN_PADRAO
    return window.localStorage.getItem(CHAVE_PIN) ?? PIN_PADRAO
  })

  const definirPin = useCallback((valor: string) => {
    window.localStorage.setItem(CHAVE_PIN, valor)
    setPin(valor)
  }, [])

  return { pin, definirPin }
}

/** Acesso do dono: vale para o lápis do cardápio e para o painel, até sair. */
export function usarAcessoDono(): {
  destravado: boolean
  entrar: (senha: string) => boolean
  sair: () => void
} {
  const [destravado, setDestravado] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.sessionStorage.getItem(CHAVE_SESSAO) === '1'
  })

  const entrar = useCallback((senha: string) => {
    const atual = window.localStorage.getItem(CHAVE_PIN) ?? PIN_PADRAO
    if (senha !== atual) return false
    window.sessionStorage.setItem(CHAVE_SESSAO, '1')
    setDestravado(true)
    return true
  }, [])

  const sair = useCallback(() => {
    window.sessionStorage.removeItem(CHAVE_SESSAO)
    setDestravado(false)
  }, [])

  return { destravado, entrar, sair }
}
