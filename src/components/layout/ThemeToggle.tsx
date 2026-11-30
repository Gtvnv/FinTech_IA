import { Moon, Sun } from 'lucide-react';
import { Button } from '../shared';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggle() {
  const { tema, alternarTema } = useTheme();
  const paraEscuro = tema === 'claro';
  const rotulo = paraEscuro ? 'Ativar tema escuro' : 'Ativar tema claro';

  return (
    <Button variante="secundaria" onClick={alternarTema} aria-label={rotulo} title={rotulo}>
      {paraEscuro ? <Moon aria-hidden="true" size={18} /> : <Sun aria-hidden="true" size={18} />}
    </Button>
  );
}
