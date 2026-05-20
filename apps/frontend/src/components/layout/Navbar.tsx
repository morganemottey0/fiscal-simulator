import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { authApi } from '../../lib/api';

export default function Navbar() {
  const { user, isAuthenticated, refreshToken, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (refreshToken) {
      try { await authApi.logout(refreshToken); } catch {}
    }
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">SF</span>
            </div>
            <span className="font-semibold text-gray-900 hidden sm:block">Simulateur Fiscal FR</span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link to="/app" className="text-sm text-gray-600 hover:text-gray-900 font-medium">Simulateur</Link>
                <Link to="/app/history" className="text-sm text-gray-600 hover:text-gray-900 font-medium">Historique</Link>
                {user?.role === 'ADMIN' && (
                  <Link to="/admin" className="text-sm text-blue-600 hover:text-blue-800 font-medium">Admin</Link>
                )}
                <div className="h-4 w-px bg-gray-300" />
                <span className="text-sm text-gray-500">{user?.firstName}</span>
                <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-900">
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm text-gray-600 hover:text-gray-900 font-medium">Connexion</Link>
                <Link to="/register" className="btn-primary text-sm py-1.5">Créer un compte</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
