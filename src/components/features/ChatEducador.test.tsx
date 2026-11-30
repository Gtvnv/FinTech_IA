import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Diagnostico, MensagemChat, Simulacao } from '../../data/types';
import { obterHistoricoChat, salvarHistoricoChat } from '../../services/storageService';
import { ChatEducador } from './ChatEducador';

const simulacao: Simulacao = {
  id: 'sim-chat-1',
  criadoEm: '2024-05-01T10:00:00.000Z',
  renda: 5000,
  gastosFixos: 2000,
  gastosVariaveis: 1000,
  objetivo: { tipo: 'viagem', descricao: 'Viagem', valorAlvo: 6000, prazoMeses: 12 },
};

const diagnostico: Diagnostico = {
  resumo: 'Resumo',
  sugestoes: ['Sugestão'],
  rendaExtra: [],
  planoAcao: ['Passo'],
};

function respostaGemini(texto: string): Response {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] } }] }), {
    status: 200,
  });
}

const fetchMock = vi.fn<typeof fetch>();

function renderizar() {
  return render(<ChatEducador simulacao={simulacao} diagnostico={diagnostico} />);
}

function campo(): HTMLInputElement {
  return screen.getByLabelText('Sua pergunta') as HTMLInputElement;
}

function digitar(texto: string) {
  fireEvent.change(campo(), { target: { value: texto } });
}

function enviar() {
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
}

describe('ChatEducador', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_GEMINI_API_KEY', 'chave-de-teste');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('envia a pergunta e exibe a resposta do educador', async () => {
    fetchMock.mockResolvedValueOnce(respostaGemini('Resposta educativa'));
    renderizar();

    digitar('  Como poupar?  ');
    enviar();

    expect(await screen.findByText('Resposta educativa')).toBeInTheDocument();
    expect(screen.getByText('Como poupar?')).toBeInTheDocument();
    expect(campo().value).toBe('');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('persiste a conversa e a restaura ao remontar', async () => {
    fetchMock.mockResolvedValueOnce(respostaGemini('Resposta salva'));
    const { unmount } = renderizar();

    digitar('Pergunta salva');
    enviar();
    await screen.findByText('Resposta salva');

    const salvo = obterHistoricoChat(simulacao.id);
    expect(salvo.map((m) => [m.papel, m.texto])).toEqual([
      ['usuario', 'Pergunta salva'],
      ['educador', 'Resposta salva'],
    ]);

    unmount();
    renderizar();

    expect(screen.getByText('Pergunta salva')).toBeInTheDocument();
    expect(screen.getByText('Resposta salva')).toBeInTheDocument();
  });

  it('restaura histórico previamente salvo', () => {
    const historico: MensagemChat[] = [
      { id: 'a', papel: 'usuario', texto: 'Antiga pergunta', criadoEm: '2024-05-01T10:00:00.000Z' },
      {
        id: 'b',
        papel: 'educador',
        texto: 'Antiga resposta',
        criadoEm: '2024-05-01T10:00:05.000Z',
      },
    ];
    salvarHistoricoChat(simulacao.id, historico);

    renderizar();

    const itens = screen.getAllByTestId(/^mensagem-/);
    expect(itens.map((i) => i.textContent)).toEqual([
      'VocêAntiga pergunta',
      'EducadorAntiga resposta',
    ]);
  });

  it('tentar novamente após erro não duplica a pergunta', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(respostaGemini('Agora deu certo'));
    renderizar();

    digitar('Pergunta com falha');
    enviar();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('indisponível');
    expect(screen.getAllByText('Pergunta com falha')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Agora deu certo')).toBeInTheDocument();
    expect(screen.getAllByText('Pergunta com falha')).toHaveLength(1);
    expect(screen.getAllByTestId('mensagem-usuario')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejeita pergunta vazia sem chamar a API', () => {
    renderizar();

    digitar('   ');
    enviar();

    expect(screen.getByText('Digite uma pergunta antes de enviar.')).toBeInTheDocument();
    expect(campo().value).toBe('   ');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita pergunta com mais de 500 caracteres mantendo o texto', () => {
    renderizar();
    const longo = 'a'.repeat(501);

    digitar(longo);
    enviar();

    expect(screen.getByText('A pergunta deve ter no máximo 500 caracteres.')).toBeInTheDocument();
    expect(campo().value).toBe(longo);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryAllByTestId('mensagem-usuario')).toHaveLength(0);
  });

  it('desabilita Enviar enquanto a resposta é processada', async () => {
    let resolver!: (r: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((res) => (resolver = res)));
    renderizar();

    digitar('Pergunta lenta');
    enviar();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled());
    expect(screen.getByTestId('indicador-digitando')).toBeInTheDocument();

    await act(async () => {
      resolver(respostaGemini('Finalmente'));
    });

    expect(await screen.findByText('Finalmente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeEnabled();
    expect(screen.queryByTestId('indicador-digitando')).not.toBeInTheDocument();
  });

  describe('Limpar conversa', () => {
    beforeEach(() => {
      salvarHistoricoChat(simulacao.id, [
        {
          id: 'a',
          papel: 'usuario',
          texto: 'Pergunta antiga',
          criadoEm: '2024-05-01T10:00:00.000Z',
        },
        {
          id: 'b',
          papel: 'educador',
          texto: 'Resposta antiga',
          criadoEm: '2024-05-01T10:00:05.000Z',
        },
      ]);
    });

    it('Cancelar mantém a conversa', () => {
      renderizar();

      fireEvent.click(screen.getByRole('button', { name: 'Limpar conversa' }));
      expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(screen.getByText('Pergunta antiga')).toBeInTheDocument();
      expect(screen.getByText('Resposta antiga')).toBeInTheDocument();
      expect(obterHistoricoChat(simulacao.id)).toHaveLength(2);
      expect(screen.getByRole('button', { name: 'Limpar conversa' })).toBeInTheDocument();
    });

    it('Confirmar remove a conversa exibida e salva', () => {
      renderizar();

      fireEvent.click(screen.getByRole('button', { name: 'Limpar conversa' }));
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

      expect(screen.queryByText('Pergunta antiga')).not.toBeInTheDocument();
      expect(screen.queryByText('Resposta antiga')).not.toBeInTheDocument();
      expect(obterHistoricoChat(simulacao.id)).toEqual([]);
      expect(localStorage.getItem(`planejai:chat:${simulacao.id}`)).toBeNull();
    });
  });

  it('exibe o aviso educativo com conversa vazia e com mensagens', async () => {
    fetchMock.mockResolvedValueOnce(respostaGemini('Ok'));
    renderizar();
    const aviso = /caráter educativo e não são recomendação financeira individualizada/;
    expect(screen.getByText(aviso)).toBeInTheDocument();

    digitar('Oi');
    enviar();
    await screen.findByText('Ok');

    expect(screen.getByText(aviso)).toBeInTheDocument();
  });
});
