// This service now redirects all calls to the local Node.js backend
// instead of using Firebase directly, but keeps the same interface
// for compatibility with existing components.

const API_BASE = '/api';

export interface ServiceResponse {
  success: boolean;
  message?: string;
  user?: any;
}

export const firebaseService = {
  // ─── AUTH ────────────────────────────────────────────────────────────
  async login(username: string, password: string): Promise<ServiceResponse> {
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        return { success: true, user: data.user };
      } else {
        return { success: false, message: data.message || 'Login failed' };
      }
    } catch (error) {
      console.error("API Login error:", error);
      return { success: false, message: "Connection error. Make sure backend is running." };
    }
  },

  async loginWithGoogle(): Promise<ServiceResponse> {
    // Since Google Login usually requires Firebase or custom OAuth,
    // we'll return an error since it's not configured on the user's domain.
    return { success: false, message: "Google Login is not configured for this domain. Please use credentials." };
  },

  async logout() {
    // Just clear local state, backend is stateless for now
    localStorage.removeItem('user');
    window.location.href = '/login';
  },

  async register(userData: any): Promise<ServiceResponse> {
    try {
      const res = await fetch(`${API_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      const data = await res.json();
      if (res.ok) {
        return { success: true, message: data.message, user: data.user };
      } else {
        return { success: false, message: data.message || 'Registration failed' };
      }
    } catch (error) {
      return { success: false, message: "Connection error" };
    }
  },

  // ─── DATA FETCHING (POLLING SIMULATION) ──────────────────────────────
  // Real-time updates via onSnapshot are replaced with intervals for simplicity
  // unless we implement WebSockets. For now, simple polling or one-time fetch.
  
  subscribeToCollection(collectionName: string, callback: (data: any[]) => void, filters?: any[]) {
    const fetchData = async () => {
      try {
        let url = `${API_BASE}/${collectionName}`;
        // Map common collection names to API endpoints
        if (collectionName === 'users') url = `${API_BASE}/approvals`; // Approvals shows pending users
        if (collectionName === 'referrals') {
          const userStr = localStorage.getItem('user');
          if (userStr) {
            const user = JSON.parse(userStr);
            url = `${API_BASE}/referrals?role=${user.role}&id=${user.id}`;
          }
        }
        if (collectionName === 'messages') {
          const userStr = localStorage.getItem('user');
          if (userStr) {
            const user = JSON.parse(userStr);
            url = `${API_BASE}/messages?user_id=${user.id}&role=${user.role}`;
          }
        }

        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          callback(data);
        }
      } catch (err) {
        console.error(`Error polling ${collectionName}:`, err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000); // Poll every 10 seconds
    return () => clearInterval(interval);
  },

  // ─── DOCUMENT OPERATIONS ──────────────────────────────────────────────
  async updateDocument(collectionName: string, docId: string, data: any) {
    try {
      let url = `${API_BASE}/${collectionName}/${docId}`;
      let method = 'PATCH';

      // Special cases for different tables/endpoints
      if (collectionName === 'users' && data.status) {
        url = `${API_BASE}/users/${docId}/status`;
      } else if (collectionName === 'hospital_details' && data.tier) {
        url = `${API_BASE}/hospital_details/${docId}/tier`;
      } else if (collectionName === 'clinic_details' && data.tier) {
        url = `${API_BASE}/clinic_details/${docId}/tier`;
      } else if (collectionName === 'clinic_details' && data.rating) {
        url = `${API_BASE}/clinic_details/${docId}/rating`;
      } else if (collectionName === 'referrals' && data.status) {
        url = `${API_BASE}/referrals/${docId}/status`;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (error) {
      console.error("API Update error:", error);
    }
  },

  async addDocument(collectionName: string, data: any) {
    try {
      const res = await fetch(`${API_BASE}/${collectionName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (error) {
      console.error("API Add error:", error);
    }
  },

  async deleteDocument(collectionName: string, docId: string) {
    try {
      const res = await fetch(`${API_BASE}/${collectionName}/${docId}`, {
        method: 'DELETE'
      });
      return await res.json();
    } catch (error) {
      console.error("API Delete error:", error);
    }
  },

  async seedData(): Promise<ServiceResponse> {
    // Seeding is handle during backend startup automatically if empty
    return { success: true, message: "System data is automatically initialized on the server." };
  }
};
