import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { CardapioProvider } from '@/lib/store'
import { Cardapio } from '@/pages/Cardapio'
import { Admin } from '@/pages/Admin'

export default function App() {
  return (
    <CardapioProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Cardapio />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Cardapio />} />
        </Routes>
        <Toaster position="top-center" richColors />
      </BrowserRouter>
    </CardapioProvider>
  )
}
