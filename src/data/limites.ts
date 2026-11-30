/** Limites numéricos e de tamanho compartilhados por validação, máscara, prompt e armazenamento. */

// Renda mensal (R$): maior que 0 e até o máximo.
export const RENDA_MINIMA_EXCLUSIVA = 0;
export const VALOR_MONETARIO_MAXIMO = 999_999_999.99;
export const RENDA_MAXIMA = VALOR_MONETARIO_MAXIMO;

// Gastos fixos e variáveis (R$): de 0 até o máximo.
export const GASTO_MINIMO = 0;
export const GASTO_MAXIMO = VALOR_MONETARIO_MAXIMO;

// Valor-alvo do objetivo (R$): maior que 0 e até o máximo.
export const VALOR_ALVO_MINIMO_EXCLUSIVO = 0;
export const VALOR_ALVO_MAXIMO = VALOR_MONETARIO_MAXIMO;

// Prazo do objetivo, em meses inteiros.
export const PRAZO_MESES_MINIMO = 1;
export const PRAZO_MESES_MAXIMO = 600;

// Máximo de casas decimais para valores monetários.
export const CASAS_DECIMAIS_MAXIMAS = 2;

// Máscara de moeda: o valor deve ser estritamente menor que 1.000.000.000.000,00.
export const MASCARA_VALOR_LIMITE_EXCLUSIVO = 1_000_000_000_000;
export const MASCARA_CENTAVOS_LIMITE_EXCLUSIVO = MASCARA_VALOR_LIMITE_EXCLUSIVO * 100;

// Descrição do objetivo (caracteres).
export const DESCRICAO_TAMANHO_MINIMO = 1;
export const DESCRICAO_TAMANHO_MAXIMO = 200;

// Pergunta do chat (caracteres, após trim).
export const PERGUNTA_CHAT_TAMANHO_MINIMO = 1;
export const PERGUNTA_CHAT_TAMANHO_MAXIMO = 500;

// Histórico de simulações e de chat.
export const SIMULACOES_MAXIMO = 50;
export const MENSAGENS_CHAT_NO_PROMPT = 10;

// Truncamento da descrição no histórico.
export const DESCRICAO_HISTORICO_MAXIMO = 100;

// Formato do Diagnostico retornado pelo Gemini.
export const DIAGNOSTICO_LISTA_MINIMO = 1;
export const DIAGNOSTICO_RENDA_EXTRA_MINIMO = 0;
export const DIAGNOSTICO_LISTA_MAXIMO = 20;

// Servico_IA: tempo máximo de espera por resposta (30 s).
export const TIMEOUT_SERVICO_IA_MS = 30_000;

// Rascunho do formulário: debounce máximo de gravação (1 s).
export const RASCUNHO_DEBOUNCE_MS = 1_000;

// Formulário multi-step.
export const TOTAL_ETAPAS_FORMULARIO = 3;
