import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/shared';
import type { Simulacao, TipoObjetivo } from '../data/types';
import { obterSimulacoes, removerSimulacao } from '../services/storageService';
import { formatarBRL } from '../utils/currencyMask';
import { formatarData } from '../utils/dateFormat';
import { truncar } from '../utils/truncate';

const ROTULO_TIPO: Record<TipoObjetivo, string> = {
  viagem: 'Viagem',
  compra: 'Compra',
  outro: 'Outro',
};

const MENSAGEM_ERRO_EXCLUSAO = 'Não foi possível concluir a exclusão. A simulação foi mantida.';

export function HistoricoPage() {
  const navigate = useNavigate();
  const [simulacoes, setSimulacoes] = useState<Simulacao[]>(() => obterSimulacoes());
  const [idEmConfirmacao, setIdEmConfirmacao] = useState<string | null>(null);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  function solicitarExclusao(id: string) {
    setErroExclusao(null);
    setIdEmConfirmacao(id);
  }

  function cancelarExclusao() {
    setIdEmConfirmacao(null);
  }

  function confirmarExclusao(id: string) {
    const resultado = removerSimulacao(id);
    setIdEmConfirmacao(null);
    if (!resultado.sucesso) {
      setErroExclusao(MENSAGEM_ERRO_EXCLUSAO);
      return;
    }
    setErroExclusao(null);
    setSimulacoes((atual) => atual.filter((item) => item.id !== id));
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">Histórico</h1>

      {erroExclusao !== null && (
        <p role="alert" className="mt-4 rounded-lg border border-borda p-3 font-semibold">
          {erroExclusao}
        </p>
      )}

      {simulacoes.length === 0 ? (
        <div className="mt-6">
          <p>Você ainda não tem simulações salvas.</p>
          <Link to="/" className="mt-2 inline-block font-semibold underline">
            Criar nova simulação
          </Link>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {simulacoes.map((simulacao) => {
            const { id, criadoEm, objetivo, diagnostico } = simulacao;
            return (
              <li key={id} className="rounded-lg border border-borda p-4">
                <p className="text-sm">{formatarData(criadoEm)}</p>
                <p className="font-semibold">{ROTULO_TIPO[objetivo.tipo]}</p>
                <p>{truncar(objetivo.descricao)}</p>
                <p>
                  {formatarBRL(objetivo.valorAlvo)} em {objetivo.prazoMeses}{' '}
                  {objetivo.prazoMeses === 1 ? 'mês' : 'meses'}
                </p>
                <p className="text-sm">{diagnostico ? 'Com diagnóstico' : 'Sem diagnóstico'}</p>

                {idEmConfirmacao === id ? (
                  <div
                    role="group"
                    aria-label="Confirmar exclusão"
                    className="mt-3 flex flex-wrap items-center gap-2"
                  >
                    <span>Excluir esta simulação?</span>
                    <Button variante="perigo" onClick={() => confirmarExclusao(id)}>
                      Confirmar
                    </Button>
                    <Button variante="secundaria" onClick={cancelarExclusao}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <Button onClick={() => navigate(`/resultado/${id}`)}>Abrir</Button>
                    <Button variante="secundaria" onClick={() => solicitarExclusao(id)}>
                      Excluir
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
