import { Utensils } from 'lucide-react';
import TopBar from '../components/TopBar.jsx';

export default function Nutrition() {
  return (
    <>
      <TopBar title="Nutrition" />
      <div className="card soon">
        <Utensils size={48} />
        <h3 style={{ justifyContent: 'center', marginTop: 10 }}>Nutrition: coming soon</h3>
        <div>Rough calories and macros will live here.</div>
      </div>
    </>
  );
}
