import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHAVE_RASCUNHO,
  CHAVE_SIMULACOES,
  obterRascunho,
  obterSimulacoes,
} from '../services/storageService';
import { FormularioPage } from './FormularioPage';

function Resultado() {
  const { id } = useParams();
  return <p data-testid="resultado">resultado:{id}</p>;
}

function renderizar() {
  return render(
    <MemoryRouter initialEntries={['/nova']}>
      <Routes>
        <Route path="/nova" element={<FormularioPage />} />
        <Route path="/resultado/:id" element={<Resultado />} />
      </Routes>
    </MemoryRouter>,
  );
}

function digitar(rotulo: string | RegExp, texto: string) {
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: texto } });
}

function clicar(nome: string) {
  fireEvent.click(screen.getByRole('button', { name: nome }));
}

function preencherEtapa1() {
  digitar('Renda mensal líquida', '500000');
}
function preencherEtapa2() {
  digitar('Gastos fixos mensais', '150000');
  digitar('Gastos variáveis mensais', '50000');
}
function preencherEtapa3() {
  digitar('Descrição do objetivo', 'Viagem à praia');
  digitar('Valor-alvo', '1000000');
  digitar('Prazo (em meses)', '12');
}

describe('FormularioPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('conclui as 3 etapas, cria a simulação, remove o rascunho e navega para /resultado/:id', () => {
    renderizar();

    preencherEtapa1();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(localStorage.getItem(CHAVE_RASCUNHO)).not.toBeNull();

    clicar('Avançar');
    expect(screen.getByLabelText('Gastos fixos mensais')).toBeInTheDocument();
    preencherEtapa2();
    clicar('Avançar');
    expect(screen.getByLabelText('Valor-alvo')).toBeInTheDocument();
    preencherEtapa3();
    clicar('Concluir');

    const simulacoes = obterSimulacoes();
    expect(simulacoes).toHaveLength(1);
    expect(simulacoes[0]).toMatchObject({
      renda: 5000,
      gastosFixos: 1500,
      gastosVariaveis: 500,
      objetivo: { tipo: 'viagem', descricao: 'Viagem à praia', valorAlvo: 10000, prazoMeses: 12 },
    });
    expect(screen.getByTestId('resultado')).toHaveTextContent(`resultado:${simulacoes[0].id}`);
    expect(localStorage.getItem(CHAVE_RASCUNHO)).toBeNull();

    // Nenhum rascunho é regravado após a conclusão.
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(localStorage.getItem(CHAVE_RASCUNHO)).toBeNull();
  });

  it('foca o primeiro campo inválido ao tentar avançar e permanece na etapa', () => {
    renderizar();
    clicar('Avançar');
    expect(screen.getByLabelText('Renda mensal líquida')).toHaveFocus();
    expect(screen.getByText('Informe uma renda mensal maior que zero.')).toBeInTheDocument();

    preencherEtapa1();
    clicar('Avançar');
    digitar('Gastos fixos mensais', '150000');
    clicar('Avançar');
    expect(screen.getByLabelText('Gastos variáveis mensais')).toHaveFocus();
  });

  it('grava o rascunho em até 1 s após alteração e o restaura ao reabrir', () => {
    const { unmount } = renderizar();
    expect(localStorage.getItem(CHAVE_RASCUNHO)).toBeNull();

    preencherEtapa1();
    clicar('Avançar');
    digitar('Gastos fixos mensais', '150000');
    expect(localStorage.getItem(CHAVE_RASCUNHO)).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const rascunho = obterRascunho();
    expect(rascunho).not.toBeNull();
    expect(rascunho?.etapa).toBe(2);
    expect(rascunho?.valores).toMatchObject({ renda: 5000, gastosFixos: 1500 });

    unmount();
    renderizar();
    expect(screen.getByLabelText('Gastos fixos mensais')).toHaveDisplayValue(/1\.500,00/);
    expect(screen.queryByLabelText('Renda mensal líquida')).not.toBeInTheDocument();
  });

  it('em falha ao salvar a simulação, permanece na última etapa com erro e preserva valores e rascunho', () => {
    renderizar();
    preencherEtapa1();
    clicar('Avançar');
    preencherEtapa2();
    clicar('Avançar');
    preencherEtapa3();

    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      chave: string,
      valor: string,
    ) {
      if (chave === CHAVE_SIMULACOES) throw new DOMException('cheio', 'QuotaExceededError');
      original.call(this, chave, valor);
    });

    clicar('Concluir');

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível salvar a simulação');
    expect(screen.queryByTestId('resultado')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Valor-alvo')).toHaveDisplayValue(/10\.000,00/);
    expect(screen.getByLabelText('Descrição do objetivo')).toHaveValue('Viagem à praia');
    expect(screen.getByLabelText('Prazo (em meses)')).toHaveValue('12');

    const rascunho = obterRascunho();
    expect(rascunho?.etapa).toBe(3);
    expect(rascunho?.valores).toMatchObject({
      renda: 5000,
      gastosFixos: 1500,
      gastosVariaveis: 500,
      objetivo: { descricao: 'Viagem à praia', valorAlvo: 10000, prazoMeses: 12 },
    });
    expect(localStorage.getItem(CHAVE_SIMULACOES)).toBeNull();
  });
});
