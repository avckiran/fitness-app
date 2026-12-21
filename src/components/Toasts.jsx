import { createContext, useCallback, useContext, useState } from 'react';
import { Award, Info } from 'lucide-react';

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

// toast('text') or toast('text', 'award'); disappears by itself
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const toast = useCallback((text, kind = 'info') => {
    const id = Math.random();
    setList((l) => [...l.slice(-2), { id, text, kind }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), kind === 'award' ? 5200 : 3200);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="toasts" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.kind === 'award' ? <Award size={18} /> : <Info size={18} />}
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
