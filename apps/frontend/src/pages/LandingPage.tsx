import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

const STATUTS = [
  { icon: '📱', label: 'Micro-entreprise', desc: 'Simplicité maximale, charges fixes' },
  { icon: '🏢', label: 'EI au réel', desc: 'Déduction des charges réelles' },
  { icon: '⚖️', label: 'EURL (IS)', desc: 'Séparation patrimoine + IS avantageux' },
  { icon: '🚀', label: 'SASU', desc: 'Protection sociale cadre, dividendes' },
  { icon: '🤝', label: 'Portage salarial', desc: 'Salarié sans gestion administrative' },
  { icon: '👔', label: 'Salarié CDI', desc: 'Protection maximale, zéro gestion' },
  { icon: '🏛️', label: 'SARL', desc: 'Structure classique pour gérant majoritaire' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      {/* Hero */}
      <div className="text-center mb-16">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
          Barèmes 2024 — Mis à jour
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4 leading-tight">
          Quel statut vous rapporte<br />
          <span className="text-blue-600">le plus net ?</span>
        </h1>
        <p className="text-xl text-gray-500 mb-8 max-w-2xl mx-auto">
          Comparez votre revenu net après impôts et charges selon 7 statuts juridiques.
          Simulation personnalisée avec votre situation fiscale réelle.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={isAuthenticated ? '/app' : '/register'}
            className="btn-primary text-base px-8 py-3"
          >
            Lancer ma simulation
          </Link>
          {!isAuthenticated && (
            <Link to="/login" className="btn-secondary text-base px-8 py-3">
              J'ai déjà un compte
            </Link>
          )}
        </div>
      </div>

      {/* Statuts grid */}
      <div className="mb-16">
        <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
          7 statuts comparés en quelques secondes
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {STATUTS.map((s) => (
            <div key={s.label} className="card text-center p-4">
              <div className="text-3xl mb-2">{s.icon}</div>
              <div className="font-semibold text-gray-900 text-sm">{s.label}</div>
              <div className="text-gray-500 text-xs mt-1">{s.desc}</div>
            </div>
          ))}
          <div className="card text-center p-4 bg-blue-50 border-blue-200">
            <div className="text-3xl mb-2">+</div>
            <div className="font-semibold text-blue-700 text-sm">Et bien plus</div>
            <div className="text-blue-500 text-xs mt-1">Simulez votre cas</div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="grid sm:grid-cols-3 gap-6 mb-16">
        {[
          { title: 'Calculs précis', desc: 'Barème IR 2024, quotient familial, cotisations TNS, flat tax dividendes.', icon: '🎯' },
          { title: 'Sauvegarde & historique', desc: 'Retrouvez toutes vos simulations, comparez les scénarios.', icon: '💾' },
          { title: 'Export PDF', desc: 'Rapport complet avec détail ligne par ligne et graphique comparatif.', icon: '📄' },
        ].map((f) => (
          <div key={f.title} className="card">
            <div className="text-2xl mb-3">{f.icon}</div>
            <h3 className="font-semibold text-gray-900 mb-1">{f.title}</h3>
            <p className="text-gray-500 text-sm">{f.desc}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="text-center bg-blue-600 rounded-2xl p-10 text-white">
        <h2 className="text-2xl font-bold mb-3">Gratuit, sans CB, sans engagement</h2>
        <p className="text-blue-100 mb-6">Créez votre compte en 30 secondes et simulez immédiatement.</p>
        <Link to="/register" className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors">
          Commencer gratuitement
        </Link>
      </div>
    </div>
  );
}
