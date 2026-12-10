import { useEffect, useState } from 'react'

type Props = {
  src?: string
  alt?: string
  className?: string
}

function Sorvete({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Logo Casa do Sorvete">
      <path d="M17 20h14l-2.4 13a3 3 0 0 1-3 2.6h-3.2a3 3 0 0 1-3-2.6L17 20Z" fill="#fff7ef" />
      <path d="M17 20h14l-.8 4.2H17.8L17 20Z" fill="#f7c9b0" />
      <circle cx="24" cy="13" r="4.4" fill="#fff7ef" />
      <path d="M24 8.6c.9 1.6 2.4 2.3 4 2.6" stroke="#f7c9b0" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  )
}

/**
 * Logo da loja. Usa a foto do perfil (config.logo) quando houver uma URL válida
 * e volta para o desenho de sorvete se a imagem não carregar.
 */
export function Logo({ src, alt = 'Logo da loja', className = 'size-10' }: Props) {
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    setFalhou(false)
  }, [src])

  const usarFoto = Boolean(src) && !falhou

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#c2255c] via-[#7a1f3d] to-[#3a1a1f] ${className}`}
    >
      {usarFoto ? (
        <img
          src={src}
          alt={alt}
          className="size-full object-cover"
          onError={() => setFalhou(true)}
          referrerPolicy="no-referrer"
        />
      ) : (
        <Sorvete className="size-3/5" />
      )}
    </span>
  )
}
