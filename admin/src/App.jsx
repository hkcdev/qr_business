
import React, { useCallback, useEffect, useState } from 'react';
import api, { setToken } from './api';

export default function App() {
  const [token, setTokenState] = useState(
    localStorage.getItem('qr_admin_token') || ''
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [page, setPage] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [users, setUsers] = useState([]);

  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError('');

    try {
      const [stats, businessList, userList] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/businesses'),
        api.get('/admin/users')
      ]);

      setOverview(stats.data);
      setBusinesses(businessList.data);
      setUsers(userList.data);
    } catch (e) {
      setError(
        e.response?.data?.message ||
        'Impossible de charger les données.'
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    setToken(token);

    if (token) {
      load();
    }
  }, [token, load]);

  const login = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      const { data } = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password
      });

      if (data.user.role !== 'admin') {
        throw new Error(
          'Ce compte ne possède pas le rôle administrateur.'
        );
      }

      localStorage.setItem('qr_admin_token', data.token);
      setToken(data.token);
      setTokenState(data.token);
      setPassword('');
    } catch (e) {
      setError(
        e.response?.data?.message ||
        e.message ||
        'Connexion impossible.'
      );
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('qr_admin_token');
    setToken('');
    setTokenState('');
    setOverview(null);
    setBusinesses([]);
    setUsers([]);
    setPage('overview');
    setToken('');
  };

  const toggleBusiness = async (item) => {
    const action = item.isActive ? 'désactiver' : 'activer';

    if (!window.confirm(
      `Voulez-vous vraiment ${action} l'entreprise "${item.name}" ?`
    )) return;

    try {
      await api.patch(`/admin/businesses/${item._id}/status`, {
        isActive: !item.isActive
      });

      setSuccess('Statut de l’entreprise mis à jour.');
      await load();
    } catch (e) {
      setError(
        e.response?.data?.message ||
        'Impossible de modifier cette entreprise.'
      );
    }
  };

  const deleteBusiness = async (item) => {
    if (!window.confirm(
      `Supprimer définitivement la fiche "${item.name}" ? Le compte de son propriétaire sera conservé.`
    )) return;

    try {
      await api.delete(`/admin/businesses/${item._id}`);

      setSuccess('Fiche entreprise supprimée.');
      await load();
    } catch (e) {
      setError(
        e.response?.data?.message ||
        'Impossible de supprimer cette fiche.'
      );
    }
  };

  const toggleUser = async (user) => {
    const action = user.isActive ? 'désactiver' : 'activer';

    if (!window.confirm(
      `Voulez-vous vraiment ${action} le compte de ${user.name} ?`
    )) return;

    try {
      await api.patch(`/admin/users/${user._id}/status`, {
        isActive: !user.isActive
      });

      setSuccess('Statut du compte mis à jour.');
      await load();
    } catch (e) {
      setError(
        e.response?.data?.message ||
        'Impossible de modifier cet utilisateur.'
      );
    }
  };

  const filteredBusinesses = businesses.filter((item) => {
    const value = search.toLowerCase();

    return (
      item.name?.toLowerCase().includes(value) ||
      item.email?.toLowerCase().includes(value) ||
      item.owner?.name?.toLowerCase().includes(value) ||
      item.owner?.email?.toLowerCase().includes(value)
    );
  });

  const filteredUsers = users.filter((user) => {
    const value = search.toLowerCase();

    return (
      user.name?.toLowerCase().includes(value) ||
      user.email?.toLowerCase().includes(value)
    );
  });

  if (!token) {
    return (
      <main className="login-shell">
        <form className="login-card" onSubmit={login}>
          <div className="brand-mark">QR</div>
          <p className="eyebrow">QR BUSINESS / ADMIN</p>
          <h1>Console de gestion</h1>
          <p className="muted">
            Connectez-vous pour superviser la plateforme.
          </p>

          <label>
            E-mail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <p className="error">{error}</p>}

          <button disabled={busy}>
            {busy ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </main>
    );
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">QR</span>
          <span>
            QR BUSINESS
            <small>ADMINISTRATION</small>
          </span>
        </div>

        <button
          className={page === 'overview' ? 'side-active' : 'side-link'}
          onClick={() => {
            setPage('overview');
            setSearch('');
            setError('');
            setSuccess('');
          }}
        >
          ▦ &nbsp; Vue d'ensemble
        </button>

        <div className="side-note">GESTION</div>

        <button
          className={page === 'businesses' ? 'side-active' : 'side-link'}
          onClick={() => {
            setPage('businesses');
            setSearch('');
            setError('');
            setSuccess('');
          }}
        >
          ▤ &nbsp; Entreprises
        </button>

        <button
          className={page === 'users' ? 'side-active' : 'side-link'}
          onClick={() => {
            setPage('users');
            setSearch('');
            setError('');
            setSuccess('');
          }}
        >
          ◉ &nbsp; Utilisateurs
        </button>

        <div className="sidebar-bottom">
          <button className="ghost" onClick={logout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="content">
        <header>
          <div>
            <p className="eyebrow">ESPACE ADMINISTRATEUR</p>

            <h1>
              {page === 'overview' && "Vue d'ensemble"}
              {page === 'businesses' && 'Gestion des entreprises'}
              {page === 'users' && 'Gestion des utilisateurs'}
            </h1>

            <p className="muted">
              {page === 'overview' &&
                "Suivez l'activité de QR BUSINESS."}
              {page === 'businesses' &&
                'Consultez et gérez les fiches professionnelles.'}
              {page === 'users' &&
                'Consultez et gérez les comptes professionnels.'}
            </p>
          </div>

          <button
            className="refresh"
            onClick={load}
            disabled={loading}
          >
            {loading ? 'Chargement...' : 'Actualiser ↻'}
          </button>
        </header>

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        {page === 'overview' && (
          <>
            <section className="stats">
              <article>
                <span>Comptes entreprise</span>
                <strong>{overview?.users ?? '—'}</strong>
                <small>Comptes professionnels</small>
              </article>

              <article>
                <span>Fiches créées</span>
                <strong>{overview?.businesses ?? '—'}</strong>
                <small>Entreprises enregistrées</small>
              </article>

              <article>
                <span>Total des scans</span>
                <strong>{overview?.totalScans ?? '—'}</strong>
                <small>Consultations cumulées</small>
              </article>

              <article>
                <span>Fiches actives</span>
                <strong>{overview?.activeBusinesses ?? '—'}</strong>
                <small>Fiches publiées et actives</small>
              </article>
            </section>

            <section className="table-card">
              <div className="table-head">
                <div>
                  <h2>Entreprises récentes</h2>
                  <p className="muted">
                    Les dernières fiches enregistrées.
                  </p>
                </div>

                <button
                  className="table-action"
                  onClick={() => setPage('businesses')}
                >
                  Voir toutes les entreprises
                </button>
              </div>

              <BusinessTable
                items={businesses.slice(0, 5)}
                onToggle={toggleBusiness}
                onDelete={deleteBusiness}
              />
            </section>
          </>
        )}

        {page === 'businesses' && (
          <section className="table-card">
            <div className="table-head">
              <div>
                <h2>Entreprises enregistrées</h2>
                <p className="muted">
                  {businesses.length} fiche(s) au total.
                </p>
              </div>
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Rechercher une entreprise ou un responsable..."
            />

            <BusinessTable
              items={filteredBusinesses}
              onToggle={toggleBusiness}
              onDelete={deleteBusiness}
            />
          </section>
        )}

        {page === 'users' && (
          <section className="table-card">
            <div className="table-head">
              <div>
                <h2>Utilisateurs professionnels</h2>
                <p className="muted">
                  {users.length} compte(s) professionnel(s).
                </p>
              </div>
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Rechercher un nom ou une adresse e-mail..."
            />

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>E-mail</th>
                    <th>Inscription</th>
                    <th>Statut</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user._id}>
                      <td><strong>{user.name}</strong></td>
                      <td>{user.email}</td>
                      <td>
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString('fr-FR')
                          : '—'}
                      </td>
                      <td>
                        <span className={
                          user.isActive
                            ? 'pill active'
                            : 'pill inactive'
                        }>
                          {user.isActive ? 'Actif' : 'Désactivé'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="table-action"
                          onClick={() => toggleUser(user)}
                        >
                          {user.isActive ? 'Désactiver' : 'Activer'}
                        </button>
                      </td>
                    </tr>
                  ))}

                  {!filteredUsers.length && (
                    <tr>
                      <td colSpan="5" className="empty">
                        Aucun utilisateur trouvé.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <p className="footer-note">
          QR BUSINESS · Console d'administration
        </p>
      </main>
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div style={{ padding: '16px 20px' }}>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '12px 15px',
          border: '1px solid #dce2ea',
          borderRadius: '9px',
          fontSize: '14px'
        }}
      />
    </div>
  );
}

function BusinessTable({ items, onToggle, onDelete }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Entreprise</th>
            <th>Responsable</th>
            <th>Scans</th>
            <th>Statut</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => (
            <tr key={item._id}>
              <td>
                <strong>{item.name}</strong>
                <small>/{item.slug}</small>
              </td>

              <td>
                {item.owner?.name || '—'}
                <small>{item.owner?.email || ''}</small>
              </td>

              <td>{item.scans ?? 0}</td>

              <td>
                <span className={
                  item.isActive
                    ? 'pill active'
                    : 'pill inactive'
                }>
                  {item.isActive ? 'Active' : 'Désactivée'}
                </span>
              </td>

              <td>
                <div style={{
                  display: 'flex',
                  gap: '7px',
                  flexWrap: 'wrap'
                }}>
                  <button
                    className="table-action"
                    onClick={() => onToggle(item)}
                  >
                    {item.isActive ? 'Désactiver' : 'Activer'}
                  </button>

                  <button
                    className="table-action"
                    style={{
                      color: '#b42318',
                      borderColor: '#f0c5c2'
                    }}
                    onClick={() => onDelete(item)}
                  >
                    Supprimer
                  </button>
                </div>
              </td>
            </tr>
          ))}

          {!items.length && (
            <tr>
              <td colSpan="5" className="empty">
                Aucune entreprise trouvée.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
