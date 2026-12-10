import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LogOut,
  Palette,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react'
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
import { novoId, usarAcessoDono, useCardapio, usarPin } from '@/lib/store'
import { formatarPreco } from '@/lib/format'
import type {
  Categoria,
  CategoriaComplemento,
  Config,
  Item,
  RegraCategoria,
} from '@/types'

const ABAS = [
  { id: 'colunas', rotulo: 'Colunas', icone: LayoutGrid },
  { id: 'itens', rotulo: 'Itens', icone: ImageIcon },
  { id: 'categorias', rotulo: 'Categorias', icone: Layers },
  { id: 'visual', rotulo: 'Visual', icone: Palette },
  { id: 'dados', rotulo: 'Dados', icone: Save },
] as const

type Aba = (typeof ABAS)[number]['id']

type FormCategoria = {
  id: string | null
  nome: string
  emoji: string
  descricao: string
  visivel: boolean
  regra: RegraCategoria
}

type FormTamanho = {
  id: string
  nome: string
  preco: string
  precoPromocional: string
  frase: string
  maxComplementos: string
  maxCaldas: string
}
type FormSabor = {
  id: string
  nome: string
  descricao: string
  preco: string
  imagem: string
  disponivel: boolean
}

type FormComplemento = {
  id: string
  nome: string
  descricao: string
  preco: string
  imagem: string
  disponivel: boolean
}

type FormCategoriaComplemento = {
  id: string | null
  nome: string
  descricao: string
  tipo: 'complemento' | 'calda'
  opcoes: FormComplemento[]
}

type FormItem = {
  id: string | null
  categoriaId: string
  nome: string
  descricao: string
  preco: string
  precoPromocional: string
  imagem: string
  tags: string
  disponivel: boolean
  tamanhos: FormTamanho[]
  sabores: FormSabor[]
  complementoCategoriaIds: string[]
  promocaoQuantidade: string
  promocaoPreco: string
  minimo: string
}

function paraNumero(texto: string): number {
  const valor = Number(texto.replace(',', '.'))
  return Number.isFinite(valor) && valor >= 0 ? valor : 0
}

type SecoesItem = {
  precoUnico: boolean
  tamanhos: boolean
  sabores: boolean
  complementos: boolean
  promocao: boolean
}

/**
 * Cada coluna mostra só o que o tipo de produto usa:
 * - principal (sorvete, açaí e cremes): tamanhos, sabores e categorias de complementos;
 * - combo (picolé, cremosinho): preço único, promoção e pedido mínimo;
 * - livre: tudo.
 */
function secoesDaColuna(regra: RegraCategoria | undefined): SecoesItem {
  if (regra === 'principal') {
    return { precoUnico: false, tamanhos: true, sabores: true, complementos: true, promocao: false }
  }
  if (regra === 'combo') {
    return { precoUnico: true, tamanhos: false, sabores: false, complementos: false, promocao: true }
  }
  return { precoUnico: true, tamanhos: true, sabores: true, complementos: true, promocao: true }
}

function lerImagem(arquivo: File, aoCarregar: (base64: string) => void) {
  const leitor = new FileReader()
  leitor.onload = () => aoCarregar(String(leitor.result ?? ''))
  leitor.readAsDataURL(arquivo)
}

export function Admin() {
  const {
    cardapio,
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
  } = useCardapio()
  const { definirPin } = usarPin()
  const { destravado, entrar: entrarDono, sair } = usarAcessoDono()
  const navegar = useNavigate()

  const categorias = useMemo(() => cardapio.categorias ?? [], [cardapio.categorias])
  const itens = useMemo(() => cardapio.itens ?? [], [cardapio.itens])
  const categoriasComplementos = useMemo(
    () => cardapio.categoriasComplementos ?? [],
    [cardapio.categoriasComplementos],
  )
  const config = cardapio.config

  const [pinDigitado, setPinDigitado] = useState('')
  const [erroPin, setErroPin] = useState('')
  const [aba, setAba] = useState<Aba>('colunas')
  const [categoriaAtiva, setCategoriaAtiva] = useState('')
  const [formCategoria, setFormCategoria] = useState<FormCategoria | null>(null)
  const [formItem, setFormItem] = useState<FormItem | null>(null)
  const [formComplementos, setFormComplementos] = useState<FormCategoriaComplemento | null>(null)
  const [novoPin, setNovoPin] = useState('')
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [saidaAberta, setSaidaAberta] = useState(false)
  const entradaArquivo = useRef<HTMLInputElement>(null)
  // Cardápio do momento em que o dono abriu o painel, para descartar o que foi alterado.
  const inicioPainel = useRef<string | null>(null)

  const categoriaSelecionada = categoriaAtiva || categorias[0]?.id || ''

  const entrar = () => {
    if (entrarDono(pinDigitado)) {
      setErroPin('')
      return
    }
    setErroPin('Senha incorreta. Tente novamente.')
  }

  const itensDaCategoria = itens.filter((item) => item.categoriaId === categoriaSelecionada)

  // Campos do formulário de item conforme a regra da coluna escolhida.
  const secoesForm = secoesDaColuna(
    categorias.find((categoria) => categoria.id === formItem?.categoriaId)?.regra,
  )

  const atualizarOpcao = (indice: number, patch: Partial<FormComplemento>) => {
    setFormComplementos((atual) =>
      atual
        ? {
            ...atual,
            opcoes: atual.opcoes.map((opcao, posicao) =>
              posicao === indice ? { ...opcao, ...patch } : opcao,
            ),
          }
        : atual,
    )
  }

  // Item aberto pelo lápis do cardápio: abre o formulário assim que o dono entra.
  useEffect(() => {
    if (!destravado) return
    const pendente = window.sessionStorage.getItem('casa-do-sorvete:abrir-item')
    if (!pendente) return
    window.sessionStorage.removeItem('casa-do-sorvete:abrir-item')
    setAba('itens')
    if (pendente === 'novo') {
      abrirNovoItem()
      return
    }
    const alvo = itens.find((item) => item.id === pendente)
    if (alvo) abrirEdicaoItem(alvo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destravado])

  useEffect(() => {
    if (!destravado || inicioPainel.current !== null) return
    inicioPainel.current = JSON.stringify(cardapio)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destravado])

  const voltarAoInicio = () => {
    setSaidaAberta(false)
    sair()
    navegar('/', { replace: true })
  }

  const salvarESair = () => {
    toast.success('Alterações salvas')
    voltarAoInicio()
  }

  const descartarESair = () => {
    if (inicioPainel.current) reverter(inicioPainel.current)
    toast.success('Alterações descartadas')
    voltarAoInicio()
  }

  const abrirNovaCategoria = () => {
    setFormCategoria({
      id: null,
      nome: '',
      emoji: '🍦',
      descricao: '',
      visivel: true,
      regra: 'livre',
    })
  }

  const abrirEdicaoCategoria = (categoria: Categoria) => {
    setFormCategoria({
      id: categoria.id,
      nome: categoria.nome,
      emoji: categoria.emoji,
      descricao: categoria.descricao,
      visivel: categoria.visivel,
      regra: categoria.regra ?? 'livre',
    })
  }

  const salvarCategoria = () => {
    if (!formCategoria) return
    const nome = formCategoria.nome.trim()
    if (!nome) {
      toast.error('Informe o nome da coluna')
      return
    }
    const dados = {
      nome,
      emoji: formCategoria.emoji.trim() || '🍦',
      descricao: formCategoria.descricao.trim(),
      visivel: formCategoria.visivel,
      regra: formCategoria.regra,
    }
    if (formCategoria.id) {
      atualizarCategoria(formCategoria.id, dados)
      toast.success('Coluna atualizada')
    } else {
      adicionarCategoria(dados)
      toast.success('Coluna criada')
    }
    setFormCategoria(null)
  }

  const abrirNovoItem = () => {
    if (!categoriaSelecionada) {
      toast.error('Crie uma coluna antes de adicionar itens')
      return
    }
    setFormItem({
      id: null,
      categoriaId: categoriaSelecionada,
      nome: '',
      descricao: '',
      preco: '',
      precoPromocional: '',
      imagem: '',
      tags: '',
      disponivel: true,
      tamanhos: [],
      sabores: [],
      complementoCategoriaIds: [],
      promocaoQuantidade: '',
      promocaoPreco: '',
      minimo: '1',
    })
  }

  const abrirEdicaoItem = (item: Item) => {
    setFormItem({
      id: item.id,
      categoriaId: item.categoriaId,
      nome: item.nome,
      descricao: item.descricao,
      preco: String(item.preco),
      precoPromocional: item.precoPromocional ? String(item.precoPromocional) : '',
      imagem: item.imagem,
      tags: item.tags.join(', '),
      disponivel: item.disponivel,
      tamanhos: item.tamanhos.map((tamanho) => ({
        id: tamanho.id,
        nome: tamanho.nome,
        preco: String(tamanho.preco),
        precoPromocional: tamanho.precoPromocional ? String(tamanho.precoPromocional) : '',
        frase: tamanho.frase ?? '',
        maxComplementos: tamanho.maxComplementos ? String(tamanho.maxComplementos) : '',
        maxCaldas: tamanho.maxCaldas ? String(tamanho.maxCaldas) : '',
      })),
      sabores: item.sabores.map((sabor) => ({
        id: sabor.id,
        nome: sabor.nome,
        descricao: sabor.descricao,
        preco: sabor.preco ? String(sabor.preco) : '',
        imagem: sabor.imagem,
        disponivel: sabor.disponivel,
      })),
      complementoCategoriaIds: item.complementoCategoriaIds ?? [],
      promocaoQuantidade: item.promocao ? String(item.promocao.quantidade) : '',
      promocaoPreco: item.promocao ? String(item.promocao.preco) : '',
      minimo: String(item.minimo ?? 1),
    })
  }

  const salvarItem = () => {
    if (!formItem) return
    const nome = formItem.nome.trim()
    if (!nome) {
      toast.error('Informe o nome do item')
      return
    }
    const secoes = secoesDaColuna(
      categorias.find((categoria) => categoria.id === formItem.categoriaId)?.regra,
    )
    const tamanhos = secoes.tamanhos
      ? formItem.tamanhos
          .filter((tamanho) => tamanho.nome.trim().length > 0)
          .map((tamanho) => ({
            id: tamanho.id,
            nome: tamanho.nome.trim(),
            preco: paraNumero(tamanho.preco),
            precoPromocional: paraNumero(tamanho.precoPromocional),
            frase: tamanho.frase.trim(),
            maxComplementos: Math.round(paraNumero(tamanho.maxComplementos)),
            maxCaldas: Math.round(paraNumero(tamanho.maxCaldas)),
          }))
      : []
    if (secoes.tamanhos && !secoes.precoUnico) {
      if (tamanhos.length === 0) {
        toast.error('Informe ao menos um tamanho com nome e preço')
        return
      }
      if (tamanhos.some((tamanho) => tamanho.preco <= 0)) {
        toast.error('Informe o preço de todos os tamanhos')
        return
      }
    }
    if (!secoes.tamanhos && formItem.preco.trim() === '') {
      toast.error('Informe um preço válido')
      return
    }
    const preco = secoes.precoUnico ? paraNumero(formItem.preco) : 0
    const promocaoQuantidade = Math.round(paraNumero(formItem.promocaoQuantidade))
    const promocaoPreco = paraNumero(formItem.promocaoPreco)
    const dados = {
      categoriaId: formItem.categoriaId,
      nome,
      descricao: formItem.descricao.trim(),
      preco,
      precoPromocional: secoes.precoUnico ? paraNumero(formItem.precoPromocional) : 0,
      imagem: formItem.imagem,
      tags: formItem.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0),
      disponivel: formItem.disponivel,
      tamanhos,
      sabores: (secoes.sabores ? formItem.sabores : [])
        .filter((sabor) => sabor.nome.trim().length > 0)
        .map((sabor) => ({
          id: sabor.id,
          nome: sabor.nome.trim(),
          descricao: sabor.descricao.trim(),
          preco: paraNumero(sabor.preco),
          imagem: sabor.imagem.trim(),
          disponivel: sabor.disponivel,
        })),
      complementoCategoriaIds: secoes.complementos ? formItem.complementoCategoriaIds : [],
      complementos: [],
      promocao:
        secoes.promocao && promocaoQuantidade > 0 && promocaoPreco > 0
          ? { quantidade: promocaoQuantidade, preco: promocaoPreco }
          : null,
      minimo: secoes.promocao ? Math.max(1, Math.round(paraNumero(formItem.minimo) || 1)) : 1,
    }
    if (formItem.id) {
      atualizarItem(formItem.id, dados)
      toast.success('Item atualizado')
    } else {
      adicionarItem(dados)
      toast.success('Item adicionado ao cardápio')
    }
    setFormItem(null)
  }

  const abrirNovaCategoriaComplemento = () => {
    setFormComplementos({ id: null, nome: '', descricao: '', tipo: 'complemento', opcoes: [] })
  }

  const abrirEdicaoComplementos = (categoria: CategoriaComplemento) => {
    setFormComplementos({
      id: categoria.id,
      nome: categoria.nome,
      descricao: categoria.descricao,
      tipo: categoria.tipo === 'calda' ? 'calda' : 'complemento',
      opcoes: categoria.opcoes.map((opcao) => ({
        id: opcao.id,
        nome: opcao.nome,
        descricao: opcao.descricao,
        preco: opcao.preco ? String(opcao.preco) : '',
        imagem: opcao.imagem,
        disponivel: opcao.disponivel,
      })),
    })
  }

  const salvarComplementos = () => {
    if (!formComplementos) return
    const nome = formComplementos.nome.trim()
    if (!nome) {
      toast.error('Informe o nome da categoria')
      return
    }
    const dados = {
      nome,
      descricao: formComplementos.descricao.trim(),
      tipo: formComplementos.tipo,
      opcoes: formComplementos.opcoes
        .filter((opcao) => opcao.nome.trim().length > 0)
        .map((opcao) => ({
          id: opcao.id,
          nome: opcao.nome.trim(),
          descricao: opcao.descricao.trim(),
          preco: paraNumero(opcao.preco),
          imagem: opcao.imagem.trim(),
          disponivel: opcao.disponivel,
        })),
    }
    if (formComplementos.id) {
      atualizarCategoriaComplemento(formComplementos.id, dados)
      toast.success('Categoria atualizada')
    } else {
      adicionarCategoriaComplemento(dados)
      toast.success('Categoria criada')
    }
    setFormComplementos(null)
  }

  const removerComplementos = (categoria: CategoriaComplemento) => {
    removerCategoriaComplemento(categoria.id)
    if (formComplementos?.id === categoria.id) setFormComplementos(null)
    toast.success('Categoria removida')
  }

  const atualizarConfigLocal = (patch: Partial<Config>) => {
    atualizarConfig(patch)
  }

  const exportar = () => {
    const conteudo = JSON.stringify(cardapio, null, 2)
    const blob = new Blob([conteudo], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `cardapio-${config.nome.toLowerCase().replace(/\s+/g, '-')}.json`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Backup do cardápio exportado')
  }

  const importarArquivo = (arquivo: File) => {
    const leitor = new FileReader()
    leitor.onload = () => {
      const ok = importar(String(leitor.result ?? ''))
      if (ok) toast.success('Cardápio importado')
      else toast.error('Arquivo inválido')
    }
    leitor.readAsText(arquivo)
  }

  if (!destravado) {
    return (
      <main className="flex min-h-svh items-center justify-center px-4 py-16">
        <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
          <Logo src={config.logo} className="mx-auto size-16 shadow-sm" alt="Logo da loja" />
          <h1 className="mt-5 text-xl font-bold">Painel administrativo</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {config.nome} — entre com o PIN para gerenciar o cardápio.
          </p>
          <Input
            type="password"
            inputMode="numeric"
            value={pinDigitado}
            onChange={(e) => {
              setPinDigitado(e.target.value)
              setErroPin('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') entrar()
            }}
            placeholder="PIN"
            className="mt-5 text-center text-lg tracking-[0.4em]"
            aria-label="PIN de acesso"
          />
          {erroPin ? <p className="mt-2 text-sm text-destructive">{erroPin}</p> : null}
          <Button className="mt-5 w-full" onClick={entrar}>
            Entrar
          </Button>
          <p className="mt-4 text-xs text-muted-foreground">
            Acesso restrito ao dono da loja. A senha pode ser alterada em “Dados”.
          </p>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Logo src={config.logo} className="size-10 shrink-0" alt="Logo da loja" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{config.nome}</p>
            <p className="text-xs text-muted-foreground">Painel administrativo</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setSaidaAberta(true)}>
            <LogOut aria-hidden="true" />
            Sair
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <nav className="flex flex-wrap gap-2" aria-label="Seções do painel">
          {ABAS.map((opcao) => {
            const Icone = opcao.icone
            const ativo = aba === opcao.id
            return (
              <button
                key={opcao.id}
                type="button"
                onClick={() => setAba(opcao.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                  ativo
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border bg-card hover:bg-accent'
                }`}
              >
                <Icone className="size-4" aria-hidden="true" />
                {opcao.rotulo}
              </button>
            )
          })}
        </nav>

        {aba === 'colunas' ? (
          <section className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Colunas do cardápio</h2>
                <p className="text-sm text-muted-foreground">
                  Crie, renomeie, ordene e esconda as seções que aparecem para o cliente.
                </p>
              </div>
              <Button onClick={abrirNovaCategoria}>Nova coluna</Button>
            </div>

            <ul className="mt-5 space-y-3">
              {categorias.map((categoria) => (
                <li
                  key={categoria.id}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <span className="text-2xl" aria-hidden="true">
                    {categoria.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{categoria.nome}</p>
                    {categoria.descricao ? (
                      <p className="text-sm text-muted-foreground">{categoria.descricao}</p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {itens.filter((i) => i.categoriaId === categoria.id).length} itens
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => moverCategoria(categoria.id, -1)}
                      aria-label={`Mover ${categoria.nome} para cima`}
                    >
                      <ArrowUp aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => moverCategoria(categoria.id, 1)}
                      aria-label={`Mover ${categoria.nome} para baixo`}
                    >
                      <ArrowDown aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        atualizarCategoria(categoria.id, { visivel: !categoria.visivel })
                      }
                    >
                      {categoria.visivel ? (
                        <>
                          <Eye aria-hidden="true" /> Visível
                        </>
                      ) : (
                        <>
                          <EyeOff aria-hidden="true" /> Oculta
                        </>
                      )}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => abrirEdicaoCategoria(categoria)}>
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setConfirmar(`Coluna “${categoria.nome}” e seus itens`)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
              {categorias.length === 0 ? (
                <li className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Nenhuma coluna ainda. Clique em “Nova coluna” para começar.
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}

        {aba === 'itens' ? (
          <section className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Itens</h2>
                <p className="text-sm text-muted-foreground">
                  Adicione, edite e ordene os produtos de cada coluna.
                </p>
              </div>
              <Button onClick={abrirNovoItem}>Novo item</Button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {categorias.map((categoria) => (
                <button
                  key={categoria.id}
                  type="button"
                  onClick={() => setCategoriaAtiva(categoria.id)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    categoriaSelecionada === categoria.id
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-card hover:bg-accent'
                  }`}
                >
                  {categoria.emoji} {categoria.nome}
                </button>
              ))}
            </div>

            <ul className="mt-5 space-y-3">
              {itensDaCategoria.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  {item.imagem ? (
                    <img
                      src={item.imagem}
                      alt={item.nome}
                      className="size-16 shrink-0 rounded-xl object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{item.nome}</p>
                    {item.descricao ? (
                      <p className="text-sm text-muted-foreground">{item.descricao}</p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatarPreco(item.preco)}
                      {item.disponivel ? '' : ' · indisponível'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => moverItem(item.id, -1)}
                      aria-label={`Mover ${item.nome} para cima`}
                    >
                      <ArrowUp aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => moverItem(item.id, 1)}
                      aria-label={`Mover ${item.nome} para baixo`}
                    >
                      <ArrowDown aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => atualizarItem(item.id, { disponivel: !item.disponivel })}
                    >
                      {item.disponivel ? 'Esgotar' : 'Reativar'}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => abrirEdicaoItem(item)}>
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setConfirmar(`Item “${item.nome}”`)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
              {itensDaCategoria.length === 0 ? (
                <li className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Nenhum item nesta coluna. Clique em “Novo item” para adicionar.
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}

        {aba === 'categorias' ? (
          <section className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Categorias de complementos</h2>
                <p className="text-sm text-muted-foreground">
                  Crie uma vez (ex.: Caldas, Frutas) e marque em quais produtos ela aparece.
                </p>
              </div>
              <Button onClick={abrirNovaCategoriaComplemento}>
                <Plus aria-hidden="true" /> Nova categoria
              </Button>
            </div>

            <ul className="mt-5 grid gap-3">
              {categoriasComplementos.map((categoria) => {
                const usados = itens.filter((item) =>
                  item.complementoCategoriaIds.includes(categoria.id),
                )
                return (
                  <li key={categoria.id} className="rounded-2xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{categoria.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          {categoria.opcoes.length} opções
                          {categoria.tipo === 'calda' ? ' · caldas/coberturas' : ' · complementos'}
                          {categoria.descricao ? ` · ${categoria.descricao}` : ''}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {usados.length > 0
                            ? `Usada em: ${usados.map((item) => item.nome).join(', ')}`
                            : 'Ainda não está marcada em nenhum produto.'}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => abrirEdicaoComplementos(categoria)}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            setConfirmar(`Categoria de complementos “${categoria.nome}”`)
                          }
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </li>
                )
              })}
              {categoriasComplementos.length === 0 ? (
                <li className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Nenhuma categoria ainda. Clique em “Nova categoria” para começar.
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}

        {aba === 'visual' ? (
          <section className="mt-6">
            <h2 className="text-2xl font-bold tracking-tight">Visual</h2>
            <p className="text-sm text-muted-foreground">
              Ajuste a identidade que aparece no cardápio do cliente.
            </p>

            <div className="mt-5 grid gap-6 rounded-2xl border border-border bg-card p-6 sm:grid-cols-2">
              <div>
                <Label htmlFor="logo">Logotipo da loja</Label>
                <div className="mt-2 flex items-center gap-4">
                  <Logo src={config.logo} className="size-16 shrink-0" alt="Logo da loja" />
                  <div className="flex flex-col gap-2">
                    <input
                      ref={entradaArquivo}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const arquivo = e.target.files?.[0]
                        if (arquivo) lerImagem(arquivo, (base64) => atualizarConfigLocal({ logo: base64 }))
                      }}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => entradaArquivo.current?.click()}
                    >
                      <Upload aria-hidden="true" /> Enviar imagem
                    </Button>
                    {config.logo ? (
                      <Button size="sm" variant="ghost" onClick={() => atualizarConfigLocal({ logo: '' })}>
                        Remover logo
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="capa">Foto de capa da entrada</Label>
                <div className="mt-2 flex flex-col gap-2">
                  {config.imagemCapa ? (
                    <img
                      src={config.imagemCapa}
                      alt="Foto de capa"
                      className="h-32 w-full rounded-xl object-cover"
                    />
                  ) : null}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="capa-arquivo"
                    onChange={(e) => {
                      const arquivo = e.target.files?.[0]
                      if (arquivo) {
                        lerImagem(arquivo, (base64) =>
                          atualizarConfigLocal({ imagemCapa: base64 }),
                        )
                      }
                      e.target.value = ''
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => document.getElementById('capa-arquivo')?.click()}
                    >
                      <Upload aria-hidden="true" /> Enviar capa
                    </Button>
                    {config.imagemCapa ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => atualizarConfigLocal({ imagemCapa: '' })}
                      >
                        Remover capa
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="slogan">Slogan</Label>
                <Input
                  id="slogan"
                  className="mt-2"
                  value={config.slogan}
                  onChange={(e) => atualizarConfigLocal({ slogan: e.target.value })}
                />
                <Label className="mt-4 block" htmlFor="nome">
                  Nome da loja
                </Label>
                <Input
                  id="nome"
                  className="mt-2"
                  value={config.nome}
                  onChange={(e) => atualizarConfigLocal({ nome: e.target.value })}
                />
              </div>
            </div>
          </section>
        ) : null}

        {aba === 'dados' ? (
          <section className="mt-6">
            <h2 className="text-2xl font-bold tracking-tight">Dados da loja</h2>
            <p className="text-sm text-muted-foreground">
              Contato, endereço, PIN e backup do cardápio.
            </p>

            <div className="mt-5 grid gap-4 rounded-2xl border border-border bg-card p-6 sm:grid-cols-2">
              <div>
                <Label htmlFor="instagram">Instagram</Label>
                <Input
                  id="instagram"
                  className="mt-2"
                  value={config.instagram}
                  onChange={(e) => atualizarConfigLocal({ instagram: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="whatsapp">WhatsApp (com DDD)</Label>
                <Input
                  id="whatsapp"
                  className="mt-2"
                  value={config.whatsapp}
                  onChange={(e) => atualizarConfigLocal({ whatsapp: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="endereco">Endereço</Label>
                <Input
                  id="endereco"
                  className="mt-2"
                  value={config.endereco}
                  onChange={(e) => atualizarConfigLocal({ endereco: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="horario">Horário de funcionamento</Label>
                <Input
                  id="horario"
                  className="mt-2"
                  value={config.horario}
                  onChange={(e) => atualizarConfigLocal({ horario: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="novo-pin">Novo PIN de acesso</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Input
                    id="novo-pin"
                    className="max-w-40"
                    value={novoPin}
                    inputMode="numeric"
                    placeholder="Novo PIN"
                    onChange={(e) => setNovoPin(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (novoPin.trim().length < 4) {
                        toast.error('Use pelo menos 4 dígitos')
                        return
                      }
                      definirPin(novoPin.trim())
                      setNovoPin('')
                      toast.success('PIN atualizado')
                    }}
                  >
                    Salvar PIN
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-card p-6">
              <h3 className="font-semibold">Backup</h3>
              <p className="text-sm text-muted-foreground">
                Exporte o cardápio para guardar uma cópia ou importar em outro dispositivo.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" onClick={exportar}>
                  <Save aria-hidden="true" /> Exportar cardápio
                </Button>
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  id="importar"
                  onChange={(e) => {
                    const arquivo = e.target.files?.[0]
                    if (arquivo) importarArquivo(arquivo)
                    e.target.value = ''
                  }}
                />
                <Button variant="outline" onClick={() => document.getElementById('importar')?.click()}>
                  <Upload aria-hidden="true" /> Importar cardápio
                </Button>
                <Button variant="destructive" onClick={() => setConfirmar('Todo o cardápio atual')}>
                  <Trash2 aria-hidden="true" /> Restaurar padrão
                </Button>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      <Dialog open={formCategoria !== null} onOpenChange={(aberto) => !aberto && setFormCategoria(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{formCategoria?.id ? 'Editar coluna' : 'Nova coluna'}</DialogTitle>
            <DialogDescription>
              Colunas são as seções do cardápio que o cliente vê.
            </DialogDescription>
          </DialogHeader>
          {formCategoria ? (
            <div className="grid gap-4">
              <div>
                <Label htmlFor="coluna-nome">Nome</Label>
                <Input
                  id="coluna-nome"
                  className="mt-2"
                  value={formCategoria.nome}
                  onChange={(e) => setFormCategoria({ ...formCategoria, nome: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="coluna-emoji">Emoji</Label>
                <Input
                  id="coluna-emoji"
                  className="mt-2"
                  value={formCategoria.emoji}
                  onChange={(e) => setFormCategoria({ ...formCategoria, emoji: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="coluna-descricao">Descrição</Label>
                <Input
                  id="coluna-descricao"
                  className="mt-2"
                  value={formCategoria.descricao}
                  onChange={(e) =>
                    setFormCategoria({ ...formCategoria, descricao: e.target.value })
                  }
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={formCategoria.visivel}
                  onChange={(e) =>
                    setFormCategoria({ ...formCategoria, visivel: e.target.checked })
                  }
                />
                Mostrar esta coluna no cardápio
              </label>
              <div>
                <Label htmlFor="coluna-regra">Regra de venda</Label>
                <select
                  id="coluna-regra"
                  className="mt-2 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={formCategoria.regra}
                  onChange={(e) =>
                    setFormCategoria({
                      ...formCategoria,
                      regra: e.target.value as RegraCategoria,
                    })
                  }
                >
                  <option value="livre">Livre — sem mínimo</option>
                  <option value="principal">
                    Principal — libera 1 unidade de cada produto das colunas com mínimo
                  </option>
                  <option value="combo">
                    Com mínimo — só vale o mínimo de cada produto
                  </option>
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  Com um produto da coluna “Principal” na sacola, o cliente pode levar 1 unidade
                  de cada produto das colunas “Com mínimo”.
                </p>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormCategoria(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarCategoria}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={formItem !== null} onOpenChange={(aberto) => !aberto && setFormItem(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{formItem?.id ? 'Editar item' : 'Novo item'}</DialogTitle>
            <DialogDescription>
              Preencha os dados do produto. Use vírgula para separar as tags.
            </DialogDescription>
          </DialogHeader>
          {formItem ? (
            <div className="grid gap-4">
              <div>
                <Label htmlFor="item-coluna">Coluna</Label>
                <select
                  id="item-coluna"
                  className="mt-2 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={formItem.categoriaId}
                  onChange={(e) => setFormItem({ ...formItem, categoriaId: e.target.value })}
                >
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nome}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-muted-foreground">
                {secoesForm.tamanhos && !secoesForm.precoUnico
                  ? 'Esta coluna usa tamanhos, sabores e categorias de complementos.'
                  : !secoesForm.tamanhos
                    ? 'Esta coluna usa preço único, promoção e pedido mínimo.'
                    : 'Coluna livre: todos os campos ficam disponíveis.'}
              </p>
              <div>
                <Label htmlFor="item-nome">Nome</Label>
                <Input
                  id="item-nome"
                  className="mt-2"
                  value={formItem.nome}
                  onChange={(e) => setFormItem({ ...formItem, nome: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="item-descricao">Descrição</Label>
                <Input
                  id="item-descricao"
                  className="mt-2"
                  value={formItem.descricao}
                  onChange={(e) => setFormItem({ ...formItem, descricao: e.target.value })}
                />
              </div>
              {secoesForm.precoUnico ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="item-preco">Preço (R$)</Label>
                  <Input
                    id="item-preco"
                    className="mt-2"
                    inputMode="decimal"
                    placeholder="Usado quando não há tamanhos"
                    value={formItem.preco}
                    onChange={(e) => setFormItem({ ...formItem, preco: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="item-preco-promocional">Preço promocional (R$)</Label>
                  <Input
                    id="item-preco-promocional"
                    className="mt-2"
                    inputMode="decimal"
                    placeholder="Vazio = sem promoção"
                    value={formItem.precoPromocional}
                    onChange={(e) =>
                      setFormItem({ ...formItem, precoPromocional: e.target.value })
                    }
                  />
                </div>
              </div>
              ) : null}
              {secoesForm.promocao ? (
              <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="item-promo-quantidade">Promoção: unidades</Label>
                  <Input
                    id="item-promo-quantidade"
                    className="mt-2"
                    inputMode="numeric"
                    placeholder="Ex.: 6"
                    value={formItem.promocaoQuantidade}
                    onChange={(e) =>
                      setFormItem({ ...formItem, promocaoQuantidade: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="item-promo-preco">Promoção: preço total (R$)</Label>
                  <Input
                    id="item-promo-preco"
                    className="mt-2"
                    inputMode="decimal"
                    placeholder="Ex.: 5"
                    value={formItem.promocaoPreco}
                    onChange={(e) => setFormItem({ ...formItem, promocaoPreco: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="item-minimo">Mínimo de unidades</Label>
                  <Input
                    id="item-minimo"
                    className="mt-2"
                    inputMode="numeric"
                    placeholder="1"
                    value={formItem.minimo}
                    onChange={(e) => setFormItem({ ...formItem, minimo: e.target.value })}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Exemplo: promoção de 6 por R$ 5,00 com mínimo de 10 unidades. A promoção aparece
                como opção para o cliente na sacola.
              </p>
              </>
              ) : null}
              <div>
                <Label htmlFor="item-tags">Tags</Label>
                <Input
                  id="item-tags"
                  className="mt-2"
                  placeholder="Mais vendido, Premium"
                  value={formItem.tags}
                  onChange={(e) => setFormItem({ ...formItem, tags: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="item-imagem">Foto (URL)</Label>
                <Input
                  id="item-imagem"
                  className="mt-2"
                  value={formItem.imagem}
                  onChange={(e) => setFormItem({ ...formItem, imagem: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={formItem.disponivel}
                  onChange={(e) => setFormItem({ ...formItem, disponivel: e.target.checked })}
                />
                Item disponível
              </label>

              {secoesForm.tamanhos ? (
              <div className="rounded-2xl border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Tamanhos e preços</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setFormItem({
                        ...formItem,
                        tamanhos: [
                          ...formItem.tamanhos,
                          {
                            id: novoId('tam'),
                            nome: '',
                            preco: '',
                            precoPromocional: '',
                            frase: '',
                            maxComplementos: '',
                            maxCaldas: '',
                          },
                        ],
                      })
                    }
                  >
                    <Plus aria-hidden="true" /> Adicionar tamanho
                  </Button>
                </div>
                {formItem.tamanhos.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Sem tamanhos: o cliente compra pelo preço único informado acima.
                  </p>
                ) : null}
                <div className="mt-3 grid gap-2">
                  {formItem.tamanhos.map((tamanho, indice) => (
                    <div key={tamanho.id} className="grid gap-2 rounded-xl border border-border p-2">
                      <div className="grid grid-cols-[1fr_5.5rem_5.5rem_auto] items-center gap-2">
                      <Input
                        placeholder="200 ml"
                        aria-label="Nome do tamanho"
                        value={tamanho.nome}
                        onChange={(e) =>
                          setFormItem({
                            ...formItem,
                            tamanhos: formItem.tamanhos.map((atual, posicao) =>
                              posicao === indice ? { ...atual, nome: e.target.value } : atual,
                            ),
                          })
                        }
                      />
                      <Input
                        placeholder="Preço"
                        inputMode="decimal"
                        aria-label="Preço do tamanho"
                        value={tamanho.preco}
                        onChange={(e) =>
                          setFormItem({
                            ...formItem,
                            tamanhos: formItem.tamanhos.map((atual, posicao) =>
                              posicao === indice ? { ...atual, preco: e.target.value } : atual,
                            ),
                          })
                        }
                      />
                      <Input
                        placeholder="Promoção"
                        inputMode="decimal"
                        aria-label="Preço promocional do tamanho"
                        value={tamanho.precoPromocional}
                        onChange={(e) =>
                          setFormItem({
                            ...formItem,
                            tamanhos: formItem.tamanhos.map((atual, posicao) =>
                              posicao === indice
                                ? { ...atual, precoPromocional: e.target.value }
                                : atual,
                            ),
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remover tamanho"
                        onClick={() =>
                          setFormItem({
                            ...formItem,
                            tamanhos: formItem.tamanhos.filter((_, posicao) => posicao !== indice),
                          })
                        }
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                      </div>
                      <Input
                        placeholder="Frase de efeito (ex.: Pequeno no tamanho e grande na realidade)"
                        aria-label="Frase de efeito do tamanho"
                        value={tamanho.frase}
                        onChange={(e) =>
                          setFormItem({
                            ...formItem,
                            tamanhos: formItem.tamanhos.map((atual, posicao) =>
                              posicao === indice ? { ...atual, frase: e.target.value } : atual,
                            ),
                          })
                        }
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="grid gap-1 text-xs text-muted-foreground">
                          Complementos
                          <Input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            placeholder="0 = sem limite"
                            aria-label="Máximo de complementos do tamanho"
                            value={tamanho.maxComplementos}
                            onChange={(e) =>
                              setFormItem({
                                ...formItem,
                                tamanhos: formItem.tamanhos.map((atual, posicao) =>
                                  posicao === indice
                                    ? { ...atual, maxComplementos: e.target.value }
                                    : atual,
                                ),
                              })
                            }
                          />
                        </label>
                        <label className="grid gap-1 text-xs text-muted-foreground">
                          Caldas/coberturas
                          <Input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            placeholder="0 = sem limite"
                            aria-label="Máximo de caldas ou coberturas do tamanho"
                            value={tamanho.maxCaldas}
                            onChange={(e) =>
                              setFormItem({
                                ...formItem,
                                tamanhos: formItem.tamanhos.map((atual, posicao) =>
                                  posicao === indice
                                    ? { ...atual, maxCaldas: e.target.value }
                                    : atual,
                                ),
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
                {formItem.tamanhos.length > 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Cada tamanho tem nome, preço, preço promocional, frase de efeito e o limite de
                    complementos e caldas (0 = sem limite).
                  </p>
                ) : null}
              </div>
              ) : null}
              {secoesForm.sabores ? (
              <div className="rounded-2xl border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Sabores</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setFormItem({
                        ...formItem,
                        sabores: [
                          ...formItem.sabores,
                          {
                            id: novoId('sab'),
                            nome: '',
                            descricao: '',
                            preco: '',
                            imagem: '',
                            disponivel: true,
                          },
                        ],
                      })
                    }
                  >
                    <Plus aria-hidden="true" /> Adicionar sabor
                  </Button>
                </div>
                {formItem.sabores.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Sem sabores: o cliente adiciona o produto direto, sem escolher.
                  </p>
                ) : null}
                <div className="mt-3 grid gap-2">
                  {formItem.sabores.map((sabor, indice) => (
                    <div key={sabor.id} className="grid gap-2 rounded-xl border border-border p-2">
                      <div className="grid grid-cols-[1fr_6rem_auto] items-center gap-2">
                        <Input
                          placeholder="Nome do sabor"
                          aria-label="Nome do sabor"
                          value={sabor.nome}
                          onChange={(e) =>
                            setFormItem({
                              ...formItem,
                              sabores: formItem.sabores.map((atual, posicao) =>
                                posicao === indice ? { ...atual, nome: e.target.value } : atual,
                              ),
                            })
                          }
                        />
                        <Input
                          placeholder="+ R$"
                          inputMode="decimal"
                          aria-label="Preço extra do sabor"
                          value={sabor.preco}
                          onChange={(e) =>
                            setFormItem({
                              ...formItem,
                              sabores: formItem.sabores.map((atual, posicao) =>
                                posicao === indice ? { ...atual, preco: e.target.value } : atual,
                              ),
                            })
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Remover sabor"
                          onClick={() =>
                            setFormItem({
                              ...formItem,
                              sabores: formItem.sabores.filter((_, posicao) => posicao !== indice),
                            })
                          }
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Descrição do sabor (opcional)"
                        aria-label="Descrição do sabor"
                        value={sabor.descricao}
                        onChange={(e) =>
                          setFormItem({
                            ...formItem,
                            sabores: formItem.sabores.map((atual, posicao) =>
                              posicao === indice ? { ...atual, descricao: e.target.value } : atual,
                            ),
                          })
                        }
                      />
                      <Input
                        placeholder="Foto do sabor (URL, opcional)"
                        aria-label="Foto do sabor"
                        value={sabor.imagem}
                        onChange={(e) =>
                          setFormItem({
                            ...formItem,
                            sabores: formItem.sabores.map((atual, posicao) =>
                              posicao === indice ? { ...atual, imagem: e.target.value } : atual,
                            ),
                          })
                        }
                      />
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={sabor.disponivel}
                          onChange={(e) =>
                            setFormItem({
                              ...formItem,
                              sabores: formItem.sabores.map((atual, posicao) =>
                                posicao === indice
                                  ? { ...atual, disponivel: e.target.checked }
                                  : atual,
                              ),
                            })
                          }
                        />
                        Sabor disponível
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              ) : null}
              {secoesForm.complementos ? (
              <div className="rounded-2xl border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Categorias de complementos e coberturas</p>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Marque as categorias que este produto usa. As opções são criadas uma vez na aba
                  “Categorias” e valem para todos os produtos marcados. Salve o item e abra a aba
                  “Categorias” para criar ou editar.
                </p>
                <div className="mt-3 grid gap-2">
                  {categoriasComplementos.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Nenhuma categoria cadastrada. Crie na aba “Categorias”.
                    </p>
                  ) : null}
                  {categoriasComplementos.map((categoria) => (
                    <label key={categoria.id} className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={formItem.complementoCategoriaIds.includes(categoria.id)}
                        onChange={(e) =>
                          setFormItem({
                            ...formItem,
                            complementoCategoriaIds: e.target.checked
                              ? [...formItem.complementoCategoriaIds, categoria.id]
                              : formItem.complementoCategoriaIds.filter(
                                  (id) => id !== categoria.id,
                                ),
                          })
                        }
                      />
                      <span>
                        <span className="font-medium">{categoria.nome}</span>
                        <span className="block text-xs text-muted-foreground">
                          {categoria.opcoes.length} opções
                          {categoria.descricao ? ` · ${categoria.descricao}` : ''}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormItem(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarItem}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={formComplementos !== null}
        onOpenChange={(aberto) => !aberto && setFormComplementos(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {formComplementos?.id ? 'Editar categoria' : 'Nova categoria'}
            </DialogTitle>
            <DialogDescription>
              As opções desta categoria aparecem em todos os produtos em que ela for marcada.
            </DialogDescription>
          </DialogHeader>
          {formComplementos ? (
            <div className="grid gap-4">
              <div>
                <Label htmlFor="cc-nome">Nome da categoria</Label>
                <Input
                  id="cc-nome"
                  className="mt-2"
                  placeholder="Ex.: Caldas"
                  value={formComplementos.nome}
                  onChange={(e) =>
                    setFormComplementos({ ...formComplementos, nome: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="cc-descricao">Texto (opcional)</Label>
                <Input
                  id="cc-descricao"
                  className="mt-2"
                  value={formComplementos.descricao}
                  onChange={(e) =>
                    setFormComplementos({ ...formComplementos, descricao: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="cc-tipo">Conta como</Label>
                <select
                  id="cc-tipo"
                  className="mt-2 h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  value={formComplementos.tipo}
                  onChange={(e) =>
                    setFormComplementos({
                      ...formComplementos,
                      tipo: e.target.value === 'calda' ? 'calda' : 'complemento',
                    })
                  }
                >
                  <option value="complemento">Complemento</option>
                  <option value="calda">Calda/cobertura</option>
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  O limite de cada tipo vem do tamanho escolhido pelo cliente.
                </p>
              </div>
              <div className="rounded-2xl border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Opções</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setFormComplementos({
                        ...formComplementos,
                        opcoes: [
                          ...formComplementos.opcoes,
                          {
                            id: novoId('cmp'),
                            nome: '',
                            descricao: '',
                            preco: '',
                            imagem: '',
                            disponivel: true,
                          },
                        ],
                      })
                    }
                  >
                    <Plus aria-hidden="true" /> Adicionar opção
                  </Button>
                </div>
                <div className="mt-3 grid gap-3">
                  {formComplementos.opcoes.map((opcao, indice) => (
                    <div key={opcao.id} className="grid gap-2 rounded-xl border border-border p-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Input
                          placeholder="Nome da opção"
                          value={opcao.nome}
                          onChange={(e) => atualizarOpcao(indice, { nome: e.target.value })}
                        />
                        <Input
                          placeholder="Valor extra (R$)"
                          inputMode="decimal"
                          value={opcao.preco}
                          onChange={(e) => atualizarOpcao(indice, { preco: e.target.value })}
                        />
                      </div>
                      <Input
                        placeholder="Texto (opcional)"
                        value={opcao.descricao}
                        onChange={(e) => atualizarOpcao(indice, { descricao: e.target.value })}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          className="min-w-0 flex-1"
                          placeholder="URL da foto (opcional)"
                          value={opcao.imagem}
                          onChange={(e) => atualizarOpcao(indice, { imagem: e.target.value })}
                        />
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={opcao.disponivel}
                            onChange={(e) =>
                              atualizarOpcao(indice, { disponivel: e.target.checked })
                            }
                          />
                          disponível
                        </label>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            setFormComplementos({
                              ...formComplementos,
                              opcoes: formComplementos.opcoes.filter(
                                (_, posicao) => posicao !== indice,
                              ),
                            })
                          }
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {formComplementos.opcoes.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Nenhuma opção. Clique em “Adicionar opção”.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormComplementos(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarComplementos}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmar !== null} onOpenChange={(aberto) => !aberto && setConfirmar(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar exclusão</DialogTitle>
            <DialogDescription>{confirmar ? `Deseja excluir ${confirmar}?` : ''}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmar(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (confirmar?.startsWith('Todo o cardápio')) {
                  restaurar()
                  toast.success('Cardápio restaurado')
                } else if (confirmar?.startsWith('Coluna')) {
                  const alvo = categorias.find((c) => confirmar.includes(`“${c.nome}”`))
                  if (alvo) removerCategoria(alvo.id)
                  toast.success('Coluna removida')
                } else if (confirmar?.startsWith('Categoria de complementos')) {
                  const nome = confirmar.replace('Categoria de complementos “', '').replace('”', '')
                  const alvo = categoriasComplementos.find((c) => c.nome === nome)
                  if (alvo) removerComplementos(alvo)
                } else if (confirmar?.startsWith('Item')) {
                  const nome = confirmar.replace('Item “', '').replace('”', '')
                  const alvo = itens.find((i) => i.nome === nome)
                  if (alvo) removerItem(alvo.id)
                  toast.success('Item removido')
                }
                setConfirmar(null)
              }}
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={saidaAberta} onOpenChange={setSaidaAberta}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sair do painel</DialogTitle>
            <DialogDescription>
              Salvar mantém tudo o que você alterou. Descartar desfaz as alterações feitas desde que
              você entrou no painel. Nos dois casos, você volta para a tela inicial do site.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaidaAberta(false)}>
              Continuar no painel
            </Button>
            <Button variant="destructive" onClick={descartarESair}>
              Descartar
            </Button>
            <Button onClick={salvarESair}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
