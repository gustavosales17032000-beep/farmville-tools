import { useMemo, useState } from 'react'
import {
  Clock,
  Lock,
  MapPin,
  Minus,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Logo } from '@/components/Logo'
import { InstagramIcon } from '@/components/Icones'
import {
  gruposComplementos,
  montarChave,
  usarAcessoDono,
  useCardapio,
  type LinhaMontada,
} from '@/lib/store'
import {
  aplicarPromocao,
  extraComplementos,
  extraSabores,
  formatarPreco,
  formatarWhatsapp,
  linkInstagram,
  linkMapa,
  linkWhatsapp,
  mensagemPedido,
  precoUnitario,
  temDesconto,
} from '@/lib/format'
import type { CategoriaComplemento, Item } from '@/types'

const HORARIO_LOJA = 'Das 17h às 23h30'
const ABERTURA_MINUTOS = 17 * 60
const FECHAMENTO_MINUTOS = 23 * 60 + 30

function lojaAbertaAgora(): boolean {
  const agora = new Date()
  const minutos = agora.getHours() * 60 + agora.getMinutes()
  return minutos >= ABERTURA_MINUTOS && minutos <= FECHAMENTO_MINUTOS
}

function DialogoItem({
  item,
  tamanhoInicial,
  aoFechar,
  aoAdicionar,
}: {
  item: Item
  tamanhoInicial?: string
  aoFechar: () => void
  aoAdicionar: (dados: {
    tamanhoId: string
    saborIds: string[]
    quantidade: number
    usarPromocao: boolean
  }) => void
}) {
  const [tamanhoId, setTamanhoId] = useState(tamanhoInicial ?? item.tamanhos[0]?.id ?? '')
  const [saborIds, setSaborIds] = useState<string[]>([])
  const [quantidade, setQuantidade] = useState(1)
  const [usarPromocao, setUsarPromocao] = useState(true)
  const saboresVisiveis = item.sabores.filter((sabor) => sabor.disponivel)
  const unitario = precoUnitario(item, tamanhoId) + extraSabores(item, saborIds)
  const total = aplicarPromocao(unitario, quantidade, item.promocao, usarPromocao)
  const faltaSabor = item.sabores.length > 0 && saborIds.length === 0

  const alternarSabor = (id: string) =>
    setSaborIds((atual) =>
      atual.includes(id) ? atual.filter((sabor) => sabor !== id) : [...atual, id],
    )

  return (
    <Dialog
      open
      onOpenChange={(aberto) => {
        if (!aberto) aoFechar()
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item.nome}</DialogTitle>
          <DialogDescription>
            {item.descricao || 'Escolha as opções para continuar.'}
          </DialogDescription>
        </DialogHeader>

        {item.imagem ? (
          <img
            src={item.imagem}
            alt={item.nome}
            className="h-44 w-full rounded-2xl object-cover"
          />
        ) : null}

        {item.tamanhos.length > 0 ? (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Tamanho</legend>
            <div className="grid grid-cols-2 gap-2">
              {item.tamanhos.map((tamanho) => {
                const selecionado = tamanhoId === tamanho.id
                return (
                  <button
                    key={tamanho.id}
                    type="button"
                    aria-pressed={selecionado}
                    onClick={() => setTamanhoId(tamanho.id)}
                    className={`flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2.5 text-left transition ${
                      selecionado
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    <span className="text-sm font-semibold">{tamanho.nome}</span>
                    <span className="text-xs">
                      {tamanho.precoPromocional > 0 &&
                      tamanho.precoPromocional < tamanho.preco ? (
                        <span className="mr-1.5 text-muted-foreground line-through">
                          {formatarPreco(tamanho.preco)}
                        </span>
                      ) : null}
                      <span className="font-bold text-primary">
                        {formatarPreco(precoDoTamanho(item, tamanho.id))}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        ) : null}

        {saboresVisiveis.length > 0 ? (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Sabores</legend>
            {saboresVisiveis.map((sabor) => (
              <label
                key={sabor.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                  saborIds.includes(sabor.id)
                    ? 'border-primary bg-primary/5'
                    : 'border-border'
                }`}
              >
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={saborIds.includes(sabor.id)}
                  onChange={() => alternarSabor(sabor.id)}
                />
                {sabor.imagem ? (
                  <img src={sabor.imagem} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{sabor.nome}</span>
                  {sabor.descricao ? (
                    <span className="block text-xs text-muted-foreground">{sabor.descricao}</span>
                  ) : null}
                </span>
                {sabor.preco > 0 ? (
                  <span className="shrink-0 text-xs font-semibold text-primary">
                    + {formatarPreco(sabor.preco)}
                  </span>
                ) : null}
              </label>
            ))}
          </fieldset>
        ) : null}

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3">
          <span className="text-sm font-medium">Quantidade</span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setQuantidade((atual) => Math.max(1, atual - 1))}
              aria-label="Diminuir quantidade"
            >
              <Minus aria-hidden="true" />
            </Button>
            <span className="w-8 text-center text-sm font-semibold">{quantidade}</span>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setQuantidade((atual) => atual + 1)}
              aria-label="Aumentar quantidade"
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
        </div>

        {item.promocao ? (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="accent-primary"
              checked={usarPromocao}
              onChange={(e) => setUsarPromocao(e.target.checked)}
            />
            Usar a promoção: {item.promocao.quantidade} por {formatarPreco(item.promocao.preco)}
          </label>
        ) : null}

        <DialogFooter>
          <Button variant="ghost" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button
            disabled={faltaSabor}
            onClick={() => aoAdicionar({ tamanhoId, saborIds, quantidade, usarPromocao })}
          >
            Adicionar · {formatarPreco(total)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DialogoComplementos({
  item,
  tamanhoId,
  grupos,
  selecionados,
  aoFechar,
  aoConfirmar,
}: {
  item: Item
  tamanhoId: string
  grupos: CategoriaComplemento[]
  selecionados: string[]
  aoFechar: () => void
  aoConfirmar: (ids: string[], irParaPedido: boolean) => void
}) {
  const [ids, setIds] = useState<string[]>(selecionados)
  const tamanho = item.tamanhos.find((atual) => atual.id === tamanhoId)
  const limites = {
    complemento: tamanho?.maxComplementos ?? 0,
    calda: tamanho?.maxCaldas ?? 0,
  }
  const tipoDaOpcao = (id: string): 'complemento' | 'calda' =>
    grupos.find((grupo) => grupo.opcoes.some((opcao) => opcao.id === id))?.tipo === 'calda'
      ? 'calda'
      : 'complemento'
  const usados = { complemento: 0, calda: 0 }
  for (const id of ids) usados[tipoDaOpcao(id)] += 1
  const visiveis = grupos
    .map((grupo) => ({ ...grupo, opcoes: grupo.opcoes.filter((c) => c.disponivel) }))
    .filter((grupo) => grupo.opcoes.length > 0)
  const extra = extraComplementos(item, ids)

  const alternar = (id: string) =>
    setIds((atual) => {
      if (atual.includes(id)) return atual.filter((valor) => valor !== id)
      const tipo = tipoDaOpcao(id)
      const limite = limites[tipo]
      const escolhidos = atual.filter((valor) => tipoDaOpcao(valor) === tipo).length
      if (limite > 0 && escolhidos >= limite) return atual
      return [...atual, id]
    })

  return (
    <Dialog open onOpenChange={aoFechar}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Complementos e coberturas</DialogTitle>
          <DialogDescription>
            Complete seu {item.nome} antes de finalizar o pedido. É opcional.
          </DialogDescription>
        </DialogHeader>

        {tamanho && (limites.complemento > 0 || limites.calda > 0) ? (
          <p className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            No tamanho {tamanho.nome} você pode escolher
            {limites.complemento > 0
              ? ` até ${limites.complemento} ${limites.complemento === 1 ? 'complemento' : 'complementos'}`
              : ''}
            {limites.complemento > 0 && limites.calda > 0 ? ' e' : ''}
            {limites.calda > 0
              ? ` até ${limites.calda} ${limites.calda === 1 ? 'calda/cobertura' : 'caldas/coberturas'}`
              : ''}
            .
          </p>
        ) : null}

        <div className="grid max-h-[55vh] gap-2 overflow-y-auto pr-1">
          {visiveis.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum complemento disponível.</p>
          ) : null}
          {visiveis.map((grupo) => {
            const tipo = grupo.tipo === 'calda' ? 'calda' : 'complemento'
            const limite = limites[tipo]
            const escolhidos = usados[tipo]
            return (
            <fieldset key={grupo.id} className="grid gap-2">
              <legend className="text-sm font-semibold">
                {grupo.nome}
                {limite > 0 ? (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {escolhidos} de {limite}
                  </span>
                ) : null}
              </legend>
              {grupo.descricao ? (
                <p className="text-xs text-muted-foreground">{grupo.descricao}</p>
              ) : null}
              {grupo.opcoes.map((complemento) => {
                const marcado = ids.includes(complemento.id)
                const bloqueado = !marcado && limite > 0 && escolhidos >= limite
                return (
                  <label
                    key={complemento.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                      bloqueado ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                    } ${marcado ? 'border-primary bg-primary/5' : 'border-border'}`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        className="accent-primary"
                        checked={marcado}
                        disabled={bloqueado}
                        onChange={() => alternar(complemento.id)}
                      />
                      {complemento.imagem ? (
                        <img
                          src={complemento.imagem}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        />
                      ) : null}
                      <span className="min-w-0">
                        <span className="block font-medium">{complemento.nome}</span>
                        {complemento.descricao ? (
                          <span className="block text-xs text-muted-foreground">
                            {complemento.descricao}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-primary">
                      {complemento.preco > 0 ? `+ ${formatarPreco(complemento.preco)}` : 'Grátis'}
                    </span>
                  </label>
                )
              })}
            </fieldset>
            )
          })}
        </div>

        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" onClick={() => aoConfirmar(ids, false)}>
            Continuar no cardápio
          </Button>
          <Button onClick={() => aoConfirmar(ids, true)}>
            Concluir pedido{extra > 0 ? ` · + ${formatarPreco(extra)}` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Na linha da promoção a quantidade muda de pacote em pacote (ex.: de 6 em 6). */
function passoDaLinha(entrada: LinhaMontada): number {
  if (entrada.linha.promocao && entrada.item.promocao) {
    return Math.max(1, Math.round(entrada.item.promocao.quantidade))
  }
  return 1
}

function precoDoTamanho(item: Item, tamanhoId: string): number {
  const tamanho = item.tamanhos.find((t) => t.id === tamanhoId)
  if (!tamanho) return precoUnitario(item, '')
  return tamanho.precoPromocional > 0 && tamanho.precoPromocional < tamanho.preco
    ? tamanho.precoPromocional
    : tamanho.preco
}

function ItemCard({
  item,
  dono,
  aoEscolher,
  aoEscolherTamanho,
  aoAdicionar,
  aoAdicionarPromocao,
  aoEditar,
}: {
  item: Item
  dono: boolean
  aoEscolher: (item: Item) => void
  aoEscolherTamanho: (item: Item, tamanhoId: string) => void
  aoAdicionar: (item: Item) => void
  aoAdicionarPromocao: (item: Item) => void
  aoEditar: (item: Item) => void
}) {
  const temTamanhos = item.tamanhos.length > 0
  return (
    <>
    <article
      className={`group flex gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        item.disponivel ? '' : 'opacity-60'
      }`}
    >
      {item.imagem ? (
        <img
          src={item.imagem}
          alt={item.nome}
          className="h-24 w-24 shrink-0 rounded-xl object-cover"
          referrerPolicy="no-referrer"
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold leading-tight">{item.nome}</h3>
          {dono ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0"
              onClick={() => aoEditar(item)}
              aria-label={`Editar ${item.nome}`}
              title="Editar produto"
            >
              <Pencil aria-hidden="true" />
            </Button>
          ) : null}
        </div>
        {item.descricao ? (
          <p className="text-sm leading-relaxed text-muted-foreground">{item.descricao}</p>
        ) : null}
        {temTamanhos ? null : (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-3">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Valor
              </span>
              <span className="text-base font-bold text-primary">
                {temDesconto(item, '') ? (
                  <span className="mr-1.5 text-xs font-normal text-muted-foreground line-through">
                    {formatarPreco(item.preco)}
                  </span>
                ) : null}
                {formatarPreco(precoUnitario(item, ''))}
              </span>
              <span className="text-xs text-muted-foreground">
                {item.minimo > 1
                  ? `Pedido mínimo: ${item.minimo} unidades`
                  : 'Pedido mínimo: 1 unidade'}
              </span>
              <Button
                size="sm"
                className="mt-1 w-full"
                onClick={() => aoAdicionar(item)}
                disabled={!item.disponivel}
                aria-label={`Adicionar ${item.nome}`}
              >
                <Plus aria-hidden="true" />
                Adicionar
              </Button>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border border-primary/30 bg-primary/5 p-3">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                Promoção
              </span>
              {item.promocao ? (
                <>
                  <span className="text-base font-bold text-primary">
                    {item.promocao.quantidade} por {formatarPreco(item.promocao.preco)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Leve {item.promocao.quantidade} unidades por esse valor
                  </span>
                  <Button
                    size="sm"
                    className="mt-1 w-full"
                    onClick={() => aoAdicionarPromocao(item)}
                    disabled={!item.disponivel}
                    aria-label={`Adicionar promoção de ${item.nome}`}
                  >
                    <Plus aria-hidden="true" />
                    Adicionar
                  </Button>
                </>
              ) : (
                <span className="text-xs text-muted-foreground">Sem promoção no momento</span>
              )}
            </div>
          </div>
        )}
        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground"
            >
              {tag}
            </span>
          ))}
          {!item.disponivel ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              Esgotado
            </span>
          ) : null}
        </div>
      </div>
    </article>
      {temTamanhos ? (
        <div
          className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-4 lg:col-span-3"
          role="group"
          aria-label={`Tamanhos de ${item.nome}`}
        >
          {item.tamanhos.map((tamanho) => {
            const frase = tamanho.frase
            const maxComplementos = tamanho.maxComplementos ?? 0
            const maxCaldas = tamanho.maxCaldas ?? 0
            const partes: string[] = []
            if (maxComplementos) {
              partes.push(
                `${maxComplementos} ${maxComplementos === 1 ? 'complemento' : 'complementos'}`,
              )
            }
            if (maxCaldas) {
              partes.push(`${maxCaldas} ${maxCaldas === 1 ? 'calda/cobertura' : 'caldas/coberturas'}`)
            }
            return (
              <button
                key={tamanho.id}
                type="button"
                disabled={!item.disponivel}
                onClick={() => aoEscolherTamanho(item, tamanho.id)}
                aria-label={`Escolher ${item.nome} ${tamanho.nome} por ${formatarPreco(precoDoTamanho(item, tamanho.id))}`}
                className="flex flex-col items-start gap-1.5 rounded-2xl border border-border/70 bg-card p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md disabled:pointer-events-none disabled:opacity-50"
              >
                <span className="text-base font-bold">{tamanho.nome}</span>
                <span className="text-sm">
                  {tamanho.precoPromocional > 0 && tamanho.precoPromocional < tamanho.preco ? (
                    <span className="mr-1.5 text-muted-foreground line-through">
                      {formatarPreco(tamanho.preco)}
                    </span>
                  ) : null}
                  <span className="font-bold text-primary">
                    {formatarPreco(precoDoTamanho(item, tamanho.id))}
                  </span>
                </span>
                {frase ? (
                  <span className="text-xs italic leading-snug text-muted-foreground">{frase}</span>
                ) : null}
                {partes.length > 0 ? (
                  <span className="mt-auto rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                    {partes.join(' + ')}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </>
  )
}

export function Cardapio() {
  const {
    cardapio,
    adicionarLinha,
    definirQuantidade,
    alternarPromocao,
    definirComplementos,
    limparCarrinho,
    linhasCarrinho,
    totalCarrinho,
    quantidadeCarrinho,
    limites,
    problemas,
  } = useCardapio()
  const navigate = useNavigate()
  const { destravado, entrar, sair } = usarAcessoDono()
  const [busca, setBusca] = useState('')
  const [carrinhoAberto, setCarrinhoAberto] = useState(false)
  const [senhaAberta, setSenhaAberta] = useState(false)
  const [senha, setSenha] = useState('')
  const [erroSenha, setErroSenha] = useState('')
  const [itemAberto, setItemAberto] = useState<{ item: Item; tamanhoId?: string } | null>(null)
  const [complementoAberto, setComplementoAberto] = useState<{
    chave: string
    item: Item
    tamanhoId: string
    saborIds: string[]
    selecionados: string[]
  } | null>(null)

  const { config, categorias } = cardapio
  /** Item esgotado sai da tela do cliente e continua no painel administrativo. */
  const itens = cardapio.itens.filter((item) => item.disponivel)
  const categoriasVisiveis = categorias.filter((c) => c.visivel)

  const itensFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return itens
    return itens.filter((item) =>
      [item.nome, item.descricao, ...item.tags, ...item.sabores.map((s) => s.nome)].some((campo) =>
        campo.toLowerCase().includes(termo),
      ),
    )
  }, [busca, itens])

  const handleAdicionarSimples = (item: Item) => {
    const { minimo, maximo } = limites(item.id)
    adicionarLinha({ itemId: item.id, quantidade: minimo })
    toast.success(
      minimo > 1
        ? `${minimo}x ${item.nome} adicionado (mínimo de ${minimo} unidades)`
        : maximo === 1
          ? `1x ${item.nome} adicionado (1 unidade de cada produto)`
          : `${item.nome} adicionado ao pedido`,
    )
  }

  const abrirEditor = (itemId: string | null) => {
    window.sessionStorage.setItem('casa-do-sorvete:abrir-item', itemId ?? 'novo')
    navigate('/admin')
  }

  const abrirLapis = () => {
    if (destravado) {
      abrirEditor(null)
      return
    }
    setSenha('')
    setErroSenha('')
    setSenhaAberta(true)
  }

  const confirmarSenha = () => {
    if (!entrar(senha.trim())) {
      setErroSenha('Senha incorreta. Tente novamente.')
      return
    }
    setSenhaAberta(false)
    abrirEditor(null)
  }

  const handleAdicionarPromocao = (item: Item) => {
    const promocao = item.promocao
    if (!promocao) return
    const pacote = Math.max(1, Math.round(promocao.quantidade))
    const { maximo } = limites(item.id, true)
    const existente = linhasCarrinho.find(
      (entrada) => entrada.linha.promocao === true && entrada.item.id === item.id,
    )
    if (existente && existente.linha.quantidade >= maximo) {
      toast.error(
        `${item.nome}: 1 promoção por pedido, porque sua sacola já tem sorvete, açaí ou creme.`,
      )
      return
    }
    adicionarLinha({ itemId: item.id, quantidade: pacote, usarPromocao: true, promocao: true })
    toast.success(
      `Promoção adicionada: ${pacote}x ${item.nome} por ${formatarPreco(promocao.preco)}`,
    )
  }

  const handleEscolher = (item: Item) => {
    if (item.tamanhos.length === 0 && item.sabores.length === 0) {
      handleAdicionarSimples(item)
      return
    }
    setItemAberto({ item })
  }

  const handleEscolherTamanho = (item: Item, tamanhoId: string) => {
    setItemAberto({ item, tamanhoId })
  }

  const finalizar = () => {
    if (linhasCarrinho.length === 0) return
    if (problemas.length > 0) {
      toast.error(problemas[0])
      return
    }
    const texto = mensagemPedido(
      config.nome,
      linhasCarrinho.map((entrada) => ({
        nome: entrada.descricao,
        quantidade: entrada.linha.quantidade,
        total: entrada.total,
      })),
      totalCarrinho,
    )
    window.open(linkWhatsapp(config.whatsapp, texto), '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Logo src={config.logo} className="size-11 shrink-0 shadow-sm" alt={`Logo ${config.nome}`} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold leading-tight">{config.nome}</p>
            <a
              href={linkInstagram(config.instagram)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-primary"
            >
              <InstagramIcon className="size-3.5" />
              @{config.instagram.replace(/^@/, '')}
            </a>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={abrirLapis}
            aria-label="Adicionar ou editar produtos"
            title="Adicionar ou editar produtos"
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            className="relative"
            onClick={() => setCarrinhoAberto(true)}
            aria-label="Abrir pedido"
          >
            <ShoppingBag aria-hidden="true" />
            <span className="hidden sm:inline">Pedido</span>
            {quantidadeCarrinho > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {quantidadeCarrinho}
              </span>
            ) : null}
          </Button>
        </div>
      </header>

      {destravado ? (
        <div className="border-b border-primary/20 bg-primary/5">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2 text-sm sm:px-6">
            <span className="font-semibold text-primary">Modo dono</span>
            <Button size="sm" onClick={() => abrirEditor(null)}>
              <Plus aria-hidden="true" /> Novo produto
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/admin')}>
              Abrir painel
            </Button>
            <Button size="sm" variant="ghost" onClick={sair}>
              Sair
            </Button>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <section
          className="relative mt-6 overflow-hidden rounded-3xl border border-[#5a2a35] bg-gradient-to-br from-[#2b1418] via-[#4a1d2b] to-[#2b1418] p-6 shadow-sm sm:p-10"
          style={
            config.imagemCapa
              ? { backgroundImage: `url(${config.imagemCapa})`, backgroundSize: 'cover', backgroundPosition: 'center' }
              : undefined
          }
        >
          {config.imagemCapa ? (
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#2b1418]/95 via-[#3a1a1f]/85 to-[#2b1418]/75"
              aria-hidden="true"
            />
          ) : null}
          <div className="relative">
          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <Logo
              src={config.logo}
              className="size-24 shrink-0 border-4 border-[#f2c14e]/70 shadow-lg sm:size-32"
              alt={`Logo ${config.nome}`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#f08cae]">
                Cardápio digital
              </p>
              <h1 className="mt-2 whitespace-nowrap font-display text-[clamp(0.95rem,3.1vw,2.75rem)] font-bold leading-tight tracking-tight text-[#fbe9d0]">
                Casa do Sorvete gourmet &amp; açaiteria
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#f3d9c0]/85 sm:mx-0 sm:text-base">
                SORVETES GOURMET - AÇAÍ &amp; CREMES - PICOLES - CREMOSINHO
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fbe9d0]/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-[#fbe9d0]">
                  <Clock className="size-3.5 text-[#f2c14e]" aria-hidden="true" />
                  {HORARIO_LOJA}
                </span>
                {lojaAbertaAgora() ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6fd39b]/40 bg-[#2f7d4f]/30 px-3 py-1.5 text-xs font-semibold text-[#a8ecc6]">
                    <span className="size-2 rounded-full bg-[#6fd39b]" aria-hidden="true" />
                    Disponível
                  </span>
                ) : null}
                <a
                  href={linkMapa(config.endereco)}
                  target="_blank"
                  rel="noreferrer"
                  title="Abrir a rota no Google Maps"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#fbe9d0]/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-[#fbe9d0] transition hover:border-[#f2c14e]/70 hover:bg-white/20"
                >
                  <MapPin className="size-3.5 text-[#f2c14e]" aria-hidden="true" />
                  {config.endereco}
                </a>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
                <Button
                  size="lg"
                  className="bg-[#c2255c] text-white hover:bg-[#a81f50]"
                  onClick={() =>
                    document.getElementById('cardapio')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  {config.textoBotao || 'Ver o cardápio'}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-[#fbe9d0]/40 bg-white/10 text-[#fbe9d0] hover:bg-white/20 hover:text-white"
                  onClick={finalizar}
                >
                  <ShoppingBag aria-hidden="true" />
                  Pedir pelo WhatsApp
                </Button>
              </div>
            </div>
          </div>
          </div>
        </section>

        <section id="cardapio" className="mt-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Nosso cardápio</h2>
              <p className="text-sm text-muted-foreground">
                Escolha seus sabores e finalize o pedido pelo WhatsApp.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar sabor…"
                className="h-10 pl-9"
                aria-label="Buscar no cardápio"
              />
            </div>
          </div>

          <nav className="mt-5 flex flex-wrap gap-2" aria-label="Categorias">
            {categoriasVisiveis.map((categoria) => (
              <a
                key={categoria.id}
                href={`#${categoria.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium shadow-xs transition hover:border-primary/40 hover:text-primary"
              >
                <span aria-hidden="true">{categoria.emoji}</span>
                {categoria.nome}
              </a>
            ))}
          </nav>

          <div className="mt-8 space-y-12">
            {categoriasVisiveis.map((categoria) => {
              const itensDaCategoria = itensFiltrados.filter(
                (item) => item.categoriaId === categoria.id,
              )
              if (itensDaCategoria.length === 0) return null
              return (
                <section key={categoria.id} id={categoria.id} className="scroll-mt-28">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-11 items-center justify-center rounded-2xl bg-accent text-xl"
                      aria-hidden="true"
                    >
                      {categoria.emoji}
                    </span>
                    <div>
                      <h3 className="text-xl font-bold tracking-tight">{categoria.nome}</h3>
                      {categoria.descricao ? (
                        <p className="text-sm text-muted-foreground">{categoria.descricao}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {itensDaCategoria.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        dono={destravado}
                        aoEscolher={handleEscolher}
                        aoEscolherTamanho={handleEscolherTamanho}
                        aoAdicionar={handleAdicionarSimples}
                        aoAdicionarPromocao={handleAdicionarPromocao}
                        aoEditar={(produto) => abrirEditor(produto.id)}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
            {categoriasVisiveis.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                Nenhuma categoria publicada ainda.
              </p>
            ) : null}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70 bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-semibold">{config.nome}</p>
            <a
              href={linkMapa(config.endereco)}
              target="_blank"
              rel="noreferrer"
              title="Abrir a rota no Google Maps"
              className="mt-1 inline-flex items-center gap-1.5 text-muted-foreground transition hover:text-primary"
            >
              <MapPin className="size-4" aria-hidden="true" />
              {config.endereco}
            </a>
            <p className="text-muted-foreground">{config.horario}</p>
          </div>
          <div className="flex flex-col gap-2">
            <a
              href={linkInstagram(config.instagram)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
            >
              <InstagramIcon className="size-4" />
              @{config.instagram.replace(/^@/, '')}
            </a>
            <a
              href={linkWhatsapp(config.whatsapp)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              Falar no WhatsApp {formatarWhatsapp(config.whatsapp)}
            </a>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 text-xs text-muted-foreground transition hover:text-primary"
            >
              Painel administrativo
            </Link>
          </div>
        </div>
      </footer>

      {senhaAberta ? (
        <Dialog open onOpenChange={setSenhaAberta}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Acesso do dono</DialogTitle>
              <DialogDescription>
                Digite a senha para adicionar ou editar produtos, sabores, tamanhos e valores.
              </DialogDescription>
            </DialogHeader>

            <div>
              <Label htmlFor="senha-dono">Senha</Label>
              <Input
                id="senha-dono"
                type="password"
                className="mt-1.5"
                value={senha}
                autoFocus
                onChange={(e) => {
                  setSenha(e.target.value)
                  setErroSenha('')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmarSenha()
                }}
                placeholder="••••••"
              />
              {erroSenha ? <p className="mt-2 text-xs text-destructive">{erroSenha}</p> : null}
            </div>

            <DialogFooter>
              <Button variant="ghost" onClick={() => setSenhaAberta(false)}>
                Cancelar
              </Button>
              <Button onClick={confirmarSenha}>
                <Lock aria-hidden="true" />
                Entrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {itemAberto ? (
        <DialogoItem
          item={itemAberto.item}
          tamanhoInicial={itemAberto.tamanhoId}
          aoFechar={() => setItemAberto(null)}
          aoAdicionar={(dados) => {
            const item = itemAberto.item
            adicionarLinha({ itemId: item.id, ...dados })
            toast.success(`${item.nome} adicionado ao pedido`)
            setItemAberto(null)
            if (item.complementos.some((complemento) => complemento.disponivel)) {
              setComplementoAberto({
                chave: montarChave(item.id, dados.tamanhoId, dados.saborIds),
                item,
                tamanhoId: dados.tamanhoId,
                saborIds: dados.saborIds,
                selecionados: [],
              })
            }
          }}
        />
      ) : null}

      {complementoAberto ? (
        <DialogoComplementos
          item={complementoAberto.item}
          tamanhoId={complementoAberto.tamanhoId}
          grupos={gruposComplementos(cardapio, complementoAberto.item)}
          selecionados={complementoAberto.selecionados}
          aoFechar={() => setComplementoAberto(null)}
          aoConfirmar={(ids, irParaPedido) => {
            definirComplementos(complementoAberto.chave, ids)
            setComplementoAberto(null)
            if (irParaPedido) setCarrinhoAberto(true)
          }}
        />
      ) : null}

      {carrinhoAberto ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Fechar pedido"
            className="absolute inset-0 bg-black/50"
            onClick={() => setCarrinhoAberto(false)}
          />
          <aside className="relative flex h-full w-full max-w-md flex-col bg-background shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-lg font-bold">Seu pedido</h2>
              <Button variant="ghost" size="icon" onClick={() => setCarrinhoAberto(false)}>
                <X aria-hidden="true" />
                <span className="sr-only">Fechar</span>
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {linhasCarrinho.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  Seu pedido está vazio. Escolha seus sabores favoritos no cardápio.
                </p>
              ) : (
                <ul className="space-y-3">
                  {linhasCarrinho.map((entrada) => (
                    <li
                      key={entrada.linha.chave}
                      className="rounded-2xl border border-border/70 bg-card p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold leading-snug">{entrada.descricao}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatarPreco(
                              precoUnitario(entrada.item, entrada.linha.tamanhoId) +
                                extraSabores(entrada.item, entrada.linha.saborIds) +
                                extraComplementos(entrada.item, entrada.linha.complementoIds),
                            )}{' '}
                            cada
                          </p>
                          {entrada.item.complementos.length > 0 ? (
                            <Button
                              variant="link"
                              size="sm"
                              className="h-auto p-0 text-xs"
                              onClick={() =>
                                setComplementoAberto({
                                  chave: entrada.linha.chave,
                                  item: entrada.item,
                                  tamanhoId: entrada.linha.tamanhoId,
                                  saborIds: entrada.linha.saborIds,
                                  selecionados: entrada.linha.complementoIds,
                                })
                              }
                            >
                              Complementos e coberturas
                            </Button>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-sm font-bold text-primary">
                          {formatarPreco(entrada.total)}
                        </span>
                      </div>
                      {entrada.linha.promocao && entrada.item.promocao ? (
                        <p className="mt-2 text-xs font-medium text-primary">
                          Promoção: {entrada.item.promocao.quantidade} por{' '}
                          {formatarPreco(entrada.item.promocao.preco)}
                        </p>
                      ) : entrada.item.promocao ? (
                        <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            className="accent-primary"
                            checked={entrada.linha.usarPromocao}
                            onChange={() => alternarPromocao(entrada.linha.chave)}
                          />
                          Promoção: {entrada.item.promocao.quantidade} por{' '}
                          {formatarPreco(entrada.item.promocao.preco)}
                        </label>
                      ) : null}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            disabled={entrada.linha.quantidade <= entrada.minimo}
                            onClick={() =>
                              definirQuantidade(
                                entrada.linha.chave,
                                entrada.linha.quantidade - passoDaLinha(entrada),
                              )
                            }
                            aria-label={`Diminuir ${entrada.item.nome}`}
                          >
                            <Minus aria-hidden="true" />
                          </Button>
                          <span className="w-8 text-center text-sm font-semibold">
                            {entrada.linha.quantidade}
                          </span>
                          <Button
                            variant="outline"
                            size="icon-sm"
                            disabled={entrada.linha.quantidade >= entrada.maximo}
                            onClick={() =>
                              definirQuantidade(
                                entrada.linha.chave,
                                entrada.linha.quantidade + passoDaLinha(entrada),
                              )
                            }
                            aria-label={`Aumentar ${entrada.item.nome}`}
                          >
                            <Plus aria-hidden="true" />
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => definirQuantidade(entrada.linha.chave, 0)}
                          aria-label={`Remover ${entrada.item.nome}`}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                      {entrada.linha.promocao &&
                      entrada.item.promocao &&
                      entrada.maximo <= entrada.item.promocao.quantidade ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          1 promoção de cada produto, porque sua sacola já tem sorvete, açaí ou
                          creme.
                        </p>
                      ) : entrada.maximo === 1 ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          1 unidade de cada produto, porque sua sacola já tem sorvete, açaí ou creme.
                        </p>
                      ) : null}
                      {entrada.minimo > 1 && !entrada.linha.promocao ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Mínimo de {entrada.minimo} unidades.
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-border px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total</span>
                <span className="text-xl font-bold text-primary">
                  {formatarPreco(totalCarrinho)}
                </span>
              </div>
              {problemas.length > 0 ? (
                <p className="mt-2 text-xs text-destructive">{problemas[0]}</p>
              ) : null}
              <Button className="mt-4 w-full" size="lg" onClick={finalizar} disabled={!linhasCarrinho.length}>
                Finalizar pelo WhatsApp
              </Button>
              {linhasCarrinho.length > 0 ? (
                <Button
                  variant="ghost"
                  className="mt-2 w-full text-muted-foreground"
                  onClick={limparCarrinho}
                >
                  <Trash2 aria-hidden="true" />
                  Limpar pedido
                </Button>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  )
}
