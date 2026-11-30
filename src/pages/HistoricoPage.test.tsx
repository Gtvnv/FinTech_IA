import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Simulacao } from '../data/types';
import {
  obterHistoricoChat,
  obterSimulacoes,
  salvarHistoricoChat,
  salvarSimulacao,
} from '../services/storageService';
import { formatarData } from '../utils/dateFormat';
import { HistoricoPage } from './HistoricoPage';

function criarSimulacao(id: string, dia: number, sobrescrever: Partial<Simulacao> = {}): Simulacao {
  return {
    id,
    criadoEm: new Date(2024, 0, dia, 12, 0, 0).toISOString(),
    renda: 5000,
    gastosFixos: 2000,
    gastosVariaveis: 1000,
    objetivo: { tipo: 'viagem', descricao: `Objetivo ${id}`, valorAlvo: 12000, prazoMeses: 12 },
    ...sobrescrever,
  };
}

const DIAGNOSTICO = { resumo: 'ok', sugestoes: ['a'], rendaExtra: ['b'], planoAcao: ['c'] };

function renderizar() {
  return render(
    <MemoryRouter initialEntries={['/historico']}>
      <Routes>
        <Route path="/historico" element={<HistoricoPage />} />
        <Route path="/" element={<div>Página inicial</div>} />
        <Route path="/resultado/:id" element={<div>Resultado em tela</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('HistoricoPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    localStorage.clear();
  });

  it('exibe data, tipo, descrição, valor-alvo, prazo e indicador de diagnóstico', () => {
    const sim = criarSimulacao('a', 10, {
      objetivo: { tipo: 'compra', descricao: 'Notebook novo', valorAlvo: 3500.5, prazoMeses: 6 },
      diagnostico: DIAGNOSTICO,
    });
    salvarSimulacao(sim);
    salvarSimulacao(
      criarSimulacao('b', 5, {
        objetivo: { tipo: 'outro', descricao: 'Reserva', valorAlvo: 1000, prazoMeses: 1 },
      }),
    );

    renderizar();

    const itens = screen.getAllByRole('listitem');
    expect(itens).toHaveLength(2);
    const primeiro = within(itens[0]);
    expect(primeiro.getByText(formatarData(sim.criadoEm))).toBeInTheDocument();
    expect(primeiro.getByText('Compra')).toBeInTheDocument();
    expect(primeiro.getByText('Notebook novo')).toBeInTheDocument();
    expect(primeiro.getByText(/R\$ 3\.500,50 em 6 meses/)).toBeInTheDocument();
    expect(primeiro.getByText('Com diagnóstico')).toBeInTheDocument();

    const segundo = within(itens[1]);
    expect(segundo.getByText('Outro')).toBeInTheDocument();
    expect(segundo.getByText(/R\$ 1\.000,00 em 1 mês/)).toBeInTheDocument();
    expect(segundo.getByText('Sem diagnóstico')).toBeInTheDocument();
  });

  it('trunca descrições longas em 100 caracteres com reticências', () => {
    const longa = 'x'.repeat(150);
    salvarSimulacao(
      criarSimulacao('a', 1, {
        objetivo: { tipo: 'viagem', descricao: longa, valorAlvo: 100, prazoMeses: 3 },
      }),
    );

    renderizar();

    expect(screen.getByText(`${'x'.repeat(100)}…`)).toBeInTheDocument();
    expect(screen.queryByText(longa)).not.toBeInTheDocument();
  });

  it('lista em ordem decrescente de data de criação', () => {
    salvarSimulacao(criarSimulacao('antiga', 1));
    salvarSimulacao(criarSimulacao('recente', 20));
    salvarSimulacao(criarSimulacao('meio', 10));

    renderizar();

    const textos = screen.getAllByRole('listitem').map((li) => li.textContent ?? '');
    expect(textos[0]).toContain('Objetivo recente');
    expect(textos[1]).toContain('Objetivo meio');
    expect(textos[2]).toContain('Objetivo antiga');
  });

  it('"Abrir" navega para /resultado/:id', () => {
    salvarSimulacao(criarSimulacao('abc', 3));

    renderizar();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));

    expect(screen.getByText('Resultado em tela')).toBeInTheDocument();
  });

  it('"Excluir" pede confirmação e "Confirmar" remove o item e o chat associado', () => {
    salvarSimulacao(criarSimulacao('a', 1));
    salvarSimulacao(criarSimulacao('b', 2));
    salvarHistoricoChat('a', [
      { id: 'm1', papel: 'usuario', texto: 'oi', criadoEm: new Date().toISOString() },
    ]);

    renderizar();
    const itemA = screen.getByText('Objetivo a').closest('li') as HTMLElement;
    fireEvent.click(within(itemA).getByRole('button', { name: 'Excluir' }));

    expect(within(itemA).getByText('Excluir esta simulação?')).toBeInTheDocument();
    expect(obterSimulacoes()).toHaveLength(2);

    fireEvent.click(within(itemA).getByRole('button', { name: 'Confirmar' }));

    expect(screen.queryByText('Objetivo a')).not.toBeInTheDocument();
    expect(screen.getByText('Objetivo b')).toBeInTheDocument();
    expect(obterSimulacoes().map((s) => s.id)).toEqual(['b']);
    expect(obterHistoricoChat('a')).toEqual([]);
    expect(localStorage.getItem('planejai:chat:a')).toBeNull();
  });

  it('"Cancelar" mantém a simulação e o chat', () => {
    salvarSimulacao(criarSimulacao('a', 1));
    salvarHistoricoChat('a', [
      { id: 'm1', papel: 'usuario', texto: 'oi', criadoEm: new Date().toISOString() },
    ]);

    renderizar();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.getByText('Objetivo a')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir' })).toBeInTheDocument();
    expect(screen.queryByText('Excluir esta simulação?')).not.toBeInTheDocument();
    expect(obterSimulacoes()).toHaveLength(1);
    expect(obterHistoricoChat('a')).toHaveLength(1);
  });

  it('lista vazia exibe mensagem e link para nova simulação', () => {
    renderizar();

    expect(screen.getByText('Você ainda não tem simulações salvas.')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Criar nova simulação' });
    expect(link).toHaveAttribute('href', '/');
    fireEvent.click(link);
    expect(screen.getByText('Página inicial')).toBeInTheDocument();
  });

  it('falha na exclusão exibe erro e mantém a lista', () => {
    salvarSimulacao(criarSimulacao('a', 1));
    salvarSimulacao(criarSimulacao('b', 2));

    renderizar();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });

    const itemA = screen.getByText('Objetivo a').closest('li') as HTMLElement;
    fireEvent.click(within(itemA).getByRole('button', { name: 'Excluir' }));
    fireEvent.click(within(itemA).getByRole('button', { name: 'Confirmar' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível concluir a exclusão. A simulação foi mantida.',
    );
    expect(screen.getByText('Objetivo a')).toBeInTheDocument();
    expect(screen.getByText('Objetivo b')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);

    vi.restoreAllMocks();
    expect(obterSimulacoes()).toHaveLength(2);
  });
});
