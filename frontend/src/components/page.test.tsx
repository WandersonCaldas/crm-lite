import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchInput } from './page'

function Harness({ onSearch }: { onSearch: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <>
      <SearchInput
        value={value}
        placeholder="Buscar"
        onChange={(next) => {
          onSearch(next)
          setValue(next)
        }}
      />
      <button onClick={() => setValue('')}>Limpar filtros</button>
    </>
  )
}

describe('SearchInput', () => {
  it('avisa uma única vez, depois da pausa na digitação', async () => {
    const onSearch = vi.fn()
    render(<Harness onSearch={onSearch} />)
    await userEvent.type(screen.getByRole('searchbox'), 'São')
    expect(screen.getByRole('searchbox')).toHaveValue('São')
    await waitFor(() => expect(onSearch).toHaveBeenCalledWith('São'))
    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('acompanha a limpeza feita fora do campo', async () => {
    const onSearch = vi.fn()
    render(<Harness onSearch={onSearch} />)
    await userEvent.type(screen.getByRole('searchbox'), 'ana')
    await waitFor(() => expect(onSearch).toHaveBeenCalledWith('ana'))
    await userEvent.click(screen.getByText('Limpar filtros'))
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })
})
