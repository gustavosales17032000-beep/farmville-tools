import type { Item, LinhaCarrinho, Promocao, Tamanho } from '@/types'

export function formatarPreco(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor)
}

export function linkInstagram(usuario: string): string {
  const limpo = usuario.replace(/^@/, '').trim()
  return `https://instagram.com/${limpo}`
}

export function apenasDigitos(numero: string): string {
  return numero.replace(/\D/g, '')
}

/** Números brasileiros de 11 dígitos (DDD + 9 dígitos) recebem o código do país. */
export function numeroInternacional(numero: string): string {
  const limpo = apenasDigitos(numero)
  if (limpo.length === 11 && !limpo.startsWith('55')) return `55${limpo}`
  return limpo
}

export function formatarWhatsapp(numero: string): string {
  const limpo = apenasDigitos(numero)
  if (limpo.length === 11) return `(${limpo.slice(0, 2)}) ${limpo.slice(2, 7)}-${limpo.slice(7)}`
  if (limpo.length === 10) return `(${limpo.slice(0, 2)}) ${limpo.slice(2, 6)}-${limpo.slice(6)}`
  return numero
}

/** Abre o Google Maps com o alfinete em cima do endereço (sem traçar rota). */
export function linkMapa(endereco: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco.trim())}`
}

export function linkWhatsapp(numero: string, mensagem?: string): string {
  const base = `https://wa.me/${numeroInternacional(numero)}`
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base
}

/** Preço unitário: tamanho escolhido ou preço do próprio item, já com a promoção. */
export function precoUnitario(item: Item, tamanhoId: string): number {
  const tamanho = item.tamanhos.find((t) => t.id === tamanhoId)
  if (tamanho) {
    return tamanho.precoPromocional > 0 && tamanho.precoPromocional < tamanho.preco
      ? tamanho.precoPromocional
      : tamanho.preco
  }
  return item.precoPromocional > 0 && item.precoPromocional < item.preco
    ? item.precoPromocional
    : item.preco
}

export function precoOriginal(item: Item, tamanhoId: string): number {
  const tamanho = item.tamanhos.find((t) => t.id === tamanhoId)
  return tamanho ? tamanho.preco : item.preco
}

export function temDesconto(item: Item, tamanhoId: string): boolean {
  return precoUnitario(item, tamanhoId) < precoOriginal(item, tamanhoId)
}

/** Soma os extras dos sabores escolhidos. */
export function extraSabores(item: Item, saborIds: string[]): number {
  return saborIds.reduce((total, id) => {
    const sabor = item.sabores.find((s) => s.id === id)
    return total + (sabor ? sabor.preco : 0)
  }, 0)
}

/** Soma os extras dos complementos e coberturas escolhidos. */
export function extraComplementos(item: Item, complementoIds: string[]): number {
  return complementoIds.reduce((total, id) => {
    const complemento = item.complementos.find((c) => c.id === id)
    return total + (complemento ? complemento.preco : 0)
  }, 0)
}

/** Aplica promoções do tipo "6 por R$ 5,00" quando o cliente marca a opção. */
export function aplicarPromocao(
  unitario: number,
  quantidade: number,
  promocao: Promocao | null,
  usar: boolean,
): number {
  if (!usar || !promocao || promocao.quantidade <= 0 || promocao.preco <= 0) {
    return unitario * quantidade
  }
  const grupos = Math.floor(quantidade / promocao.quantidade)
  const resto = quantidade % promocao.quantidade
  return grupos * promocao.preco + resto * unitario
}

export function totalLinha(item: Item, linha: LinhaCarrinho): number {
  const unitario =
    precoUnitario(item, linha.tamanhoId) +
    extraSabores(item, linha.saborIds) +
    extraComplementos(item, linha.complementoIds ?? [])
  return aplicarPromocao(unitario, linha.quantidade, item.promocao, linha.usarPromocao)
}

/** Texto do item com tamanho e sabores, usado na sacola e no WhatsApp. */
export function descreverLinha(item: Item, linha: LinhaCarrinho): string {
  const partes: string[] = [item.nome]
  const tamanho: Tamanho | undefined = item.tamanhos.find((t) => t.id === linha.tamanhoId)
  if (tamanho) partes.push(tamanho.nome)
  const nomes = linha.saborIds
    .map((id) => item.sabores.find((s) => s.id === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
  if (nomes.length > 0) partes.push(nomes.join(', '))
  const extras = (linha.complementoIds ?? [])
    .map((id) => item.complementos.find((c) => c.id === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
  if (extras.length > 0) partes.push(`complementos: ${extras.join(', ')}`)
  return partes.join(' — ')
}

export function mensagemPedido(
  nome: string,
  linhas: { nome: string; quantidade: number; total: number }[],
  total: number,
): string {
  const corpo = linhas
    .map((linha) => `• ${linha.quantidade}x ${linha.nome} — ${formatarPreco(linha.total)}`)
    .join('\n')
  return `Olá! Gostaria de fazer um pedido na ${nome}:\n\n${corpo}\n\n*Total: ${formatarPreco(total)}*`
}
